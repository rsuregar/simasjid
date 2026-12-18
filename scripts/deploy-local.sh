#!/usr/bin/env bash
# Deploy SiMasjid dari lokal -> VPS via SSH tanpa build di server.
# Build Next.js standalone dijalankan di Docker lokal (linux/amd64, node:24-alpine),
# lalu artefak siap-jalan dikirim ke /home/masjid/app/releases/<rilis>.
#
# Pemakaian:
#   ./scripts/deploy-local.sh
#   ./scripts/deploy-local.sh --skip-typecheck
#   ./scripts/deploy-local.sh --dry-run

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

SSH_HOST="${DEPLOY_SSH_HOST:-masjid}"
BASE_DIR="${DEPLOY_BASE_DIR:-/home/masjid/app}"
ENV_FILE="${DEPLOY_ENV_FILE:-/home/masjid/simasjid/.env}"
APP_PORT="${DEPLOY_PORT:-8092}"
NODE_IMAGE="${DEPLOY_NODE_IMAGE:-node:24-alpine}"

SKIP_TYPECHECK=0
DRY_RUN=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-typecheck) SKIP_TYPECHECK=1; shift ;;
    --dry-run)        DRY_RUN=1; shift ;;
    -h|--help)        sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)                echo "Opsi tidak dikenal: $1" >&2; exit 1 ;;
  esac
done

if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "✗ Ada perubahan tracked yang belum di-commit. Commit dulu agar rilis konsisten dengan Git." >&2
  exit 1
fi

SHA="$(git rev-parse --short HEAD)"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
REL="$BASE_DIR/releases/local-${STAMP}-${SHA}"
ARCHIVE="/tmp/simasjid-artefak-${SHA}-$$.tar.gz"

cleanup() {
  rm -f "$ARCHIVE"
}
trap cleanup EXIT

