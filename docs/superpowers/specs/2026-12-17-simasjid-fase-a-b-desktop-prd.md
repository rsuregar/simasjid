# PRD: SiMasjid Fase A (Retensi & Keamanan Data) & Fase B (Desktop Lokal PGlite)

- **Tanggal:** 2026-12-17
- **Status:** Disetujui untuk Eksekusi Berurutan (Fase A → Fase B)
- **Target:** Pengurus DKM, Bendahara, Sekretaris, & Operator TV Masjid Indonesia

---

## 1. Latar Belakang & Keputusan Eksekutif

- **CEO (Adopsi):** Mayoritas masjid di Indonesia tidak memiliki staf IT, enggan mengelola akun cloud/domain, dan sering menghadapi koneksi internet yang tidak stabil. SiMasjid harus hadir dalam 2 jalur setara: **Desktop Lokal 1-Klik (Offline-First)** dan **Cloud/VPS**.
- **CMO (Retensi & Pertumbuhan Organik):** Dua kebutuhan nyata yang mendorong penggunaan rutin mingguan dan adopsi organik adalah **Broadcast WhatsApp 1-Klik** (Kas Jumat, Petugas Jumat, Agenda, Progres Donasi) serta **Audio Tarhim / Pengingat MP3 Kustom** menjelang salat.
- **CTO (Arsitektur Single Codebase):** Memanfaatkan fondasi Next.js Standalone (`NEXT_OUTPUT=standalone`), media lokal (`/api/media/[...path]`), dan PostgreSQL *in-process* (**PGlite**) yang sudah kompatibel 100% dengan seluruh migrasi Drizzle dan Better Auth.

---

## 2. Ruang Lingkup Fase A — Retensi & Keamanan Data (Web + TV)

### A1. Asisten Broadcast WhatsApp 1-Klik
- **Tujuan:** Memudahkan pengurus menyalin atau langsung membuka WhatsApp (`https://wa.me/?text=...`) berisi ringkasan rapi berformat WhatsApp (`*tebal*`, poin, tanggal Indonesia).
- **Template yang tersedia:**
  1. **Laporan Kas Bulanan / Jumat** (`/admin/kas`): kop nama masjid, periode, saldo awal/masuk/keluar/akhir, rekap per pos, dan tautan portal kas (bila publik aktif). **Wajib zero-PII** (tidak ada keterangan transaksi / nama donatur).
  2. **Jadwal Petugas Jumat** (`/admin/petugas`): tanggal Jumat, Khatib, Imam, Muadzin, Bilal, Tema Khutbah.
  3. **Agenda Kegiatan Terdekat** (`/admin/agenda`): daftar agenda mendatang (judul, waktu, lokasi, pemateri).
  4. **Progres Program Donasi** (`/admin/donasi`): nama program aktif, capaian, target, persentase, dan ajakan infaq.
  5. **Pengingat Peminjaman Inventaris (Privat Pengurus)** (`/admin/inventaris`): daftar pinjaman aktif/lewat tenggat untuk koordinasi internal pengurus.
- **Komponen:** `src/lib/broadcast/wa.ts` (fungsi murni teruji unit) + `src/components/admin/TombolBroadcastWa.tsx` (dialog pratinjau/edit ringan, tombol **Salin Teks**, dan tombol **Buka WhatsApp**).

### A2. Audio Tarhim / Pengingat MP3 Kustom
- **Tujuan:** Takmir dapat mengunggah file audio MP3 tarhim / shalawat / pengingat sendiri (≤ 5 MB) yang otomatis diputar di TV `X` menit sebelum waktu salat yang dipilih (Subuh, Dzuhur, Ashar, Maghrib, Isya).
- **Perubahan Schema (Additive — `drizzle/0018_audio_tarhim_kustom.sql`):**
  - `masjid.audio_tarhim_url text` (URL media lokal atau Vercel Blob)
  - `masjid.audio_tarhim_menit_sebelum integer not null default 10` (rentang 1–30 menit)
  - `masjid.audio_tarhim_waktu jsonb not null default '["subuh","maghrib"]'::jsonb` (daftar waktu salat aktif)
- **Unggahan (`/api/upload`):**
  - Kategori baru `audio-tarhim` (peran `admin`, `editor`), format `audio/mpeg` / `audio/mp3` / `audio/mp4` / `audio/ogg` / `audio/wav`, batas ukuran **5 MB**, disimpan via mekanisme sama (Vercel Blob / `/api/media/audio-tarhim/...`).
- **Pemutaran di TV (`useSuaraTv`):**
  - Hitung jendela tarhim aktif: saat `nowMs` masuk `[adzanMs - menitSebelum*60_000, adzanMs - 10_000]` pada waktu salat yang dicentang (dan bukan mode darurat/salat/iqamah), putar `audioTarhimUrl` sekali per waktu salat per hari, jeda murottal sementara bila sedang berjalan, dan otomatis berhenti tepat saat adzan masuk.
  - Dapat dites langsung di `/admin/pengaturan` menggunakan `<audio controls>`.

