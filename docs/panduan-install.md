# Panduan Instalasi SiMasjid (Desktop Lokal, Vercel, & Standalone)

Panduan lengkap instalasi SiMasjid dari nol — mulai dari cara paling mudah (**SiMasjid Desktop Tauri v2 Offline-First 1-Klik** dengan database PGlite lokal), **Vercel (Hobby / Gratis + Neon PostgreSQL + Vercel Blob)**, hingga **Standalone (VPS Linux, Docker Compose, Mini PC Masjid, Coolify/Dokploy/Railway)**.

---

## Ringkasan Pemilihan Jalur

| Jalur | Biaya | Cocok untuk | Database | Penyimpanan Gambar/Audio | Cron Harian |
| --- | --- | --- | --- | --- | --- |
| **0. SiMasjid Desktop (Tauri v2)** | **Gratis (0 cloud)** | **Masjid tanpa IT/VPS; pakai Mini PC / PC Sekretariat, dual-monitor HDMI** | **PGlite lokal tertanam** | **Folder lokal (`uploads/`)** | **Otomatis internal + Auto-Backup 7 hari** |
| **A. Vercel Hobby** | Gratis | Masjid yang ingin portal publik internet (`/kas`, `/kajian`) cepat online | Neon PostgreSQL (gratis) | Vercel Blob (Public) | Otomatis (`vercel.json`) |
| **B. Standalone (Node.js)** | VPS sendiri | Server Linux / Mini PC tanpa Docker | PostgreSQL lokal / Neon | Disk lokal (`UPLOAD_DIR`) | `crontab` Linux |
| **C. Standalone (Docker Compose)** | VPS / Mini PC | Paling rapi & otomatis di server sendiri | PostgreSQL 16 (container) | Volume `/data/uploads` | Container `cron` bawaan |

> **VPS biasa (Ubuntu/Debian) tanpa Docker?** Ikuti panduan terpisah yang lebih rinci: **[`install-vps.md`](install-vps.md)** (Node.js, PostgreSQL, systemd, Nginx + HTTPS, cron, backup, dan APK TV/Remote).

---

## Bagian 0 — SiMasjid Desktop Offline-First (1-Klik · Tanpa Cloud/Docker)

Direkomendasikan untuk masjid yang memakai **Mini PC / Laptop Sekretariat** dan menginginkan instalasi paling cepat tanpa membuat akun GitHub, Vercel, ataupun Neon.

