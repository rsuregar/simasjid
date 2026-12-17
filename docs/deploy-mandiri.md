# Panduan Deploy Mandiri (Non-Vercel)

SiMasjid tidak terikat ke Vercel. Seluruh fitur — termasuk unggah poster/QRIS/foto tema (disimpan di disk lokal via `UPLOAD_DIR`), autentikasi Better Auth, multi-masjid, Remote TV, dan cron sinkronisasi jadwal harian — dapat berjalan mandiri di VPS, Mini PC/STB di masjid, atau PaaS Docker apa pun.

## Perbandingan Opsi Deploy

| Opsi | Cocok untuk | Database | Media Upload | Cron Harian |
| --- | --- | --- | --- | --- |
| **1. Docker Compose (VPS / Mini PC)** | Masjid yang punya VPS (Biznet, IDCloudHost, DigitalOcean, Hetzner) atau Mini PC lokal | PostgreSQL 16 (otomatis di compose) | Volume lokal `/data/uploads` | Kontainer `cron` bawaan |
| **2. PaaS Docker (Coolify, Dokploy, Railway, Render, Fly.io)** | Pengelola VPS yang memakai panel UI (Coolify/Dokploy) atau PaaS non-Vercel | Managed PostgreSQL / Neon | Persistent Volume → `/data/uploads` | Scheduled Task / Cron Job |
| **3. VPS Node.js + PM2 / systemd (tanpa Docker)** | Server Linux standar dengan Node 22 & PostgreSQL terpasang langsung | PostgreSQL lokal / Neon | Folder lokal `UPLOAD_DIR` | `crontab` Linux |

---

## Opsi 1 — Docker Compose (Paling Cepat, ≤ 5 Menit)

### Prasyarat

- Docker Engine & Docker Compose plugin (`docker compose version`).
- Domain (opsional, direkomendasikan untuk HTTPS agar PWA Remote & QR scanner berjalan optimal).

### Langkah-langkah

1. **Clone repositori & siapkan `.env`**

   ```sh
   git clone https://github.com/rsuregar/simasjid.git
   cd simasjid
   cp .env.example .env
   ```

2. **Isi nilai rahasia di `.env`**

   Hasilkan nilai acak dengan `openssl rand -base64 32`:

   ```env
   POSTGRES_DB=simasjid
   POSTGRES_USER=simasjid
   POSTGRES_PASSWORD=<sandi-database-kuat>

   BETTER_AUTH_SECRET=<openssl-rand-base64-32>
   BETTER_AUTH_URL=https://masjid.contoh.or.id
   CRON_SECRET=<openssl-rand-base64-32-berbeda>
   APP_PORT=3000
   ```

   > Biarkan `BLOB_READ_WRITE_TOKEN` kosong agar semua poster, QRIS, dan foto tema disimpan ke volume lokal `/data/uploads` (disajikan lewat `/api/media/...`).

3. **Jalankan seluruh stack (PostgreSQL + App + Cron)**

   ```sh
   docker compose up -d --build
   ```

   Saat kontainer `app` pertama kali menyala, `entrypoint.sh` otomatis menjalankan seluruh migrasi Drizzle (`node /app/scripts/migrate.mjs`), lalu menyalakan server Next.js standalone.

4. **Periksa kesehatan layanan**

   ```sh
   curl -fsS http://127.0.0.1:3000/api/health
   # {"ok":true,"status":"sehat","waktu":"..."}
   ```