### A3. Backup & Restore Data Masjid (JSON Portabel)
- **Tujuan:** Memungkinkan ekspor penuh data satu masjid (scoped `masjidId`) menjadi satu berkas `.json` terstruktur dan memulihkannya kembali secara atomik — fondasi migrasi Cloud ↔ Desktop maupun pemulihan darurat.
- **Endpoint (Khusus `owner`/`admin`):**
  - `GET /api/admin/backup` → menghasilkan JSON berversi (`versi: 1`, `dieksportPada`, `masjid`, serta tabel operasional milik `masjidId`: `jadwalSalat`, `ramadan`, `petugasJumat`, `agenda`, `tayangan`, `siaran`, `pengumuman`, `kasPos`, `kasKategori`, `kasTransaksi`, `inventarisBarang`, `inventarisPeminjaman`, `inventarisPerawatan`, `zakatTransaksi`, `kurbanKelompok`, `kurbanPeserta`, `kurbanDistribusi`, `petugasHarian`, `piketMarbot`, `pengurusDkm`, `programDonasi`, `kajianSeri`, `kajianSesi`, `acaraDaftar`).
  - `POST /api/admin/restore` → memvalidasi format JSON dengan Zod, lalu menimpa data operasional masjid aktif secara **atomik dalam satu transaksi DB** sambil mempertahankan akun login/keanggotaan (`user`, `pengguna_masjid`) dan isolasi `masjid_id`.
- **UI (`/admin/pengaturan`):** Kartu **Backup & Restore Data Masjid** dengan tombol **Unduh Backup (.json)** dan **Pulihkan dari Berkas Backup** (dengan dialog konfirmasi ganda).

---

## 3. Ruang Lingkup Fase B — SiMasjid Desktop Lokal (`desktop/`)

### Arsitektur
- **Stack:** **Tauri v2 (Rust + WebView Native) + Sidecar Node + Next.js Standalone + Embedded PGlite (`@electric-sql/pglite` + `@electric-sql/pglite-socket`)**.
- **Direktori Data Pengguna (`userData`):**
  - `<userData>/db/` — folder PostgreSQL PGlite persisten.
  - `<userData>/uploads/` — file gambar & MP3 unggahan lokal (`UPLOAD_DIR`).
  - `<userData>/backups/` — auto-backup harian otomatis (rotasi 7 file terakhir).
  - `<userData>/config.json` — rahasia `BETTER_AUTH_SECRET`, `CRON_SECRET`, port (`3000`), preferensi autostart & dual-monitor TV.

### Fitur Inti Desktop
1. **Boot Mandiri Tanpa Dependensi:**
   - Saat aplikasi dibuka: otomatis bangun rahasia kriptografi lokal (sekali saja), nyalakan `PGLiteSocketServer` di port lokal dinamis/tetap, jalankan migrasi Drizzle (`drizzle/*.sql`) otomatis, lalu jalankan Next.js standalone server pada `0.0.0.0:<port>`.
2. **System Tray & Panel Kendali Desktop:**
   - Ikon di System Tray (Windows/macOS/Linux) dengan menu cepat: **Buka Panel Admin**, **Buka Layar TV**, **Tampilkan di Monitor 2 (HDMI Fullscreen)**, **Backup Sekarang ke Folder/Flashdisk**, **Buka Folder Data**, dan **Keluar Aman (Graceful Shutdown PGlite)**.
   - Jendela dasbor kecil menampilkan alamat LAN (`http://<IP-LAN>:3000`) + **QR Code** untuk langsung menghubungkan HP Remote & Android TV di Wi-Fi yang sama.
3. **Dual-Monitor HDMI & Auto-Start:**
   - Deteksi layar kedua via `screen.getAllDisplays()` dan buka jendela `/tv` fullscreen tanpa bingkai (*kiosk-friendly*) di monitor HDMI, sementara monitor utama tetap bebas dipakai pengurus.
   - Opsi **Jalankan otomatis saat komputer menyala** (`app.setLoginItemSettings`).
4. **Scheduler Cron Internal & Auto-Backup Harian:**
   - Timer internal memanggil `/api/cron/harian` setiap pukul `01:00` (sinkron jadwal Kemenag bila online).
   - Auto-backup harian folder PGlite + rotasi maksimal 7 arsip terbaru untuk proteksi listrik padam.
5. **CI Release Otomatis (`.github/workflows/release-desktop.yml`):**
   - Dipicu tag `release-desktop-v*`, membangun installer Tauri v2 **Windows (`.msi`/`.exe`)**, **macOS (`.dmg`)**, dan **Linux (`.AppImage`/`.deb`)** lengkap dengan checksum `.sha256` di GitHub Releases.
