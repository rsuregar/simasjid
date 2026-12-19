# Panduan Install di VPS Biasa (Ubuntu / Debian, tanpa Docker)

Panduan langkah demi langkah memasang SiMasjid di **VPS Linux biasa** (Biznet, IDCloudHost, DigitalOcean, Hetzner, Hostinger, dan sejenisnya) memakai **Node.js + PostgreSQL + systemd + Nginx + HTTPS**. Hasil akhirnya: `https://masjid.contoh.or.id` berjalan 24 jam, layar TV di `/tv`, panel pengurus di `/admin`, dan sinkronisasi jadwal salat otomatis tiap malam.

> Memakai Docker? Lihat [`deploy-mandiri.md`](deploy-mandiri.md) (Opsi 1). Memakai Vercel atau PC masjid? Lihat [`panduan-install.md`](panduan-install.md).

Panduan ini memakai `next start` biasa, bukan output *standalone*, sehingga tidak perlu menyalin `.next/static` dan `public` secara manual.

---

## Gambaran Arsitektur

```text
Browser / TV / HP ──HTTPS──► Nginx :443 ──► SiMasjid (Next.js) 127.0.0.1:3000 ──► PostgreSQL 127.0.0.1:5432
                                                  │
                                                  └─► unggahan poster/QRIS/foto: /var/lib/simasjid/uploads

cron (tiap 01.00) ──► http://127.0.0.1:3000/api/cron/harian   (sinkron jadwal salat + Ramadan)
```

Hanya port **22, 80, dan 443** yang terbuka ke internet. Aplikasi dan database hanya mendengarkan di `127.0.0.1`.

## Prasyarat

| Kebutuhan | Keterangan |
| --- | --- |
| VPS | Ubuntu 24.04 / 22.04 LTS atau Debian 12, **1 GB RAM minimal** (2 GB disarankan untuk build), disk ≥ 10 GB |
| Domain | Punya subdomain, mis. `masjid.contoh.or.id`, dengan **A record** ke IP VPS |
| Akses | Login SSH sebagai `root` atau pengguna ber-`sudo` |
| Waktu | Sekitar 30–45 menit |

Cek DNS sudah menunjuk ke VPS sebelum mulai: `dig +short masjid.contoh.or.id` harus menampilkan IP VPS Anda.

**Konvensi:** perintah berawalan `sudo` dijalankan sebagai administrator server. Perintah tanpa `sudo` pada langkah 4–5 dijalankan sebagai pengguna aplikasi `simasjid` (lihat Langkah 1).

---

## Langkah 1 — Siapkan Server

```sh
sudo apt-get update && sudo apt-get -y upgrade
sudo apt-get install -y git curl ca-certificates openssl ufw
sudo timedatectl set-timezone Asia/Jakarta   # sesuaikan zona waktu masjid (log dan cron ikut zona ini)
```

**Firewall** (pastikan port SSH benar sebelum `enable`; bila SSH Anda bukan port 22, ganti angkanya):

```sh
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

**Pengguna khusus aplikasi** (aplikasi tidak dijalankan sebagai `root`) beserta folder kerjanya:

```sh
sudo adduser --disabled-password --gecos "" simasjid
sudo mkdir -p /opt/simasjid /var/lib/simasjid/uploads /var/backups/simasjid
sudo chown -R simasjid:simasjid /opt/simasjid /var/lib/simasjid /var/backups/simasjid
sudo chmod 700 /var/backups/simasjid
```

**RAM 1 GB?** Tambahkan swap 2 GB agar `pnpm build` tidak dimatikan kernel:

```sh
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## Langkah 2 — Pasang Node.js dan pnpm

SiMasjid membutuhkan **Node.js ≥ 22** (Node 22 dan 24 sama-sama berjalan baik).

```sh
curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh
sudo -E bash /tmp/nodesource_setup.sh        # menambah repositori resmi NodeSource
sudo apt-get install -y nodejs
sudo npm install -g pnpm@10

node -v          # v22.x atau lebih baru
pnpm -v          # 10.x
command -v node  # biasanya /usr/bin/node (dipakai di Langkah 6)
```

