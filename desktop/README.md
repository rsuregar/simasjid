# SiMasjid Desktop (Offline-First Lokal — Tauri v2)

Aplikasi desktop ringan berbasis **Tauri v2 (Rust + WebView Native)** untuk **Windows (`.msi`/`.exe`)**, **macOS (`.dmg`)**, dan **Linux (`.AppImage`/`.deb`)** bagi masjid yang ingin menjalankan SiMasjid di **Mini PC / PC Sekretariat** tanpa akun cloud, tanpa Docker, dan tanpa perlu install PostgreSQL secara manual.

## Arsitektur

- **Shell Native Tauri v2 (Rust):** memakai WebView bawaan OS (WKWebView / WebView2 / WebKitGTK), sangat hemat RAM dan ukuran installer jauh lebih kecil dibanding Electron.
- **Sidecar Node + Embedded PostgreSQL (`@electric-sql/pglite` + `@electric-sql/pglite-socket`):** menjalankan database PostgreSQL penuh langsung di dalam aplikasi, menyimpan data ke folder lokal (`<appDataDir>/simasjid-data/db`) dan menjalankan seluruh migrasi Drizzle (`drizzle/*.sql`) otomatis saat boot.
- **Next.js Standalone (`0.0.0.0:3000`):** melayani `/admin`, `/tv`, `/remote`, dan portal LAN sehingga HP pengurus dan Android TV di Wi-Fi masjid yang sama langsung terhubung lewat QR Code di dasbor.
- **Dual-Monitor HDMI & System Tray:** membuka layar `/tv` fullscreen di monitor ke-2 (TV HDMI) sementara monitor utama tetap bebas dipakai pengurus, serta berjalan di latar belakang (_close-to-tray_).
- **Auto-Backup Harian & Keluar Aman:** rotasi 7 salinan lokal + tombol backup 1-klik ke Flashdisk/folder tujuan, serta penutupan PGlite secara aman (*graceful shutdown* via loopback API bertoken acak).

## Pengembangan Lokal

Prasyarat: **Node `>= 22`**, **`pnpm`**, dan **Rust (`rustup` / `cargo`)**.

```sh
cd desktop
npm install
npm test
npm run typecheck

# Bangun bundel Next.js standalone + sidecar Node lokal
npm run prepare:bundle
npm run prepare:sidecar

# Cek kompilasi Rust Tauri
cd src-tauri && cargo check

# Jalankan Tauri lokal atau bangun installer
cd ..
npm run dev     # mode pengembangan
npm run build   # bangun installer untuk OS saat ini
```

Untuk rilis otomatis lintas platform (Windows, macOS, Linux) ke GitHub Releases, dorong tag `release-desktop-v0.1.0` (lihat [`.github/workflows/release-desktop.yml`](../.github/workflows/release-desktop.yml)).