5. **Pasang HTTPS dengan Reverse Proxy (Caddy atau Nginx)**

   Contoh Caddy (HTTPS Let's Encrypt otomatis, lihat [`docker/Caddyfile.example`](../docker/Caddyfile.example)):

   ```caddy
   masjid.contoh.or.id {
       encode gzip zstd
       reverse_proxy 127.0.0.1:3000
   }
   ```

6. **Selesaikan wizard awal**
   Buka `https://masjid.contoh.or.id/setup` untuk membuat akun pemilik (`owner`) dan profil masjid pertama.

### Update & Backup (Docker Compose)

- **Update versi terbaru:**

  ```sh
  git pull
  docker compose up -d --build
  ```

  Migrasi baru otomatis berjalan sebelum server aktif.

- **Backup database & gambar unggahan:**

  ```sh
  docker compose exec -T db pg_dump -U simasjid simasjid > backup-$(date +%F).sql
  docker run --rm -v simasjid_uploads:/data -v "$PWD":/backup alpine \
    tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
  ```

---

## Opsi 2 — Coolify / Dokploy / Railway / Render / Fly.io

Repositori sudah menyertakan [`Dockerfile`](../Dockerfile) multi-stage berbasis Node 22 Alpine (`NEXT_OUTPUT=standalone`) dengan `HEALTHCHECK` di `/api/health` dan migrasi otomatis saat startup.

1. **Hubungkan repo GitHub** dan pilih build type **Dockerfile**.
2. **Buat database PostgreSQL** (bawaan Coolify/Dokploy/Railway atau Neon) dan isi `DATABASE_URL`.
3. **Atur Environment Variables wajib:**
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET` (minimal 32 karakter)
   - `BETTER_AUTH_URL` (`https://<domain-anda>`)
   - `CRON_SECRET` (minimal 32 karakter)
   - `UPLOAD_DIR=/data/uploads`
4. **Pasang Persistent Volume** ke path `/data/uploads` agar poster, QRIS, dan foto latar tidak hilang saat redeploy (atau isi `BLOB_READ_WRITE_TOKEN` bila tetap ingin memakai object storage).
5. **Atur Healthcheck Path** ke `/api/health` (port `3000`).
6. **Atur Scheduled Job / Cron Harian** pada `0 18 * * *` (UTC, 01.00 WIB):

   ```sh
   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<domain-anda>/api/cron/harian
   ```

---

## Opsi 3 — VPS Node.js Langsung (Tanpa Docker)

> Panduan langkah demi langkah yang lengkap (pengguna sistem, PostgreSQL, systemd, Nginx + HTTPS, Cloudflare, cron, backup/restore, dan troubleshooting) ada di **[`install-vps.md`](install-vps.md)**. Bagian di bawah hanyalah ringkasannya.

### Prasyarat

- Node.js `>= 22`, `pnpm`, dan PostgreSQL 15/16.

### Instalasi

```sh
git clone https://github.com/rsuregar/simasjid.git
cd simasjid
pnpm install --frozen-lockfile
cp .env.example .env
# Edit .env: isi DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL, CRON_SECRET, UPLOAD_DIR
```

Jalankan migrasi dan build produksi:

```sh
pnpm db:migrate:prod
pnpm build
```

Jalankan dengan **PM2**:

```sh
pm2 start pnpm --name simasjid -- start
pm2 save
pm2 startup
```

Atau dengan **systemd** (`/etc/systemd/system/simasjid.service`):

```ini
[Unit]
Description=SiMasjid Next.js Server
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/simasjid
EnvironmentFile=/var/www/simasjid/.env
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/env pnpm start
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Tambahkan **Cron Harian** (`crontab -e`):

```cron
0 1 * * * curl -fsS -H "Authorization: Bearer <CRON_SECRET>" http://127.0.0.1:3000/api/cron/harian >/dev/null 2>&1
```

---

## Catatan Jaringan Lokal Masjid (Offline-First / Mini PC)

Jika SiMasjid dijalankan di **Mini PC / Raspberry Pi 4+ / STB Armbian** di dalam jaringan Wi-Fi masjid:

- TV cukup diarahkan ke `http://<ip-lokal-server>:3000/tv`.
- Jadwal salat tetap tersinkron otomatis saat masjid punya koneksi internet (via kontainer `cron`), dan layar TV tetap menyimpan cache jadwal hingga **36 hari** bila internet padam.
- Untuk fitur **Remote PWA + scan QR kamera di HP**, browser mewajibkan HTTPS (atau localhost). Gunakan domain internal/Cloudflare Tunnel/Tailscale HTTPS bila ingin memakai scan QR kamera, atau cukup masukkan kode pairing 6 digit secara manual melalui HTTP lokal.
