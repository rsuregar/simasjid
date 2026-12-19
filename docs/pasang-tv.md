# Panduan Pemasangan Layar TV (`/tv` & Aplikasi Android TV)

Layar masjid SiMasjid dirancang untuk berjalan **24 jam non-stop tanpa perlu login** di perangkat TV masjid. Tersedia dua cara pemasangan:

1. **Aplikasi Resmi SiMasjid Android TV (Disarankan untuk Android TV / STB Android)** — layar penuh otomatis saat listrik menyala, dukungan remote D-Pad, kendali dari HP (`/remote`), dan cache audio murottal lokal bebas CORS.
2. **Browser TV / Kiosk Browser** — cocok untuk Smart TV non-Android (Tizen, webOS), mini PC, Raspberry Pi, atau perangkat yang sudah memakai Fully Kiosk Browser.

---

## 1. Memasang Aplikasi Resmi SiMasjid Android TV (APK)

Cocok untuk Android TV, Google TV, dan STB Android (AOSP / Leanback, minimal Android 7.0 / API 24, RAM ≥ 2 GB).

### Langkah Pemasangan

1. Unduh file **`simasjid-tv-vX.Y.Z.apk`** terbaru dari halaman [GitHub Releases](https://github.com/rsuregar/simasjid/releases) (tersedia juga berkas `.sha256` untuk verifikasi integritas).
2. Pasang APK ke Android TV melalui flashdisk + File Manager, aplikasi _Send Files to TV_, atau `adb install simasjid-tv-vX.Y.Z.apk`.
   - Izinkan **Install unknown apps** untuk aplikasi pemasang jika diminta Android.
3. Buka aplikasi **SiMasjid TV** dari daftar aplikasi (mendukung launcher Android TV Leanback maupun launcher Android biasa).
4. Masukkan alamat server masjid Anda, misalnya:

   ```text
   https://masjid-anda.vercel.app
   ```

5. Layar akan menampilkan **kode pemasangan 6 karakter** (dan QR code).
6. Di HP pengurus, buka **`https://masjid-anda.vercel.app/remote`** (atau aplikasi **SiMasjid Remote**), masuk dengan akun **Admin** atau **Editor**, lalu masukkan kode 6 karakter (atau pindai QR) dan beri nama TV (mis. *"TV Ruang Utama"*).
7. Dalam beberapa detik, TV otomatis beralih ke layar jadwal salat penuh.

### Keunggulan & Kontrol di Aplikasi Android TV (`v0.3.1+`)

- **Autostart saat boot:** saat listrik padam lalu menyala kembali, aplikasi otomatis terbuka sendiri setelah Android selesai booting.
- **Layar selalu menyala (_Keep Screen On_):** layar tidak akan masuk mode tidur (_screensaver_).
- **Volume & Bisu Hardware:** pengurus dapat mengatur volume TV atau membisukan suara dari jarak jauh melalui `/remote` atau APK Remote.
- **LAN Direct (Kendali Instan Wi-Fi Lokal):** TV menyiarkan layanan mDNS/NSD (`_simasjid-tv._tcp.`, port TCP `48910`) dengan autentikasi **HMAC-SHA256** & _anti-replay_. Ketika HP pengurus berada di Wi-Fi masjid yang sama, perintah remote (murottal, volume, darurat, ganti tema, sinkron) terkirim langsung secara lokal dengan latensi minimal tanpa membebani kuota cloud.
- **Menu Pengurus Tersembunyi + PIN Opsional:** tekan tombol **`Menu`**, **`ContextMenu`**, **`F2`**, atau tekan **`OK` 5× dalam 3 detik** untuk membuka menu pengurus: cek status koneksi & LAN Direct, sinkron paksa, aktifkan/ubah **PIN keamanan 4–6 digit**, cek pembaruan APK mandiri (_self-update_ dari GitHub Releases), atau putuskan/pairing ulang perangkat.
- **Multi-Masjid pada Aplikasi TV:** pemilihan masjid dilakukan saat pairing dari aplikasi Remote (pilih **Masjid aktif** di Remote terlebih dahulu sebelum menautkan kode/QR TV). Aplikasi TV otomatis menyimpan `masjidSlug` dan membuka `/tv/<slug>`. Untuk pindah masjid di TV yang sama, buka **Menu Pengurus → Putuskan / Pairing Ulang**, lalu pasangkan ulang dari Remote setelah mengganti **Masjid aktif**.
- **Ketajaman di TV 720p:** kanvas `/tv` memakai CSS `zoom` (bukan `transform: scale`) sehingga font dan SVG dirasterisasi langsung di resolusi akhir perangkat (mis. TV `1280×720`) tanpa downscale tekstur.
- **Awal Ramadan:** mode Ramadan mengikuti data eQuran; bila hasil sidang isbat berbeda, atur **Selisih awal Ramadan** di *Admin → Jadwal* (TV ikut setelah snapshot berikutnya).
- **Hitung Mundur Mode Ramadan:** saat Mode Ramadan aktif, layar normal otomatis menampilkan lencana hitung mundur **Menuju Imsak** atau **Menuju Berbuka** secara menonjol.
- **Mode Offline & Audio Murottal Lokal:** snapshot jadwal tersimpan di SQLite lokal sehingga TV tetap menampilkan jadwal salat meskipun dinyalakan tanpa internet.
- **Remote HP (PWA `/remote` & APK `id.simasjid.remote`):** selain kendali TV (murottal, volume, preset pengumuman darurat + durasi, ganti tema), pengurus juga memiliki **Pemilih Masjid Aktif (_Masjid Switcher_)** dan **Tab Konten** untuk mengelola tema/foto latar, _running text_, petugas Jumat, agenda, poster/tayangan (dengan pratinjau thumbnail & edit cepat), dan siaran langsung dari HP.

### Memasang APK via Wi-Fi (`adb`)

Jika tidak memakai flashdisk atau _Send Files to TV_:

1. Di Android TV, aktifkan **Developer options** (**Settings → Device Preferences / System → About → tekan OK 7× pada Build**).
2. Di **Developer options**, aktifkan **USB debugging** (dan **Network / Wireless debugging** bila tersedia).
3. Catat **IP address** TV dari **Settings → Network & Internet → Wi-Fi**.
4. Dari laptop di Wi-Fi yang sama:

   ```bash
   adb connect <IP_TV>:5555
   ```

   - Bila muncul pesan `failed to authenticate` dan `adb devices` berstatus `unauthorized`, lihat layar TV lalu tekan **Allow / OK** pada popup *"Allow USB debugging?"* (centang *"Always allow"*).
   - Pada sebagian Android TV 11+ / Google TV yang menolak port `5555`, aktifkan **Wireless debugging → Pair device with pairing code**, jalankan `adb pair <IP_TV>:<PORT_PAIRING>`, lalu `adb connect <IP_TV>:<PORT_UTAMA>`.
5. Install APK terbaru:

   ```bash
   adb install -r simasjid-tv-vX.Y.Z.apk
   ```

6. *(Opsional keamanan)* Matikan kembali USB/ADB debugging di TV setelah selesai.

### Pemecahan Masalah: Layar Hitam Setelah Pairing (`ERR_BLOCKED_BY_RESPONSE`)

Aplikasi Android TV (`id.simasjid.tv`) memuat halaman `/tv/<slug>` di dalam `<iframe>` dari WebView lokal (`https://localhost`). Jika server/reverse proxy (mis. **CloudPanel**, aaPanel, atau Nginx hardening) mengirim header **`X-Frame-Options: SAMEORIGIN`** secara global, WebView memblokir tampilan `/tv` (`net::ERR_BLOCKED_BY_RESPONSE`).

Tambahkan pengecualian khusus jalur `/tv` di konfigurasi Nginx (pada **CloudPanel**, tambahkan lewat tab **Vhost** situs agar tidak tertimpa saat klik **Save**):

```nginx
location @reverse_proxy_tv {
  proxy_pass http://127.0.0.1:<PORT_APP>;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $remote_addr;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "Upgrade";
  add_header Cache-Control no-transform;
  add_header X-Content-Type-Options nosniff;
  add_header Referrer-Policy same-origin;
}

location ^~ /tv {
  try_files $uri @reverse_proxy_tv;
}
```

> Karena `location @reverse_proxy_tv` mendefinisikan `add_header` sendiri (tanpa `X-Frame-Options`), Nginx berhenti mewarisi `X-Frame-Options: SAMEORIGIN` hanya untuk `/tv` dan `/tv/<slug>`. Rute `/masuk`, `/admin`, dan `/remote` tetap terlindungi `SAMEORIGIN`.
> **Catatan:** Jangan hanya menaruh `add_header` di `location ^~ /tv` lalu melempar ke `@reverse_proxy` global, karena Nginx akan kembali mewarisi `add_header` level `server` di dalam `@reverse_proxy`.

---

## 2. Membuka Lewat Browser TV / Kiosk Browser (`/tv`)

Jika menggunakan Smart TV (Tizen/webOS), mini PC, atau tidak ingin memasang APK:

1. Pastikan perangkat terhubung ke internet pada pemasangan awal.
2. Buka browser lalu arahkan ke:

   ```text
   https://<domain-masjid>/tv
   ```

3. **Kompatibilitas browser TV lama:** bundel klien dibangun oleh Next.js dengan target kompatibilitas **Chrome ≥ 70** dan **iOS ≥ 13** (`browserslist`).
4. **Pratinjau aman dari panel admin:** untuk mengecek tampilan atau tema dari laptop tanpa mendaftarkan _service worker_ dan tanpa _auto-reload_ pukul 03.00, buka `https://<domain-masjid>/tv?pratinjau=1`.

### Rekomendasi Pengaturan Fully Kiosk Browser (Android / STB)

- **Start URL:** `https://<domain-masjid>/tv`
- **Fullscreen / Kiosk Mode:** aktifkan _Fullscreen Mode_ dan _Hide System Bars_.
- **Launch on Boot:** aktifkan agar TV otomatis kembali menampilkan jadwal setelah mati listrik.
- **Keep Screen On:** aktifkan sebagai pengaman tambahan selain **Wake Lock API** bawaan `/tv`.
- **Autoplay Audio:** aktifkan izin _Autoplay Videos / Audio without user gesture_ agar murottal, bunyi pengingat, dan pengumuman suara langsung terdengar tanpa perlu menekan tombol OK terlebih dahulu.

---

## 3. Cara Menguji Mode Offline

Layar `/tv` tetap menampilkan jadwal salat dan pergantian keadaan (`menjelang`, `iqamah`, `salat`, `jumat`) saat internet masjid terputus:

1. Buka `https://<domain-masjid>/tv` dalam kondisi **online** hingga jadwal salat tampil di layar, lalu tunggu sekitar 10 detik agar _service worker_ (`/sw-tv.js`) terpasang dan _snapshot_ jadwal tersimpan di penyimpanan lokal (`localStorage` / SQLite).
2. Putuskan koneksi internet (matikan Wi-Fi atau cabut kabel LAN), lalu muat ulang halaman atau restart perangkat.
3. Jadwal tetap tampil dari cache lokal yang memuat jadwal **hari ini + 35 hari ke depan (total 36 hari)**. Jika offline lebih dari 35 hari, SiMasjid otomatis menghitung jadwal perkiraan secara lokal dari koordinat masjid.
4. Jika TV terputus lebih dari **15 menit**, indikator kecil **`Offline · data per HH:mm`** muncul di pojok bawah tanpa mengganggu tampilan jadwal.

---

## 4. Pemeliharaan Otomatis

Saat berjalan normal (bukan `?pratinjau=1`), layar `/tv` menjaga kestabilan dirinya sendiri:

- **Sinkronisasi jam server:** memanggil `/api/waktu` setiap **30 menit** agar jam layar tetap akurat walaupun jam internal STB meleset.
- **Pembaruan data:** memeriksa `/api/tv` setiap **60 detik** memakai `ETag` (respons `304 Not Modified` saat tidak ada perubahan). Di server mandiri (VPS/Docker/Desktop) layar juga memeriksa sinyal ringan `/api/tv/versi` tiap **5 detik**, sehingga perubahan dari panel admin tampil dalam **±5 detik**. Untuk memastikan segera (dan memuat ulang penuh TV Android yang dipasangkan), tekan tombol **Perbarui layar TV sekarang** di panel admin (sidebar atau Beranda). Di Vercel sinyal ini nonaktif dan layar memakai polling 60 detik.
- **Pencegahan _burn-in_:** seluruh konten bergeser halus maksimal 4 px setiap 10 menit.
- **Muat ulang harian:** memuat ulang halaman secara otomatis pada pukul **`03.00`** waktu masjid untuk menyegarkan memori dan menerapkan pembaruan aplikasi.