1. Unduh installer terbaru sesuai OS dari halaman [GitHub Releases](https://github.com/rsuregar/simasjid/releases):
   - **Windows:** `SiMasjid Desktop_x.y.z_x64-setup.exe` atau `.msi`
   - **macOS:** `SiMasjid Desktop_x.y.z_*.dmg`
   - **Linux:** `SiMasjid Desktop_x.y.z_*.AppImage` atau `.deb`
2. Pasang dan jalankan **SiMasjid Desktop**.
   - Aplikasi otomatis menyiapkan database **PostgreSQL lokal (PGlite)**, menerapkan seluruh migrasi (`0000`–`0019`), dan menyalakan server lokal di port `3000`.
3. Di jendela dasbor SiMasjid Desktop:
   - Klik **Buka Panel Admin** → selesaikan wizard `/setup` pertama kali.
   - Jika komputer terhubung kabel HDMI ke TV masjid, klik **Layar TV Monitor 2 (HDMI)** agar `/tv` tampil fullscreen di layar TV sementara monitor utama tetap bebas dipakai pengurus.
   - Pindai **QR Code LAN** dari HP pengurus atau masukkan alamat `http://<IP-LAN>:3000` di Aplikasi **SiMasjid TV** / **SiMasjid Remote** pada Wi-Fi masjid yang sama.
4. **Cadangan & Migrasi Cloud ↔ Desktop:**
   - Aplikasi otomatis menyimpan cadangan harian lokal (rotasi 7 salinan) dan menyediakan tombol **Backup ke Folder / Flashdisk…**.
   - Untuk memindahkan data masjid antara **Desktop Lokal** dan **Cloud (Vercel/VPS)**, gunakan menu **Pengaturan → Backup & Restore Data Masjid (.json)** (`/admin/pengaturan`).

---

## Bagian A — Install via Vercel (Neon + Vercel Blob)

### Prasyarat

- Akun [GitHub](https://github.com) gratis.
- Akun [Vercel](https://vercel.com) (paket **Hobby** gratis sudah cukup).

### Langkah 1 — Fork atau Import Repositori ke Vercel

> **Catatan:** Jika tombol *Deploy to Vercel* menampilkan galat *"Your GitHub Login Connection can't create repositories"*, gunakan cara **Fork → Import** di bawah ini (lebih andal).

1. Buka repositori `https://github.com/rsuregar/simasjid` lalu klik **Fork** ke akun GitHub Anda *(lewati jika repo sudah berada di akun Anda sendiri)*.
2. Buka [https://vercel.com/new](https://vercel.com/new).
3. Pada bagian **Import Git Repository**, cari **`simasjid`** lalu klik **Import**.
4. Pada layar konfigurasi awal, **buka bagian Environment Variables** dan tambahkan dulu dua rahasia acak (hasilkan di terminal dengan `openssl rand -base64 32`):
   - `BETTER_AUTH_SECRET` = `<hasil openssl rand -base64 32>`
   - `CRON_SECRET` = `<hasil openssl rand -base64 32 yang berbeda>`
5. Klik **Deploy**.
   > *Build pertama ini wajar gagal jika `DATABASE_URL` belum dihubungkan, karena `vercel.json` langsung menjalankan `pnpm db:migrate && pnpm build`. Lanjut ke Langkah 2 & 3 lalu Redeploy.*

### Langkah 2 — Setup Database PostgreSQL (Neon)

#### Cara 1: Langsung dari Dashboard Vercel (Direkomendasikan)

1. Buka proyek `simasjid` di Dashboard Vercel → tab **Storage**.
2. Klik **Create Database** → pilih **Neon** (*Serverless Postgres*).
3. Pada modal **Install Integration (Neon)**, atur opsi berikut:
   - **Managed Better Auth:** **MATIKAN (`OFF`)** *(SiMasjid sudah menjalankan Better Auth & skema tabel auth sendiri lewat Drizzle; menyalakannya tidak dibutuhkan dan bisa membentrokkan variabel/skema auth)*.
   - **Realtime:** biarkan **`OFF`** *(sinkronisasi TV memakai Two-Step CDN Signal, bukan Neon Realtime)*.
   - **Installation Plans:** pilih **Free** (1 GB storage, 100 CU-jam/bulan).
   - **Region:** pilih region terdekat dengan Indonesia (mis. **Singapore `ap-southeast-1`**).
4. Klik **Create** → hubungkan ke proyek `simasjid` untuk environment **Production** (dan **Preview** bila perlu).
5. Pastikan variabel **`DATABASE_URL`** sudah otomatis muncul di **Project → Settings → Environment Variables**.

#### Cara 2: Akun Neon Terpisah (`console.neon.tech`)

1. Daftar/masuk ke [https://console.neon.tech](https://console.neon.tech) → **Create Project** (pilih region **Singapore `aws-ap-southeast-1`**).
2. Di halaman **Connection Details**, salin **Connection string** (format `postgresql://user:pass@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`).
3. Tempel ke **Vercel → Project → Settings → Environment Variables** dengan nama **`DATABASE_URL`**.

### Langkah 3 — Setup Penyimpanan Gambar (Vercel Blob)

Vercel Blob digunakan untuk menyimpan unggahan **poster tayangan, gambar QRIS infak, foto latar tema, dan thumbnail tema** agar tampil cepat di layar TV.

1. Di Dashboard Vercel proyek `simasjid` → tab **Storage**.
2. Klik **Create Database** → pilih **Blob**.
3. Isi nama store (mis. `simasjid-media`) dan **pastikan akses dipilih `Public`** *(wajib karena URL gambar diakses langsung oleh layar TV dan portal jamaah)*.
4. Klik **Create** → hubungkan ke proyek `simasjid` (**Production**).
5. Pastikan variabel **`BLOB_READ_WRITE_TOKEN`** otomatis muncul di **Settings → Environment Variables**.

### Langkah 4 — Lengkapi Environment Variables & Redeploy

Buka **Project → Settings → Environment Variables** dan pastikan variabel berikut sudah terisi di **Production**:

| Variabel | Wajib | Nilai / Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Otomatis dari **Neon** (`postgres://...?sslmode=require`). |
| `BLOB_READ_WRITE_TOKEN` | Ya | Otomatis dari **Vercel Blob** (store Public). |
| `BETTER_AUTH_SECRET` | Ya | String acak min. 32 karakter (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | Direkomendasikan | Domain produksi Anda, mis. `https://masjid-anda.vercel.app` atau `https://masjid.or.id`. |
| `CRON_SECRET` | Ya | String acak min. 32 karakter berbeda untuk autentikasi `/api/cron/harian`. |
| `PEMULIHAN_TOKEN` | Tidak | **Biarkan kosong saat normal.** Isi sementara hanya saat reset sandi admin. |
| `REMOTE_ALLOWED_ORIGINS` | Tidak | Origin tambahan (dipisah koma) bila Remote PWA di-host di domain terpisah. |

Setelah semua variabel tersimpan:

1. Buka tab **Deployments** → klik menu `•••` pada deployment terakhir → pilih **Redeploy**.
2. Vercel akan menjalankan `pnpm db:migrate && pnpm build` (`vercel.json`):
   - Seluruh migrasi Drizzle (`0000`–`0019`) otomatis diterapkan ke Neon.
   - Cron harian `0 18 * * *` (UTC, pukul `01.00 WIB`) otomatis terdaftar ke `/api/cron/harian`.

### Langkah 5 — Selesaikan Setup Awal (`/setup`)

1. Buka `https://<domain-anda>/setup`.
2. Buat akun **Owner / Admin Takmir** pertama (sandi minimal 10 karakter) dan isi profil masjid (nama, alamat, provinsi/kabkota Kemenag, zona waktu, koordinat).
3. Setelah selesai, halaman `/setup` terkunci permanen.
4. Uji layar TV di `https://<domain-anda>/tv`, panel pengurus di `/admin`, dan remote HP di `/remote`.

---

## Bagian B — Install Standalone (Non-Vercel)

SiMasjid mendukung output `standalone` Next.js (`NEXT_OUTPUT=standalone`), migrasi produksi tanpa `devDependencies` (`pnpm db:migrate:prod`), penyimpanan media langsung ke disk lokal (`UPLOAD_DIR`), dan endpoint healthcheck `GET /api/health`.

### Opsi B1 — Standalone Node.js di VPS Linux (PM2 / systemd)

Cocok untuk VPS Ubuntu/Debian (Biznet, IDCloudHost, DigitalOcean, Hetzner) atau Mini PC masjid tanpa Docker.

> Panduan langkah demi langkah yang lebih lengkap untuk VPS biasa ada di [`install-vps.md`](install-vps.md). Panduan itu memakai `next start` biasa sehingga tidak perlu menyalin `.next/static` dan `public`.

#### 1. Prasyarat Server

- **Node.js `>= 22`** dan **`pnpm`** (`corepack enable`).
- **PostgreSQL 15/16** lokal (atau pakai koneksi **Neon** di `DATABASE_URL`).

Buat database PostgreSQL lokal (bila tidak memakai Neon):

```sh
sudo -u postgres psql -c "CREATE USER simasjid WITH PASSWORD 'ganti_sandi_kuat';"
sudo -u postgres psql -c "CREATE DATABASE simasjid OWNER simasjid;"
```

#### 2. Clone & Konfigurasi `.env`

```sh
git clone https://github.com/rsuregar/simasjid.git /var/www/simasjid
cd /var/www/simasjid
pnpm install --frozen-lockfile
cp .env.example .env
```

Edit `/var/www/simasjid/.env`:

```env
DATABASE_URL=postgres://simasjid:ganti_sandi_kuat@127.0.0.1:5432/simasjid
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://masjid.contoh.or.id
CRON_SECRET=<openssl rand -base64 32 berbeda>

# Simpan poster, QRIS, dan foto tema di disk lokal (tanpa Vercel Blob)
UPLOAD_DIR=/var/lib/simasjid/uploads
PORT=3000
HOSTNAME=0.0.0.0
```

Siapkan folder upload:

```sh
sudo mkdir -p /var/lib/simasjid/uploads
sudo chown -R "$USER":"$USER" /var/lib/simasjid/uploads
```

#### 3. Migrasi Database & Build Standalone

```sh
# Jalankan seluruh migrasi Drizzle
node --env-file=.env scripts/migrate.mjs

# Build Next.js mode standalone
NEXT_OUTPUT=standalone pnpm build

# Wajib untuk mode standalone Next.js: salin aset statis ke folder standalone
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public
```

#### 4. Jalankan Server (PM2 atau systemd)

**Menggunakan PM2:**

```sh
npm install -g pm2
pm2 start .next/standalone/server.js \
  --name simasjid \
  --node-args="--env-file=/var/www/simasjid/.env" \
  --cwd /var/www/simasjid
pm2 save
pm2 startup
```

**Atau menggunakan `systemd` (`/etc/systemd/system/simasjid.service`):**

```ini
[Unit]
Description=SiMasjid Standalone Server
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/simasjid
EnvironmentFile=/var/www/simasjid/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /var/www/simasjid/.next/standalone/server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Aktifkan layanan:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now simasjid
curl -fsS http://127.0.0.1:3000/api/health
```

#### 5. Pasang HTTPS (Caddy atau Nginx) & Cron Harian

**Caddy (`/etc/caddy/Caddyfile`, SSL Let's Encrypt otomatis):**

```caddy
masjid.contoh.or.id {
    encode gzip zstd
    reverse_proxy 127.0.0.1:3000
}
```

**Cron sinkronisasi jadwal salat harian (`crontab -e`):**

```cron
0 1 * * * curl -fsS -H "Authorization: Bearer <ISI_CRON_SECRET>" http://127.0.0.1:3000/api/cron/harian >/dev/null 2>&1
```

---

### Opsi B2 — Standalone dengan Docker Compose (Paling Praktis)

Menjalankan **PostgreSQL 16 + App Standalone + Cron Harian Otomatis + Volume Upload `/data/uploads`** dalam satu perintah:

```sh
git clone https://github.com/rsuregar/simasjid.git
cd simasjid
cp .env.example .env
# Isi POSTGRES_PASSWORD, BETTER_AUTH_SECRET, BETTER_AUTH_URL, CRON_SECRET
docker compose up -d --build
```

Verifikasi:

```sh
curl -fsS http://127.0.0.1:3000/api/health
# {"ok":true,"status":"sehat","waktu":"..."}
```

Update versi terbaru:

```sh
git pull
docker compose up -d --build
```

*(Migrasi database berjalan otomatis di `docker/entrypoint.sh` setiap kontainer menyala.)*

---

### Opsi B3 — Coolify / Dokploy / Railway / Render / Fly.io

1. Hubungkan repositori GitHub dan pilih build **Dockerfile** (sudah memakai `NEXT_OUTPUT=standalone`).
2. Hubungkan database PostgreSQL (bawaan platform atau Neon) ke `DATABASE_URL`.
3. Isi variabel `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `CRON_SECRET`, dan `UPLOAD_DIR=/data/uploads`.
4. Pasang **Persistent Volume** ke `/data/uploads` *(atau isi `BLOB_READ_WRITE_TOKEN` bila memakai object storage)*.
5. Atur **Healthcheck Path** ke `/api/health` (port `3000`).
6. Tambahkan **Cron / Scheduled Task** harian pukul `0 18 * * *` (UTC):
   ```sh
   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://<domain-anda>/api/cron/harian
   ```

---

## Troubleshooting Umum

1. **`DATABASE_URL belum diatur` saat build di Vercel:** Hubungkan Neon di tab **Storage**, lalu klik **Redeploy**.
2. **Upload poster/QRIS gagal di Vercel:** Pastikan **Vercel Blob** sudah dibuat dengan akses **Public** dan `BLOB_READ_WRITE_TOKEN` aktif di **Production**, lalu **Redeploy**.
3. **Upload gambar hilang setelah redeploy (Standalone/Docker):** Pastikan `UPLOAD_DIR` mengarah ke volume persisten (`/data/uploads` atau `/var/lib/simasjid/uploads`), bukan folder sementara container.
4. **CSS/gambar 404 pada mode standalone Node.js manual:** Pastikan `.next/static` dan `public` sudah disalin ke `.next/standalone/.next/static` dan `.next/standalone/public`.
5. **Lupa sandi admin:** Tambahkan sementara `PEMULIHAN_TOKEN` (min. 32 karakter) di environment variables, restart/redeploy, buka `/pemulihan`, lalu hapus kembali `PEMULIHAN_TOKEN` setelah selesai.
