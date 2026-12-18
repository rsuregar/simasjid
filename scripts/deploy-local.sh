#!/usr/bin/env bash
# Deploy SiMasjid dari lokal -> VPS via SSH tanpa build di server.
# Build Next.js standalone dijalankan di lokal, lalu artefak siap-jalan
# dikirim ke /home/masjid/app/releases/<rilis>.
#
# Pemakaian:
#   ./scripts/deploy-local.sh
#   ./scripts/deploy-local.sh --skip-typecheck
#   ./scripts/deploy-local.sh --skip-build
#   ./scripts/deploy-local.sh --dry-run

set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:${PATH:-}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

SSH_HOST="${DEPLOY_SSH_HOST:-masjid}"
BASE_DIR="${DEPLOY_BASE_DIR:-/home/masjid/app}"
ENV_FILE="${DEPLOY_ENV_FILE:-/home/masjid/simasjid/.env}"
APP_PORT="${DEPLOY_PORT:-8092}"
PUBLIC_URL="${DEPLOY_PUBLIC_URL:-https://masjid.alakhyar.sch.id}"

SKIP_TYPECHECK=0
SKIP_BUILD=0
CREATE_RELEASE=1
ATTACH_ASSET=1
RELEASE_TAG_ARG="${RELEASE_TAG:-}"
DRY_RUN=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-typecheck)  SKIP_TYPECHECK=1; shift ;;
    --skip-build)      SKIP_BUILD=1; shift ;;
    --no-release)      CREATE_RELEASE=0; shift ;;
    --no-attach-asset) ATTACH_ASSET=0; shift ;;
    --tag)             RELEASE_TAG_ARG="${2:-}"; shift 2 ;;
    --dry-run)         DRY_RUN=1; shift ;;
    -h|--help)         sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *)                 echo "Opsi tidak dikenal: $1" >&2; exit 1 ;;
  esac
done

if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
  echo "✗ Ada perubahan tracked yang belum di-commit. Commit dulu agar rilis konsisten dengan Git." >&2
  exit 1
fi

SHA="$(git rev-parse --short HEAD)"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
REL="$BASE_DIR/releases/local-${STAMP}-${SHA}"
STAGE_DIR="/tmp/simasjid-stage-${SHA}-$$"
ARCHIVE="/tmp/simasjid-artefak-${SHA}-$$.tar.gz"

cleanup() {
  rm -rf "$STAGE_DIR" "$ARCHIVE"
}
trap cleanup EXIT

echo "==> [1/4] Build Next.js standalone di lokal (sha=${SHA})..."
if [[ "$DRY_RUN" == "0" ]]; then
  if [[ "$SKIP_BUILD" == "0" ]]; then
    if [[ "$SKIP_TYPECHECK" == "0" ]]; then
      pnpm --config.verify-deps-before-run=false run typecheck
    fi
    rm -rf .next
    NEXT_OUTPUT=standalone pnpm --config.verify-deps-before-run=false build
  else
    echo "    Build dilewati (--skip-build)."
  fi

  test -f .next/standalone/server.js || {
    echo "✗ .next/standalone/server.js tidak ditemukan." >&2
    exit 1
  }

  rm -rf "$STAGE_DIR"
  mkdir -p "$STAGE_DIR/.next" "$STAGE_DIR/scripts/node_modules"
  cp -R .next/standalone/. "$STAGE_DIR/"
  # Jangan pernah membawa .env / .uploads lokal ke server produksi
  rm -rf "$STAGE_DIR/.env" "$STAGE_DIR"/.env.* "$STAGE_DIR/.uploads"
  cp -R .next/static "$STAGE_DIR/.next/static"
  cp -R public "$STAGE_DIR/public"
  cp -R drizzle "$STAGE_DIR/drizzle"
  cp scripts/migrate.mjs "$STAGE_DIR/scripts/migrate.mjs"
  cp -rL node_modules/drizzle-orm node_modules/postgres "$STAGE_DIR/scripts/node_modules/"

  COPYFILE_DISABLE=1 tar --exclude='.DS_Store' -C "$STAGE_DIR" -czf "$ARCHIVE" .
  ls -lh "$ARCHIVE"
