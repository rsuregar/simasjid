#!/bin/sh
set -eu

if [ "${AUTO_MIGRATE:-true}" = "true" ]; then
  echo "[simasjid] Menjalankan migrasi database..."
  node /app/scripts/migrate.mjs
fi

echo "[simasjid] Menjalankan server SiMasjid di port ${PORT:-3000}..."
exec node /app/server.js
