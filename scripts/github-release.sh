#!/usr/bin/env bash
# Buat annotated Git tag & GitHub Release dari lokal sebagai catatan rilis produksi web SiMasjid.
# Memakai format `v<versi>-<YYYYMMDD-HHMM>` agar terpisah dari tag client/desktop (`release-clients-*`/`release-desktop-*`).
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:${PATH:-}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

APP_TITLE="SiMasjid"
PUBLIC_URL="${DEPLOY_PUBLIC_URL:-https://masjid.alakhyar.sch.id}"
BRANCH="${BRANCH:-main}"
TAG_NAME="${RELEASE_TAG:-}"
ASSET_PATH=""
NOTES_OVERRIDE=""
DRY_RUN="0"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag)     TAG_NAME="${2:-}"; shift 2 ;;
    --asset)   ASSET_PATH="${2:-}"; shift 2 ;;
    --notes)   NOTES_OVERRIDE="${2:-}"; shift 2 ;;
    --branch)  BRANCH="${2:-}"; shift 2 ;;
    --dry-run) DRY_RUN="1"; shift ;;
    -h|--help) echo "Pemakaian: $0 [--tag <nama>] [--asset <file.tar.gz>] [--notes \"...\"] [--dry-run]"; exit 0 ;;
    *)         echo "Argumen tidak dikenal: $1" >&2; exit 1 ;;
  esac
done

PKG_VERSION="$(python3 -c 'import json,pathlib; print(json.loads(pathlib.Path("package.json").read_text(encoding="utf-8")).get("version","1.0.0"))')"
FULL_SHA="$(git rev-parse HEAD)"
SHORT_SHA="${FULL_SHA:0:7}"
WIB_STAMP="$(TZ=Asia/Jakarta date +%Y%m%d-%H%M)"
WIB_READABLE="$(TZ=Asia/Jakarta date '+%Y-%m-%d %H:%M WIB')"
PREV_TAG="$(git tag -l 'v*' --sort=-creatordate | head -n 1 || true)"

if [[ -z "$TAG_NAME" ]]; then
  TAG_NAME="v${PKG_VERSION}-${WIB_STAMP}"
  if git rev-parse -q --verify "refs/tags/${TAG_NAME}" >/dev/null 2>&1; then
    TAG_NAME="v${PKG_VERSION}-$(TZ=Asia/Jakarta date +%Y%m%d-%H%M%S)"
  fi
fi

REPO_SLUG="$(git remote get-url origin | sed -E 's#^git@github\.com:##; s#^https?://([^@]+@)?github\.com/##; s#\.git$##')"
NOTES_FILE="/tmp/simasjid-release-notes-${SHORT_SHA}-$$.md"
trap 'rm -f "$NOTES_FILE"' EXIT

{
  echo "## Ringkasan Rilis ${APP_TITLE} \`${TAG_NAME}\`"
  echo ""
  echo "- **Versi Aplikasi:** \`v${PKG_VERSION}\`"
  echo "- **Commit:** \`${SHORT_SHA}\` (\`${FULL_SHA}\`)"
  echo "- **Waktu Rilis:** ${WIB_READABLE}"
  echo "- **URL Produksi:** ${PUBLIC_URL}"
  if [[ -n "$PREV_TAG" ]]; then
    echo "- **Tag Sebelumnya:** \`${PREV_TAG}\` ([Bandingkan diff](https://github.com/${REPO_SLUG}/compare/${PREV_TAG}...${TAG_NAME}))"
  fi
  if [[ -n "$NOTES_OVERRIDE" ]]; then
    echo ""
    echo "### Catatan Rilis"
    echo "$NOTES_OVERRIDE"
  fi
  echo ""
  echo "### Perubahan Sejak Rilis Sebelumnya"
  if [[ -n "$PREV_TAG" ]]; then
    COMMIT_LIST="$(git log "${PREV_TAG}..HEAD" --no-merges --pretty=format:'- %s (`%h`)' || true)"
  else
    COMMIT_LIST="$(git log -n 20 --no-merges --pretty=format:'- %s (`%h`)' || true)"
  fi
  if [[ -n "$COMMIT_LIST" ]]; then
    echo "$COMMIT_LIST"
  else
    echo "- Rilis ulang commit \`${SHORT_SHA}\` tanpa commit kode baru."
  fi
} > "$NOTES_FILE"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "    [dry-run] Tag: ${TAG_NAME} (prev: ${PREV_TAG:-none}, sha: ${SHORT_SHA})"
  echo "    [dry-run] git tag -a ${TAG_NAME} -m \"Release ${TAG_NAME} (${SHORT_SHA})\" && git push origin ${TAG_NAME}"
  echo "    [dry-run] gh release create ${TAG_NAME} --verify-tag --title \"${APP_TITLE} ${TAG_NAME}\" --notes-file ... --generate-notes${ASSET_PATH:+ \"${ASSET_PATH}\"}"
  exit 0
fi

command -v gh >/dev/null 2>&1 || { echo "GAGAL: gh CLI tidak ditemukan." >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "GAGAL: gh CLI belum login." >&2; exit 1; }

if git rev-parse -q --verify "refs/tags/${TAG_NAME}" >/dev/null 2>&1; then
  echo "GAGAL: Tag lokal '${TAG_NAME}' sudah ada. Gunakan --tag <nama-baru>." >&2
  exit 1
fi

if ! git merge-base --is-ancestor HEAD "origin/${BRANCH}" >/dev/null 2>&1; then
  git push origin "HEAD:${BRANCH}"
fi

git tag -a "$TAG_NAME" -m "Release ${TAG_NAME} (${SHORT_SHA})"
git push origin "$TAG_NAME"

GH_ARGS=(release create "$TAG_NAME" --verify-tag --title "${APP_TITLE} ${TAG_NAME}" --notes-file "$NOTES_FILE" --generate-notes)
if [[ -n "$ASSET_PATH" && -f "$ASSET_PATH" ]]; then
  GH_ARGS+=("$ASSET_PATH")
fi

RELEASE_URL="$(gh "${GH_ARGS[@]}")"
echo "✓ GitHub Release diterbitkan: ${RELEASE_URL}"