echo "==> [1/3] Build Next.js standalone linux/amd64 di Docker lokal (sha=${SHA})..."
if [[ "$DRY_RUN" == "0" ]]; then
  command -v docker >/dev/null || { echo "✗ Docker lokal diperlukan untuk build linux/amd64." >&2; exit 1; }

  TYPECHECK_CMD=""
  if [[ "$SKIP_TYPECHECK" == "0" ]]; then
    TYPECHECK_CMD="pnpm run typecheck && "
  fi

  git archive --format=tar HEAD | docker run --rm -i --platform linux/amd64 \
    -v simasjid-build-nm:/work/node_modules \
    -v simasjid-build-pnpm:/pnpm/store \
    -v simasjid-build-next-cache:/work/.next/cache \
    -e "NEXT_TELEMETRY_DISABLED=1" \
    -e "NEXT_OUTPUT=standalone" \
    "$NODE_IMAGE" sh -ec "
      corepack enable >/dev/null 2>&1
      mkdir -p /work && cd /work
      find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .next -exec rm -rf {} +
      tar -xf - -C /work
      LOCK_HASH=\$(sha256sum pnpm-lock.yaml | awk '{print \$1}')
      CUR_LOCK=\$(cat node_modules/.pnpm-lock.sha256 2>/dev/null || true)
      if [ \"\$LOCK_HASH\" != \"\$CUR_LOCK\" ] || [ ! -x node_modules/.bin/next ]; then
        pnpm install --frozen-lockfile --store-dir /pnpm/store >&2
        printf '%s\n' \"\$LOCK_HASH\" > node_modules/.pnpm-lock.sha256
      fi
      ${TYPECHECK_CMD}pnpm build >&2

      DEST=/tmp/artefak
      rm -rf \"\$DEST\" && mkdir -p \"\$DEST/.next\" \"\$DEST/scripts/node_modules\"
      cp -R .next/standalone/. \"\$DEST/\"
      cp -R .next/static \"\$DEST/.next/static\"
      cp -R public \"\$DEST/public\"
      cp -R drizzle \"\$DEST/drizzle\"
      cp scripts/migrate.mjs \"\$DEST/scripts/migrate.mjs\"
      cp -rL node_modules/drizzle-orm node_modules/postgres \"\$DEST/scripts/node_modules/\"

      test -f \"\$DEST/server.js\"
      test -d \"\$DEST/.next/static\"
      test -f \"\$DEST/scripts/migrate.mjs\"
      tar -C \"\$DEST\" -czf - .
    " > "$ARCHIVE"

  ls -lh "$ARCHIVE"
else
  echo "    [dry-run] docker run linux/amd64 (${NODE_IMAGE}) -> NEXT_OUTPUT=standalone pnpm build -> $ARCHIVE"
fi

echo "==> [2/3] Mengunggah artefak ke ${SSH_HOST}:${REL}..."
if [[ "$DRY_RUN" == "0" ]]; then
  ssh -o BatchMode=yes "$SSH_HOST" "mkdir -p '$REL' '$BASE_DIR/releases'"
  ssh -o BatchMode=yes "$SSH_HOST" "tar -xzf - -C '$REL'" < "$ARCHIVE"
else
  echo "    [dry-run] upload $ARCHIVE -> $SSH_HOST:$REL"
fi

echo "==> [3/3] Migrasi Drizzle, atomic switch current & reload PM2..."
if [[ "$DRY_RUN" == "0" ]]; then
  ssh -o BatchMode=yes "$SSH_HOST" bash -s -- "$BASE_DIR" "$REL" "$ENV_FILE" "$APP_PORT" <<'REMOTE_EOF'
set -euo pipefail
BASE_DIR="$1"
REL="$2"
ENV_FILE="$3"
APP_PORT="$4"

test -r "$ENV_FILE"

# 1. Jalankan migrasi Drizzle memakai .env produksi yang ada
cd "$REL"
node --env-file="$ENV_FILE" scripts/migrate.mjs

# 2. Pastikan ecosystem.config.cjs mengarah ke standalone /home/masjid/app/current/server.js
ECO_FILE="/home/masjid/ecosystem.config.cjs"
if [[ -f "$ECO_FILE" ]] && ! grep -q "server.js" "$ECO_FILE"; then
  cp "$ECO_FILE" "${ECO_FILE}.pre-standalone.bak"
fi
cat > "$ECO_FILE" <<EOF
module.exports = {
  apps: [
    {
      name: 'simasjid',
      cwd: '${BASE_DIR}/current',
      script: 'server.js',
      node_args: '--env-file=${ENV_FILE}',
      env: {
        NODE_ENV: 'production',
        PORT: '${APP_PORT}',
        HOSTNAME: '127.0.0.1',
      },
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      out_file: '/home/masjid/logs/simasjid-out.log',
      error_file: '/home/masjid/logs/simasjid-err.log',
      merge_logs: true,
      time: true,
    },
  ],
}
EOF

# 3. Atomic switch symlink current
PREV=""
if [[ -L "${BASE_DIR}/current" ]]; then
  PREV="$(readlink -f "${BASE_DIR}/current")"
fi
ln -sfn "$REL" "${BASE_DIR}/current.baru"
mv -T "${BASE_DIR}/current.baru" "${BASE_DIR}/current"

rollback() {
  echo "GAGAL: $1. Mengembalikan ke rilis sebelumnya..." >&2
  if [[ -n "$PREV" && -d "$PREV" ]]; then
    ln -sfn "$PREV" "${BASE_DIR}/current.baru"
    mv -T "${BASE_DIR}/current.baru" "${BASE_DIR}/current"
    pm2 reload "$ECO_FILE" --update-env || true
  elif [[ -f "${ECO_FILE}.pre-standalone.bak" ]]; then
    cp -f "${ECO_FILE}.pre-standalone.bak" "$ECO_FILE"
    pm2 reload "$ECO_FILE" --update-env || true
  fi
  exit 1
}

# 4. Reload atau start PM2
if pm2 describe simasjid >/dev/null 2>&1; then
  pm2 reload "$ECO_FILE" --update-env || rollback "pm2 reload"
else
  pm2 start "$ECO_FILE" || rollback "pm2 start"
fi
pm2 save >/dev/null 2>&1 || true

# 5. Verifikasi kesehatan endpoint lokal
OK=0
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS -o /dev/null "http://127.0.0.1:${APP_PORT}/api/health"; then
    OK=1
    break
  fi
  sleep 2
done
[[ "$OK" == "1" ]] || rollback "cek kesehatan /api/health pada port ${APP_PORT}"

# 6. Sisakan maksimal 2 rilis terakhir
cd "${BASE_DIR}/releases"
ls -1dt -- */ | tail -n +3 | xargs -r rm -rf --
echo "  ✓ Rilis aktif: $REL"
REMOTE_EOF
else
  echo "    [dry-run] ssh $SSH_HOST migrate.mjs + update ecosystem.config.cjs (standalone) + atomic switch + pm2 reload + healthcheck /api/health"
fi

echo "✓ Deploy SiMasjid ($REL) selesai tanpa build di VPS."
