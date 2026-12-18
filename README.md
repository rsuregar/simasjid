# SiMasjid

Aplikasi jadwal salat, layar TV masjid 24/7, dan manajemen takmir _open source_ (lisensi MIT). Dibangun dengan **Next.js 16 (App Router)**, **Drizzle ORM + PostgreSQL**, dan **Better Auth** — bisa di-deploy gratis di **Vercel Hobby** maupun **mandiri (non-Vercel)** lewat Docker Compose, VPS, Coolify/Dokploy, Railway, atau Mini PC lokal masjid.

Selain versi web (`/tv`, `/admin`, `/remote`, `/`, `/kas`), repositori ini juga menyediakan:
- **SiMasjid Desktop Offline-First** (`.exe` / `.dmg` / `.AppImage` dengan **database PostgreSQL PGlite lokal**, tanpa cloud/Docker, dual-monitor HDMI, & server LAN) di direktori [`desktop/`](desktop/README.md).
- **Aplikasi Klien Android TV (APK)** dan **Remote HP (Android APK & PWA)** di direktori [`clients/`](clients/README.md).

## Fitur Utama

- **Layar TV 24/7 (`/tv`)**: 5 tema bawaan (_Zaitun_, _Kobalt_, _Pualam_, _Bata_, _Arang_) + tema foto masjid sendiri, mesin keadaan lengkap (`normal`, `menjelang`, `iqamah`, `salat`, `jumat`), hitung mundur **Imsak / Buka Puasa** langsung saat Mode Ramadan & hari besar Islam, bunyi pengingat, pengumuman suara, **Audio Tarhim MP3 kustom sebelum salat**, poster sorotan layar penuh, _running text_, dan tahan offline hingga **36 hari**.
- **Konten & Siaran TV**: Petugas Jumat, agenda masjid, tayangan (teks, poster, ayat Al-Qur'an, doa harian dari equran.id), siaran kajian YouTube (tunggal & _playlist_), murottal otomatis + kontrol remote TV, serta pengumuman darurat & kabar duka.
- **Keuangan, Broadcast WA, & Transparansi**: Pencatatan kas _immutable_ (tanpa hapus/ubah permanen, hanya batal beralasan), saldo per pos, ekspor CSV, **Cetak Laporan Kas Mading 1 halaman** (`@media print`, _zero-PII_ dengan kolom tanda tangan DKM/Bendahara), **Asisten Broadcast WhatsApp 1-Klik** (Kas, Petugas Jumat/Harian, Agenda, Donasi, ZISWAF, Inventaris), **Backup & Restore Data Masjid (JSON)** di `/admin/pengaturan`, tampilan QRIS infaq, **Program Donasi & Progres Pembangunan**, **Poster QR Code Portal Masjid siap cetak (A4)**, serta portal jamaah publik (`/`, `/kas`, `/kajian`, `/m/[slug]`, `/m/[slug]/kas`) dengan navigasi cepat mobile.
- **Operasional Takmir & DKM (M6–M10)**: **Inventaris, Aset, & Wakaf Publik** (katalog barang + foto, peminjaman warga, jadwal perawatan berkala + peringatan Beranda, ekspor CSV, tampilan aset wakaf _zero-PII_ di portal), **ZISWAF & Kurban** (buku zakat _void-only_ presisi gram, patungan sapi maks. 7 peserta, distribusi daging, **cetak kuitansi zakat `ZKT-xxxx` & kupon daging kurban `KBN-xx-xxx`**, slide TV agregat _zero-PII_), **Petugas Salat Harian, Piket Marbot privat, & Struktur Pengurus DKM** di portal publik, serta **Arsip Kajian & RSVP Jamaah** (`/admin/kajian`, `/kajian`).
- **Remote TV & Aplikasi Android (`v0.3.1+`)**: Kendali murottal, volume/bisu, preset pengumuman darurat + durasi, ganti tema, sinkronisasi TV, **Pemilih Masjid Aktif (_Masjid Switcher_)**, serta **Tab Konten & Tema Lengkap** (tema/foto latar, _running text_, petugas Jumat, agenda, poster/tayangan dengan pratinjau thumbnail & edit cepat, siaran) dari HP lewat PWA (`/remote`) atau APK Android (`id.simasjid.tv` & `id.simasjid.remote`). Mendukung **LAN Direct** (mDNS + HMAC-SHA256), **PIN opsional (4–6 digit)** untuk Menu Pengurus TV, serta hemat kuota Vercel Hobby & Neon melalui arsitektur _Two-Step CDN Signal_.
- **Hak Akses Berbasis Peran & Multi-Masjid**: `owner`/`admin`, `editor`, dan `bendahara` dengan verifikasi di server dan isolasi data per `masjid_id`.

---

## Deploy ke Vercel (≤ 30 Menit)

[![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Frsuregar%2Fsimasjid&env=BETTER_AUTH_SECRET,CRON_SECRET&project-name=simasjid&repository-name=simasjid)

### Prasyarat

- Akun [GitHub](https://github.com) gratis.
- Akun [Vercel Hobby](https://vercel.com) gratis.

### Langkah Deploy

1. **Fork & Import Proyek ke Vercel**
   Klik tombol **Deploy to Vercel** di atas, **atau** _(lebih andal bila muncul galat izin membuat repo di GitHub)_: **Fork** repositori ini ke akun GitHub Anda → buka [vercel.com/new](https://vercel.com/new) → pilih **`simasjid`** di **Import Git Repository** → klik **Import**.

2. **Tambahkan Database Neon (PostgreSQL)**
   Di Dashboard Vercel proyek Anda → tab **Storage** → **Create Database** → pilih **Neon** (matikan **Managed Better Auth** & **Realtime**, pilih paket **Free** & region **Singapore**). Variabel `DATABASE_URL` akan terisi otomatis.

3. **Tambahkan Vercel Blob (untuk Poster, QRIS, & Foto Tema)**
   Di tab **Storage** → **Create Database** → pilih **Blob** dengan akses **Public**. Variabel `BLOB_READ_WRITE_TOKEN` akan terisi otomatis.

   > Panduan langkah demi langkah lengkap (Vercel + Neon + Vercel Blob maupun Standalone/Docker/VPS) tersedia di **[`docs/panduan-install.md`](docs/panduan-install.md)**.

4. **Isi Environment Variables**
   Di **Project → Settings → Environment Variables**, tambahkan:

   | Variabel                 | Wajib | Keterangan                                                                                                               |
   | ------------------------ | ----- | ------------------------------------------------------------------------------------------------------------------------ |
   | `BETTER_AUTH_SECRET`     | Ya    | String acak 32 byte untuk sesi login (`openssl rand -base64 32`).                                                        |
   | `CRON_SECRET`            | Ya    | String acak berbeda untuk autentikasi cron harian (`openssl rand -base64 32`).                                           |
   | `DATABASE_URL`           | Ya    | Otomatis dari integrasi **Neon**.                                                                                        |
   | `BLOB_READ_WRITE_TOKEN`  | Ya    | Otomatis dari integrasi **Vercel Blob** (untuk unggah poster, QRIS, dan foto tema).                                      |
   | `PEMULIHAN_TOKEN`        | Tidak | **Biarkan kosong saat normal.** Hanya diisi sementara bila admin lupa kata sandi.                                        |
   | `REMOTE_ALLOWED_ORIGINS` | Tidak | Daftar origin tambahan dipisahkan koma jika memasang Remote PWA di domain terpisah (mis. `https://remote.masjid.or.id`). |

   Untuk membuat nilai acak di terminal:

   ```sh
   openssl rand -base64 32
   ```

5. **Redeploy & Jalankan Migrasi Otomatis**
   Setiap build di Vercel otomatis menjalankan `pnpm db:migrate && pnpm build` (lihat [`vercel.json`](vercel.json)), serta menjadwalkan cron harian `0 18 * * *` (UTC, pukul `01.00 WIB`) ke `/api/cron/harian` untuk menyinkronkan jadwal salat Kemenag (equran.id).

6. **Selesaikan Wizard Awal (`/setup`)**
   Buka `https://<domain-masjid>/setup`:
   - Buat akun **Admin Takmir** pertama (kata sandi minimal 10 karakter).
   - Isi nama masjid, alamat, provinsi/kabupaten-kota (Kemenag), zona waktu, dan koordinat cadangan.
   - Setelah selesai, halaman `/setup` terkunci otomatis secara permanen.

7. **Pasang di TV & HP Pengurus**
   - **Layar TV:** pasang **Aplikasi Android TV SiMasjid** (lihat [GitHub Releases](https://github.com/rsuregar/simasjid/releases)) atau buka `https://<domain-masjid>/tv` di browser TV. Panduan lengkap di [`docs/pasang-tv.md`](docs/pasang-tv.md).
   - **Remote HP Pengurus:** buka `https://<domain-masjid>/remote` di Chrome/Safari HP lalu pilih **Tambahkan ke Layar Utama (Add to Home Screen)**, atau pasang APK Android Remote dari GitHub Releases.

8. **Memperbarui ke Versi Terbaru**
   Buka repositori hasil clone/fork di GitHub lalu klik **Sync fork → Update branch**. Vercel akan otomatis menjalankan migrasi baru (selalu _additive_) dan men-deploy ulang.

---

## Deploy Mandiri / Non-Vercel (Docker, VPS, Coolify, Mini PC)

Tidak harus memakai Vercel. SiMasjid menyediakan [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml) (PostgreSQL 16 + App + Cron harian otomatis + volume unggahan lokal `/data/uploads`), dan endpoint kesehatan `/api/health`.

```sh
git clone https://github.com/rsuregar/simasjid.git
cd simasjid
cp .env.example .env
# Isi POSTGRES_PASSWORD, BETTER_AUTH_SECRET, BETTER_AUTH_URL, CRON_SECRET
docker compose up -d --build
```

Panduan lengkap untuk **Docker Compose**, **Coolify / Dokploy / Railway / Fly.io**, **VPS Node.js (PM2 / systemd)**, reverse proxy HTTPS (Caddy/Nginx), dan backup tersedia di **[`docs/deploy-mandiri.md`](docs/deploy-mandiri.md)**. Untuk **VPS Ubuntu/Debian biasa** langkah demi langkah tanpa Docker, lihat **[`docs/install-vps.md`](docs/install-vps.md)**.

### Deploy Cepat dari Lokal ke VPS (Next.js Standalone)

Untuk VPS yang sudah terkonfigurasi (`masjid` di `~/.ssh/config`), tersedia script deploy satu perintah tanpa `node_modules` atau `next build` di server:

```bash
# Simulasi sebelum deploy
pnpm --config.verify-deps-before-run=false deploy:prod --dry-run

# Build standalone di lokal, migrasi Drizzle, & deploy atomik ke VPS
pnpm --config.verify-deps-before-run=false deploy:prod
```

*(Jika `verify-deps-before-run=false` sudah disetel di `~/.npmrc`, cukup jalankan `pnpm deploy:prod`.)*

**Cara kerja `scripts/deploy-local.sh`:**
1. Menjalankan `pnpm run typecheck` dan `NEXT_OUTPUT=standalone pnpm build` di lokal.
2. Mengemas `.next/standalone`, `.next/static`, `public`, `drizzle`, dan `scripts/migrate.mjs` (tanpa `.env` / `.uploads` lokal).
3. Mengunggah ke `/home/masjid/app/releases/local-...`, menjalankan migrasi Drizzle memakai `.env` server, melakukan *atomic switch* symlink `/home/masjid/app/current`, `pm2 reload`, serta verifikasi `https://masjid.alakhyar.sch.id/api/health` (otomatis rollback jika gagal, maksimal 2 rilis disimpan).
4. Otomatis membuat annotated Git tag & GitHub Release beserta lampiran artefak lewat `scripts/github-release.sh` (gunakan `--tag <nama>`, `--no-release`, atau `--no-attach-asset`).

---

## Dokumentasi & Bantuan

- **[Panduan Instalasi Lengkap: Vercel & Standalone (`docs/panduan-install.md`)](docs/panduan-install.md)** — langkah demi langkah deploy via Vercel (Neon + Vercel Blob), Next.js Standalone (Node/PM2/systemd), Docker Compose, dan PaaS non-Vercel.
- **[Panduan Deploy Mandiri / Non-Vercel (`docs/deploy-mandiri.md`)](docs/deploy-mandiri.md)** — referensi cepat Docker Compose, VPS Linux, reverse proxy HTTPS, dan backup.
- **[Panduan Install di VPS Biasa (`docs/install-vps.md`)](docs/install-vps.md)** — langkah demi langkah di Ubuntu/Debian tanpa Docker: Node.js, PostgreSQL, systemd, Nginx + HTTPS (termasuk Cloudflare), cron harian, backup/restore, update, dan APK TV/Remote dengan alamat server sendiri.

- **[Panduan Operasional Pengurus (`docs/bantuan.md`)](docs/bantuan.md)** — cara memakai setiap modul (Jadwal, Petugas Jumat/Harian/DKM, Agenda, Tayangan, Siaran YouTube/Murottal, Pengumuman, Kas & Cetak Mading, QRIS, Inventaris & Wakaf, ZISWAF & Kuitansi/Kupon, Program Donasi, Kajian & RSVP, Poster QR Portal, serta Remote TV). Juga tersedia langsung di dalam aplikasi pada menu **Bantuan** (`/admin/bantuan`).
- **[Panduan Pemasangan TV & Uji Offline (`docs/pasang-tv.md`)](docs/pasang-tv.md)** — pemasangan APK Android TV (`v0.3.1+`), LAN Direct mDNS + HMAC-SHA256, PIN Menu Pengurus, konfigurasi Fully Kiosk Browser, cara uji offline, dan pemeliharaan otomatis.
- **[Panduan SiMasjid Desktop Offline-First (`desktop/README.md`)](desktop/README.md)** — menjalankan SiMasjid secara lokal di PC/Mini PC masjid (Windows/macOS/Linux) dengan database PGlite lokal, Dual-Monitor HDMI, dan server LAN.
- **[Panduan Klien Android TV & Remote (`clients/README.md`)](clients/README.md)** — cara build lokal & rilis otomatis APK Android TV (`id.simasjid.tv`) dan Remote (`id.simasjid.remote`) lewat GitHub Actions.
- **[PRD Pengembangan Fase 2 / v2.0 (`docs/superpowers/specs/2026-12-16-simasjid-pengembangan-v2-prd.md`)](docs/superpowers/specs/2026-12-16-simasjid-pengembangan-v2-prd.md)** — spesifikasi dan roadmap modul lanjutan: Inventaris & Aset (M6), Zakat & Kurban (M7), Petugas Harian & DKM (M8), Program Donasi & Progres Target (M9), serta Arsip Kajian & RSVP Jamaah (M10).

---

## Pemulihan Admin (`PEMULIHAN_TOKEN`)

Karena SiMasjid tidak memerlukan layanan email pihak ketiga, pemulihan kata sandi admin menggunakan token sementara dari pemilik akun Vercel:

1. Di Dashboard Vercel (**Project → Settings → Environment Variables**), tambahkan `PEMULIHAN_TOKEN` berisi string acak **minimal 32 karakter** (`openssl rand -base64 32`).
2. Lakukan **Redeploy** agar variabel aktif.
3. Buka `https://<domain-masjid>/pemulihan`, masukkan token pemulihan, pilih akun admin (atau ID pengguna), dan atur kata sandi baru (minimal 10 karakter).
4. Setelah berhasil, **hapus kembali** `PEMULIHAN_TOKEN` dari Dashboard Vercel lalu **Redeploy** agar rute `/pemulihan` kembali terkunci (404).

> **Catatan keamanan:** Pembatas percobaan login (`/masuk`) dan pemulihan (`/pemulihan`) berjalan _best-effort_ di memori instans _serverless_.

---

## Memantau Kuota Neon & Vercel Hobby

SiMasjid dirancang agar nyaman berjalan di paket gratis (Neon Free 100 CU-jam/bulan & Vercel Hobby):

- Cache `/api/tv` diinvalidasi otomatis lewat `revalidateTag` setelah pengurus menyimpan perubahan atau cron selesai.
- Remote TV menggunakan mekanisme **Two-Step CDN Signal**: TV memantau endpoint ringan `/api/tv/sinyal` (di-cache di Edge CDN) dan hanya memanggil database saat ada perintah baru.
- **Cara memantau:**
  - **Neon:** Dashboard Neon → **Project → Monitoring / Usage** (pantau _Compute hours_ dan _Storage_).
  - **Vercel Hobby:** Dashboard Vercel → **Usage** (pantau invokasi _Functions_, _Edge Requests_, _Blob Storage_, dan _Cron_).

---

## Pengembangan Lokal

Prasyarat: **Node `>= 22`** dan **`pnpm`**.

```sh
pnpm install
cp .env.example .env
# Isi BETTER_AUTH_SECRET dan CRON_SECRET di .env (mis. `openssl rand -base64 32`)

# Terminal 1 — PostgreSQL lokal (PGlite) di port 5432
pnpm db:dev

# Terminal 2 — Migrasi & server pengembangan
pnpm db:migrate
pnpm dev            # http://localhost:3000 (atau `pnpm dev -- --port 3001`)
```

### Perintah Verifikasi

- `pnpm test` — unit & integration test (Vitest + PGlite)
- `pnpm test:e2e` — end-to-end & audit aksesibilitas axe-core (Playwright, database terisolasi di port `5433`)
- `pnpm lint` — ESLint
- `pnpm typecheck` — `next typegen && tsc --noEmit`
- `pnpm build` — build produksi Next.js
- `pnpm start` — jalankan build produksi

Untuk pengembangan aplikasi **Desktop (Tauri v2)** di direktori `desktop/`, lihat [`desktop/README.md`](desktop/README.md).
Untuk pengembangan aplikasi **Android TV & Remote** di direktori `clients/`, lihat [`clients/README.md`](clients/README.md).

---

## Referensi & Ucapan Terima Kasih

Terima kasih sebesar-besarnya (*Jazakumullahu khairan katsiran*) kepada para penyedia layanan dan proyek *open source* yang memungkinkan SiMasjid hadir gratis untuk masjid:

- **[eQuran.id](https://equran.id)** (`equran` SDK & API terbuka) — penyedia data **Jadwal Salat Kemenag**, **Al-Qur'an & Terjemahan Bahasa Indonesia**, **Audio Murottal per surat/ayat**, serta **Kumpulan Doa Harian** yang menjadi tulang punggung konten keislaman di layar TV SiMasjid.
- **[Adhan.js](https://github.com/batoulapps/adhan-js)** — pustaka perhitungan astronomi waktu salat lokal sebagai cadangan *offline* penuh ketika koneksi internet masjid terputus.
- **[PGlite](https://pglite.dev)** & **[Tauri v2](https://v2.tauri.app)** — memungkinkan database PostgreSQL penuh berjalan secara lokal di **SiMasjid Desktop Offline-First** tanpa Docker atau server eksternal.

---

Lisensi: **MIT**.