else
  echo "    [dry-run] NEXT_OUTPUT=standalone pnpm build -> kemas $ARCHIVE (tanpa .env/.uploads lokal)"
fi

echo "==> [2/4] Mengunggah artefak ke ${SSH_HOST}:${REL}..."
if [[ "$DRY_RUN" == "0" ]]; then
  ssh -o BatchMode=yes "$SSH_HOST" "mkdir -p '$REL' '$BASE_DIR/releases'"
  ssh -o BatchMode=yes "$SSH_HOST" "tar -xzf - -C '$REL'" < "$ARCHIVE"
else
  echo "    [dry-run] upload $ARCHIVE -> $SSH_HOST:$REL"
fi

echo "==> [3/4] Migrasi Drizzle, atomic switch current & reload PM2..."
if [[ "$DRY_RUN" == "0" ]]; then
  ssh -o BatchMode=yes "$SSH_HOST" bash -s -- "$BASE_DIR" "$REL" "$ENV_FILE" "$APP_PORT" <<'REMOTE_EOF'
set -euo pipefail
BASE_DIR="$1"
REL="$2"
ENV_FILE="$3"
APP_PORT="$4"

test -r "$ENV_FILE"

# Tautkan .env produksi ke dalam rilis agar server.js & skrip membacanya secara konsisten
ln -sfn "$ENV_FILE" "${REL}/.env"

# 1. Jalankan migrasi Drizzle memakai .env produksi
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
    pm2 delete simasjid >/dev/null 2>&1 || true
    pm2 start "$ECO_FILE" || true
  elif [[ -f "${ECO_FILE}.pre-standalone.bak" ]]; then
    cp -f "${ECO_FILE}.pre-standalone.bak" "$ECO_FILE"
    pm2 delete simasjid >/dev/null 2>&1 || true
    pm2 start "$ECO_FILE" || true
  fi
  exit 1
}

# 4. Restart bersih dari ecosystem.config.cjs agar path script & symlink current selalu terbaca baru
pm2 delete simasjid >/dev/null 2>&1 || true
pm2 start "$ECO_FILE" || rollback "pm2 start"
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
  echo "    [dry-run] ssh $SSH_HOST migrate.mjs + update ecosystem.config.cjs + atomic switch + pm2 reload + healthcheck"
fi

echo "==> [4/4] Verifikasi endpoint & aset publik..."
if [[ "$DRY_RUN" == "0" && -n "$PUBLIC_URL" ]]; then
  HEALTH_JSON="$(curl -fsS "${PUBLIC_URL%/}/api/health")"
  echo "    ${PUBLIC_URL%/}/api/health -> ${HEALTH_JSON}"
  CSS_PATH="$(curl -fsS "${PUBLIC_URL%/}/" | grep -oE '/_next/static/[^"]+\.css' | head -n 1 || true)"
  if [[ -n "$CSS_PATH" ]]; then
    CSS_CODE="$(curl -s -o /dev/null -w '%{http_code}' "${PUBLIC_URL%/}${CSS_PATH}")"
    echo "    ${PUBLIC_URL%/}${CSS_PATH} -> HTTP ${CSS_CODE}"
    [[ "$CSS_CODE" == "200" ]] || { echo "✗ Aset CSS gagal dimuat (HTTP ${CSS_CODE})!" >&2; exit 1; }
  fi
else
  echo "    [dry-run] curl -fsS ${PUBLIC_URL%/}/api/health + cek aset CSS"
fi

if [[ "$CREATE_RELEASE" == "1" ]]; then
  echo "==> [5/5] Membuat Git tag & GitHub Release produksi..."
  REL_ARGS=()
  [[ -n "$RELEASE_TAG_ARG" ]] && REL_ARGS+=(--tag "$RELEASE_TAG_ARG")
  [[ "$ATTACH_ASSET" == "1" ]] && REL_ARGS+=(--asset "$ARCHIVE")
  [[ "$DRY_RUN" == "1" ]] && REL_ARGS+=(--dry-run)
  bash "${ROOT_DIR}/scripts/github-release.sh" "${REL_ARGS[@]}"
fi

echo "✓ Deploy SiMasjid ($REL) selesai tanpa build di VPS."
