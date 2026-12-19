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

## Mode Box: menyiapkan Mini-PC

"Box Server Masjid" adalah mini-PC (mis. Intel N100) yang **satu-satunya layarnya adalah TV masjid** (satu kabel HDMI). Dengan **Mode Box**, aplikasi otomatis membuka Layar TV (`/tv`) layar penuh tanpa bingkai begitu server siap — di monitor ke-2 bila ada, atau di monitor utama bila hanya ada satu. Dasbor disembunyikan ke tray.

SOP penyiapan:

1. **BIOS/UEFI:** set *Restore on AC Power Loss* (atau *After Power Failure*) = **Power On**, agar box menyala sendiri setelah listrik padam lalu hidup kembali.
2. **Login otomatis OS:**
   - Windows: `Win+R` → `netplwiz` → hilangkan centang *Users must enter a user name and password* → masukkan akun yang dipakai.
   - Linux: aktifkan *autologin* di display manager (GDM: `AutomaticLoginEnable=true` di `/etc/gdm3/custom.conf`; LightDM: `autologin-user=` di `/etc/lightdm/lightdm.conf`; SDDM: `[Autologin]` di `/etc/sddm.conf`).
3. **Linux: pakai sesi Xorg.** Pada login screen pilih sesi *Ubuntu on Xorg* (atau *X11*). Di Wayland murni, pintasan global (Ctrl+Shift+D) dan penempatan jendela ke monitor tertentu tidak berfungsi.
4. **Matikan tidur & screensaver:** Windows → *Power & sleep* = Never (layar & tidur), matikan screensaver dan kunci layar; Linux → matikan *blank screen*, *automatic suspend*, dan kunci layar.
5. **Pasang SiMasjid Desktop** dan sambungkan box ke TV lewat HDMI.
6. **Aktifkan Mode Box** di dasbor (bagian *Mode Box*). Opsi *Jalankan aplikasi saat login* ikut aktif otomatis (boleh dicabut). Pastikan Layar TV tampil penuh.
7. **Uji cabut listrik:** cabut kabel daya, tunggu beberapa detik, colokkan lagi. Box harus menyala → login otomatis → Layar TV tampil sendiri tanpa disentuh.

**Kembali ke dasbor:** colok keyboard lalu tekan **Ctrl+Shift+D** (**Cmd+Shift+D** di macOS) untuk menutup Layar TV penuh dan menampilkan dasbor. Tanpa keyboard-shortcut pun bisa: **buka aplikasi sekali lagi** dari menu/launcher — instance yang sudah jalan akan menutup Layar TV dan menampilkan dasbor (tidak ada server ganda). Menu tray (*Buka Layar TV*) tetap bisa dipakai untuk membukanya lagi. Di Mode Box, tombol *Buka Layar TV* di dasbor juga membuka layar penuh tanpa bingkai.

Pemulihan otomatis: bila server belum siap, aplikasi terus mencoba (tiap 2 detik, melambat hingga 10 detik) sampai Layar TV terbuka; bila server melaporkan galat, dasbor ditampilkan agar galat terlihat. Bila Layar TV tertutup/crash, ia dibuka lagi otomatis — kecuali ditutup sengaja lewat pintasan, tray, atau tombol *Tutup Layar TV* (dibuka lagi setelah dasbor ditutup). Bila monitor belum terdeteksi (HDMI masih negosiasi), aplikasi menunggu beberapa detik. Pintasan Ctrl+Shift+D hanya aktif saat Mode Box menyala.

Menutup dasbor saat Mode Box menyala mengembalikan Layar TV setelah ~2 detik (cukup *minimize* dasbor bila ingin terus bekerja). Bila server mengalami galat, dasbor muncul kembali sampai galat diperbaiki.

**Batasan yang diketahui:** bila server latar (daemon) crash, saat ini aplikasi/box harus dimulai ulang; belum ada supervisor yang menyalakannya kembali otomatis.

> **Belum diuji:** *soak test* 72 jam pada perangkat keras sungguhan (mini-PC N100) masih harus dilakukan sebelum Box dijual.