> Tidak ingin memakai skrip NodeSource? Unduh biner resmi dari [nodejs.org](https://nodejs.org/en/download) lalu letakkan di `/usr/local/bin`. Sesuaikan path `node` di Langkah 6.

## Langkah 3 — Pasang PostgreSQL dan Buat Database

Butuh **PostgreSQL 15 atau lebih baru** (diuji pada 16).

```sh
# Ubuntu 24.04 (PG 16) atau Debian 12 (PG 15):
sudo apt-get install -y postgresql postgresql-contrib

# Ubuntu 22.04 hanya membawa PG 14: tambahkan repositori resmi PostgreSQL, lalu pasang PG 16.
# sudo apt-get install -y postgresql-common
# sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
# sudo apt-get install -y postgresql-16
```

Buat pengguna dan database. Sandi dibuat acak (hex, aman dipakai di URL):

```sh
DB_SANDI=$(openssl rand -hex 24)
sudo -iu postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE USER simasjid WITH PASSWORD '${DB_SANDI}';
CREATE DATABASE simasjid OWNER simasjid;
SQL
echo "DATABASE_URL=postgres://simasjid:${DB_SANDI}@127.0.0.1:5432/simasjid"
```

**Salin baris `DATABASE_URL=...` yang tercetak** (sandi hanya tampil sekali; bila hilang, atur ulang dengan `ALTER USER simasjid WITH PASSWORD '...'`). Uji koneksi:

```sh
psql "postgres://simasjid:<SANDI>@127.0.0.1:5432/simasjid" -c "select 1"
```

> **Pakai Neon / database terkelola?** Lewati langkah ini dan isi `DATABASE_URL` dengan connection string dari penyedia, lengkap dengan `?sslmode=require`.

Pastikan PostgreSQL tidak terbuka ke internet: `ss -ltn | grep 5432` harus menampilkan `127.0.0.1:5432` (bawaan Debian/Ubuntu).

## Langkah 4 — Ambil Kode dan Isi `.env`

Masuk sebagai pengguna aplikasi:

```sh
sudo -iu simasjid
git clone https://github.com/rsuregar/simasjid.git /opt/simasjid   # atau URL fork Anda
cd /opt/simasjid
cp .env.example .env
chmod 600 .env
nano .env
```

Isi `.env` seperti berikut (hapus baris khusus Docker `POSTGRES_*` dan `APP_PORT`):

```env
DATABASE_URL=postgres://simasjid:SANDI_DARI_LANGKAH_3@127.0.0.1:5432/simasjid
BETTER_AUTH_SECRET=<hasil: openssl rand -base64 32>
BETTER_AUTH_URL=https://masjid.contoh.or.id
CRON_SECRET=<hasil: openssl rand -base64 32, nilai BERBEDA>

# Unggahan (poster, QRIS, foto tema, audio tarhim) disimpan di disk lokal
UPLOAD_DIR=/var/lib/simasjid/uploads

# Biarkan kosong saat normal
PEMULIHAN_TOKEN=
REMOTE_ALLOWED_ORIGINS=
```

Hasilkan dua rahasia acak dengan `openssl rand -base64 32` (jalankan dua kali).

> **`BETTER_AUTH_URL` harus persis sama dengan alamat yang dibuka di browser**: `https`, tanpa garis miring di akhir. Bila salah, login ditolak (galat 403 / *Invalid origin*).

## Langkah 5 — Instal Dependensi, Migrasi Database, dan Build

Masih sebagai pengguna `simasjid` di `/opt/simasjid`:

```sh
pnpm install --frozen-lockfile
node --env-file=.env scripts/migrate.mjs
pnpm build
exit    # kembali ke akun administrator
```

- `scripts/migrate.mjs` hanya membaca `DATABASE_URL` dari lingkungan, itulah sebabnya dijalankan dengan `--env-file=.env`. Pesan `NOTICE ... already exists, skipping` pada run ulang itu normal.
- `pnpm build` memakan 2–5 menit. Jika gagal karena memori, lihat [Troubleshooting](#troubleshooting).

## Langkah 6 — Jalankan sebagai Layanan (systemd)

```sh
sudo tee /etc/systemd/system/simasjid.service >/dev/null <<'EOF'
[Unit]
Description=SiMasjid (Next.js)
After=network.target postgresql.service
Wants=postgresql.service

[Service]
Type=simple
User=simasjid
Group=simasjid
WorkingDirectory=/opt/simasjid
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /opt/simasjid/node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
SyslogIdentifier=simasjid

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now simasjid
sudo systemctl status simasjid --no-pager
sleep 3    # beri waktu Next.js menyala
curl -fsS http://127.0.0.1:3000/api/health
# {"ok":true,"status":"sehat","waktu":"..."}  -> aplikasi dan database sehat
```

Next.js membaca `.env` dari `WorkingDirectory` secara otomatis. Log aplikasi: `journalctl -u simasjid -f`.

<details>
<summary><strong>Alternatif: PM2</strong> (bila lebih nyaman memakai PM2 daripada systemd)</summary>

```sh
sudo npm install -g pm2
sudo -iu simasjid
cd /opt/simasjid
pm2 start node_modules/next/dist/bin/next --name simasjid -- start -H 127.0.0.1 -p 3000
pm2 save
exit
sudo pm2 startup systemd -u simasjid --hp /home/simasjid   # membuat layanan pm2-simasjid agar hidup lagi setelah reboot
```

> **Jebakan umum:** jangan menjalankan `node_modules/.bin/next` lewat PM2. Dengan pnpm, berkas itu adalah *shell script*, bukan JavaScript. PM2 menjalankannya dengan Node, terjadi `SyntaxError: Invalid or unexpected token`, tetapi PM2 tetap menampilkan status **online** padahal tidak ada yang mendengarkan di port. Selalu pakai `node_modules/next/dist/bin/next`.

</details>

## Langkah 7 — Nginx dan HTTPS

```sh
sudo apt-get install -y nginx certbot python3-certbot-nginx
sudo tee /etc/nginx/sites-available/simasjid >/dev/null <<'EOF'
server {
    listen 80;
    listen [::]:80;
    server_name masjid.contoh.or.id;

    # Batas unggahan terbesar aplikasi: restore backup 20 MB
    client_max_body_size 25m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
EOF
sudo ln -sf /etc/nginx/sites-available/simasjid /etc/nginx/sites-enabled/simasjid
sudo rm -f /etc/nginx/sites-enabled/default      # hanya bila VPS baru dan tidak ada situs lain
sudo nginx -t && sudo systemctl reload nginx
```

Ganti `masjid.contoh.or.id` dengan domain Anda, lalu pasang sertifikat HTTPS gratis (Let's Encrypt):

```sh
sudo certbot --nginx -d masjid.contoh.or.id --redirect --agree-tos -m email-anda@contoh.or.id
```

Uji dari luar server: `curl -fsS https://masjid.contoh.or.id/api/health`. Perpanjangan sertifikat berjalan otomatis lewat *timer* bawaan certbot (`systemctl list-timers | grep certbot`).

> `X-Forwarded-For $remote_addr` (menimpa, bukan menambah) sengaja dipakai. Aplikasi hanya bisa membatasi percobaan login **per IP** bila header ini berisi tepat satu alamat.

<details>
<summary><strong>Alternatif: Caddy</strong> (HTTPS otomatis, konfigurasi lebih ringkas)</summary>

Pasang Caddy mengikuti [petunjuk resmi](https://caddyserver.com/docs/install#debian-ubuntu-raspbian), lalu isi `/etc/caddy/Caddyfile`:

```caddy
masjid.contoh.or.id {
    encode gzip zstd
    request_body {
        max_size 25MB
    }
    reverse_proxy 127.0.0.1:3000
}
```

```sh
sudo systemctl reload caddy
```

</details>

### Bila domain memakai Cloudflare (awan oranye)

1. Setelah sertifikat terpasang, atur **SSL/TLS → mode Full (strict)**. Jangan pakai *Flexible* (menyebabkan *redirect loop* karena origin mengalihkan ke HTTPS).
2. **Teruskan IP asli pengunjung.** Tanpa ini, Cloudflare + Nginx mengirim dua alamat di `X-Forwarded-For` dan aplikasi mencatat peringatan `Rate limiting could not determine a client IP` di log: batas 5 percobaan masuk per menit lalu dipakai **bersama oleh semua orang**, sehingga beberapa percobaan salah dari siapa pun bisa mengunci login semua pengurus. Perbaiki dengan modul *real IP* Nginx (daftar IP Cloudflare diambil dari sumber resminya):

   ```sh
   sudo tee /etc/nginx/conf.d/cloudflare-realip.conf >/dev/null <<EOF
   # Dibuat dari https://www.cloudflare.com/ips (jalankan ulang bila daftar berubah)
   $(curl -fsS https://www.cloudflare.com/ips-v4 | sed 's/^/set_real_ip_from /; s/$/;/')
   $(curl -fsS https://www.cloudflare.com/ips-v6 | sed 's/^/set_real_ip_from /; s/$/;/')
   real_ip_header CF-Connecting-IP;
   EOF
   sudo nginx -t && sudo systemctl reload nginx
   ```

   Header `CF-Connecting-IP` hanya dipercaya bila sambungan datang dari alamat Cloudflare, sehingga tidak bisa dipalsukan dari luar.
3. Bila aplikasi **TV / Remote** gagal tersambung padahal browser normal, periksa **Security → Bots** (*Bot Fight Mode*) dan *challenge* WAF. Buat aturan yang mengizinkan jalur `/api/*` untuk domain ini.

## Langkah 8 — Cron Harian (Sinkron Jadwal Salat)

Aplikasi mengambil jadwal salat Kemenag (bulan ini dan bulan depan) serta periode Ramadan dari eQuran.id setiap kali `/api/cron/harian` dipanggil. Pasang di *crontab* milik pengguna `simasjid`:

```sh
sudo -u simasjid crontab -e
```

```cron
0 1 * * * /bin/bash -c 'set -a; . /opt/simasjid/.env; set +a; curl -fsS -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/harian >/dev/null 2>&1'
```

Uji sekarang:

```sh
sudo -u simasjid bash -c 'set -a; . /opt/simasjid/.env; set +a; curl -sS -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/harian'
```

- **200** → sinkron berhasil.
- **401** → `CRON_SECRET` salah atau header tidak terkirim.
- **500** sebelum `/setup` selesai → **normal**. Log aplikasi mencatat "Masjid belum diatur"; setelah Langkah 9 hasilnya menjadi 200.

Jam cron mengikuti zona waktu server (Langkah 1).

## Langkah 9 — Selesaikan Setup Awal (`/setup`)

Buka `https://masjid.contoh.or.id/setup` **segera setelah HTTPS aktif dan sebelum alamat dibagikan**. Siapa pun yang membukanya lebih dulu menjadi **pemilik (owner)**. Buat akun owner (sandi minimal 10 karakter), isi profil masjid (nama, alamat, provinsi/kabupaten-kota sesuai Kemenag, zona waktu, koordinat). Setelah selesai, halaman `/setup` terkunci.

Lalu:

- Tambahkan pengurus di **Pengaturan → Pengurus** (admin, editor, bendahara).
- Jalankan uji cron (Langkah 8) sekali lagi: sekarang hasilnya harus **200**. Lalu buka `/tv` di browser untuk melihat layar TV dengan jadwal salat. Panduan operasional ada di [`bantuan.md`](bantuan.md).

## Langkah 10 — Sambungkan TV dan HP Pengurus

- **Android TV / STB:** pasang APK **SiMasjid TV** dari [GitHub Releases](https://github.com/rsuregar/simasjid/releases), buka, lalu isi alamat `https://masjid.contoh.or.id`. Layar menampilkan kode pairing 6 karakter yang dimasukkan dari HP pengurus. Panduan lengkap: [`pasang-tv.md`](pasang-tv.md).
- **HP pengurus:** buka `https://masjid.contoh.or.id/remote` lalu **Tambahkan ke Layar Utama**, atau pasang APK **SiMasjid Remote**.
- **TV non-Android** (Tizen, webOS, mini PC): buka `https://masjid.contoh.or.id/tv` di browser atau Fully Kiosk Browser.

APK dari GitHub Releases bersifat **universal**: alamat server diketik sekali saat pertama dibuka, dan APK tersebut sudah bisa menyambung ke server Anda (origin aplikasi Android sudah diizinkan secara bawaan, tidak perlu `REMOTE_ALLOWED_ORIGINS`). Pakai HTTPS dengan sertifikat valid, karena Android menolak sertifikat *self-signed*.

### (Opsional) APK dengan alamat server sudah terisi

Bila ingin APK yang langsung terisi alamat masjid Anda, jalankan workflow GitHub Actions di **fork** repositori Anda (aktifkan Actions pada fork lebih dulu):

1. **Actions → Build Android TV APK → Run workflow**, isi:
   - `environment`: `production`, `build_type`: `release`
   - `api_url`: `https://masjid.contoh.or.id`
   - `build_number`: angka **lebih besar** dari nomor build APK yang sudah terpasang (nama berkas `...-v0.3.2-b5-release.apk` berarti build 5, isi `6`). Bila tidak lebih besar, Android menolak sebagai *downgrade*.
2. Ulangi untuk **Build Android Remote APK**.
3. Unduh `.apk` dan `.sha256` dari bagian **Artifacts** pada halaman *run*, lalu pasang seperti biasa.

Tanda tangan APK mengikuti *keystore* di repositori tempat workflow berjalan. Bila fork Anda belum memasang 4 *secret* keystore (lihat [`clients/README.md`](../clients/README.md)), hasilnya APK **debug**, yang tidak bisa menimpa APK rilis resmi (dan sebaliknya) tanpa menghapus aplikasi lama dulu.

---

## Pemeliharaan

### Update ke versi terbaru

Lakukan backup dulu (lihat bawah). Layar TV tetap menampilkan jadwal dari *cache* selama server berhenti sebentar, jadi jeda beberapa menit aman.

```sh
sudo systemctl stop simasjid
sudo -iu simasjid bash -c 'cd /opt/simasjid && git pull --ff-only && pnpm install --frozen-lockfile && node --env-file=.env scripts/migrate.mjs && pnpm build'
sudo systemctl start simasjid
curl -fsS http://127.0.0.1:3000/api/health
```

Server dihentikan selama build karena `pnpm build` menulis ulang folder `.next` yang sedang dilayani. Migrasi database selalu bersifat *additive*, jadi kembali ke versi kode lama (`git checkout <commit>` lalu build ulang) aman untuk data.

### Backup

Dua sumber data yang harus dicadangkan: **database** dan **folder unggahan**. Buat skrip sekali pakai:

```sh
sudo tee /usr/local/bin/simasjid-backup >/dev/null <<'EOF'
#!/bin/bash
set -euo pipefail
cd /opt/simasjid
set -a; . ./.env; set +a
DEST=/var/backups/simasjid
STAMP=$(date +%F)
pg_dump "$DATABASE_URL" | gzip > "$DEST/db-$STAMP.sql.gz"
tar czf "$DEST/uploads-$STAMP.tar.gz" -C "${UPLOAD_DIR:-/var/lib/simasjid/uploads}" .
# simpan 14 hari terakhir
find "$DEST" -type f \( -name 'db-*.sql.gz' -o -name 'uploads-*.tar.gz' \) -mtime +14 -delete
EOF
sudo chmod 755 /usr/local/bin/simasjid-backup
sudo -u simasjid /usr/local/bin/simasjid-backup && ls -lh /var/backups/simasjid
```

Jadwalkan harian (`sudo -u simasjid crontab -e`):

```cron
30 2 * * * /usr/local/bin/simasjid-backup >> /var/backups/simasjid/backup.log 2>&1
```

**Salin cadangan ke tempat lain** (komputer lain, penyimpanan objek, atau `rsync`/`rclone`), karena cadangan di server yang sama ikut hilang bila VPS rusak. Selain itu, menu **Pengaturan → Backup & Restore Data Masjid (.json)** di aplikasi dapat mengekspor data masjid untuk dipindahkan antarinstalasi.

### Restore

```sh
sudo systemctl stop simasjid
sudo -iu postgres psql -v ON_ERROR_STOP=1 -c "DROP DATABASE simasjid;" -c "CREATE DATABASE simasjid OWNER simasjid;"
sudo gunzip -c /var/backups/simasjid/db-AAAA-BB-CC.sql.gz | sudo -u simasjid bash -c 'cd /opt/simasjid && set -a && . ./.env && set +a && psql "$DATABASE_URL" -v ON_ERROR_STOP=1'
sudo tar xzf /var/backups/simasjid/uploads-AAAA-BB-CC.tar.gz -C /var/lib/simasjid/uploads
sudo chown -R simasjid:simasjid /var/lib/simasjid/uploads
sudo -iu simasjid bash -c 'cd /opt/simasjid && node --env-file=.env scripts/migrate.mjs'
sudo systemctl start simasjid
```

### Lupa sandi admin

Tambahkan sementara `PEMULIHAN_TOKEN=<openssl rand -base64 32>` ke `/opt/simasjid/.env`, jalankan `sudo systemctl restart simasjid`, buka `https://masjid.contoh.or.id/pemulihan`, lalu **hapus kembali** variabel itu dan restart.

---

## Daftar Periksa Keamanan

- [ ] `/setup` sudah diselesaikan oleh Anda (bukan orang lain).
- [ ] `ss -ltnp` menunjukkan aplikasi di `127.0.0.1:3000` dan PostgreSQL di `127.0.0.1:5432`, tidak ada yang di `0.0.0.0`.
- [ ] `sudo ufw status` hanya mengizinkan 22, 80, dan 443.
- [ ] `/opt/simasjid/.env` berizin `600` dan dimiliki `simasjid`.
- [ ] `PEMULIHAN_TOKEN` kosong saat tidak sedang dipakai.
- [ ] Login SSH memakai kunci (`PasswordAuthentication no` di `/etc/ssh/sshd_config`, uji dulu dari sesi kedua sebelum menutup sesi lama) dan `PermitRootLogin prohibit-password`.
- [ ] Pembaruan keamanan otomatis aktif: `sudo apt-get install -y unattended-upgrades`.
- [ ] Cadangan harian berjalan dan pernah dicoba dipulihkan.
- [ ] Bila memakai Cloudflare: mode SSL **Full (strict)** dan *real IP* terpasang (Langkah 7).

## Troubleshooting

| Gejala | Penyebab dan perbaikan |
| --- | --- |
| **502 Bad Gateway** | Aplikasi tidak berjalan atau port Nginx tidak cocok. Cek `sudo systemctl status simasjid`, `journalctl -u simasjid -n 80 --no-pager`, dan `ss -ltnp \| grep 3000`. |
| `EADDRINUSE: address already in use 127.0.0.1:3000` | Port 3000 dipakai proses lain (`ss -ltnp`). Ganti angka port **di dua tempat**: unit systemd (`-p`) dan Nginx (`proxy_pass`). |
| PM2 `online` tetapi tidak ada yang mendengarkan; log `SyntaxError: Invalid or unexpected token` | PM2 menjalankan `node_modules/.bin/next` (shell script pnpm). Pakai `node_modules/next/dist/bin/next` (lihat Langkah 6). |
| Login gagal / galat 403 *Invalid origin* | `BETTER_AUTH_URL` di `.env` tidak sama persis dengan alamat browser. Perbaiki, lalu `sudo systemctl restart simasjid`. |
| "Terlalu banyak percobaan. Coba lagi dalam 1 menit" | Batas 5 percobaan masuk/menit. Bila terjadi pada banyak orang sekaligus dan log memuat `could not determine a client IP`, terapkan *real IP* Cloudflare (Langkah 7). |
| Unggah poster/backup gagal dengan 413 | `client_max_body_size` Nginx terlalu kecil. Pakai ≥ `25m` lalu `sudo systemctl reload nginx`. |
| Gambar/audio unggahan hilang atau gagal disimpan | `UPLOAD_DIR` harus menunjuk folder persisten milik `simasjid`: `sudo chown -R simasjid:simasjid /var/lib/simasjid`. |
| `DATABASE_URL belum diatur` saat migrasi | Jalankan `node --env-file=.env scripts/migrate.mjs` dari `/opt/simasjid` (skrip hanya membaca environment). |
| `pnpm build` mati (`Killed` / `JavaScript heap out of memory`) | Kurang RAM. Tambah swap (Langkah 1), lalu `NODE_OPTIONS=--max-old-space-size=2048 pnpm build`. |
| `pnpm: command not found` untuk pengguna `simasjid` | Pasang global sebagai administrator: `sudo npm install -g pnpm@10`. |
| Cron mengembalikan 401 | `CRON_SECRET` di crontab/`.env` berbeda dari yang dipakai aplikasi. Restart aplikasi setelah mengubah `.env`. |
| Cron mengembalikan 500 | Sebelum `/setup` selesai: normal. Sesudahnya, lihat `journalctl -u simasjid -n 80` (biasanya eQuran.id atau provinsi/kota belum diisi di profil masjid). |
| APK TV/Remote tidak bisa tersambung | Pastikan HTTPS valid (bukan *self-signed*), `curl https://domain/api/health` dari luar berhasil, dan Cloudflare tidak menantang jalur `/api/*` (Langkah 7). |
| APK TV sudah pairing tetapi layar hitam (`ERR_BLOCKED_BY_RESPONSE`) | Nginx/panel mengirim `X-Frame-Options: SAMEORIGIN` pada jalur `/tv`. Tambahkan blok `location @reverse_proxy_tv` + `location ^~ /tv` tanpa `X-Frame-Options` (lihat bagian panel di bawah & `docs/pasang-tv.md`). |
| Setelah `git pull`, halaman error 500 | Build belum dijalankan atau `.next` setengah jadi. Hentikan layanan, jalankan `pnpm build` lagi, lalu mulai kembali. |

## Bila VPS Memakai Panel (CloudPanel, aaPanel, Plesk, dan sejenisnya)

Ikuti Langkah 1–6 untuk menjalankan aplikasi (pengguna sistem, `.env`, build, layanan). Untuk web server, **jangan** membuat konfigurasi Nginx sendiri. Buat situs bertipe **reverse proxy** di panel dan arahkan ke `http://127.0.0.1:<port>`:

- Pilih port yang **benar-benar kosong**. Panel sering sudah memakai port seperti 8080/8090 (mis. untuk PHP-FPM): cek `ss -ltnp` lebih dulu, lalu pakai port itu di `-p` pada unit systemd dan di URL reverse proxy.
- Pastikan batas unggah situs ≥ 25 MB (CloudPanel bawaannya 64 MB) dan sertifikat HTTPS dikelola panel.
- **Penting untuk APK Android TV (`X-Frame-Options`):** CloudPanel menyertakan `include /etc/nginx/global_settings;` yang mengirim `X-Frame-Options: SAMEORIGIN`. Agar `<iframe>` APK TV dapat memuat `/tv` dan `/tv/<slug>` tanpa layar hitam, tambahkan `location @reverse_proxy_tv` (dengan `add_header` tanpa `X-Frame-Options`) dan `location ^~ /tv { try_files $uri @reverse_proxy_tv; }` di editor **Vhost** panel — rinciannya ada di [docs/pasang-tv.md](pasang-tv.md).
- Langkah 8 (cron), Pemeliharaan, dan Troubleshooting berlaku sama.
