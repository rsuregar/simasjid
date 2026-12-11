# Panduan Pemasangan Layar TV (`/tv`)

Halaman `https://<domain>/tv` dirancang untuk berjalan terus-menerus di layar masjid tanpa perlu login.

## Membuka Layar TV

1. Pastikan Smart TV, Android TV, atau STB terhubung ke internet pada pemasangan awal.
2. Buka browser pada perangkat lalu arahkan ke:

   ```text
   https://<domain>/tv
   ```

3. **Kompatibilitas browser TV lama:** Bundel klien dibangun oleh **Next.js (App Router)** dengan target kompatibilitas browser **Chrome >= 70** dan **iOS >= 13** (melalui `browserslist`) agar tetap berjalan baik di WebView dan browser Smart TV yang lebih lama.
4. **Pratinjau dari panel admin:** Untuk mengecek tampilan atau mencoba tema tanpa mendaftarkan _service worker_ dan tanpa auto-reload harian, buka `https://<domain>/tv?pratinjau=1` (juga tersedia langsung dari panel admin).

## Rekomendasi Kiosk Browser Android (Fully Kiosk Browser)

Untuk perangkat Android TV atau STB Android, disarankan memakai aplikasi kiosk browser seperti **Fully Kiosk Browser** dengan pengaturan berikut:

- **Start URL:** atur ke `https://<domain>/tv`.
- **Mode layar penuh (_fullscreen / kiosk_):** aktifkan _Fullscreen Mode_ dan sembunyikan bilah status/navigasi sistem (_Hide System Bars_).
- **Autostart saat boot:** aktifkan _Launch on Boot_ agar tampilan masjid otomatis terbuka kembali setelah perangkat restart atau listrik padam.
- **Layar selalu menyala (_keep screen on_):** aktifkan _Keep Screen On_ di pengaturan kiosk sebagai pengaman tambahan di samping **Wake Lock API** bawaan halaman `/tv`.

## Cara Menguji Mode Offline

Layar `/tv` tetap dapat menampilkan jadwal salat meskipun koneksi internet masjid terputus sementara:

1. Buka `https://<domain>/tv` dalam kondisi **online** hingga jadwal salat tampil di layar, lalu tunggu beberapa detik agar _service worker_ (`/sw-tv.js`) selesai terpasang dan _snapshot_ jadwal tersimpan di `localStorage`.
2. Putuskan koneksi internet (matikan Wi-Fi atau cabut kabel LAN), lalu muat ulang halaman atau restart browser.
3. Halaman `/tv` tetap tampil menggunakan cache _service worker_ dan _snapshot_ di `localStorage` (mencakup jadwal hari ini + 35 hari ke depan, sehingga bertahan hingga **36 hari** sejak sinkronisasi terakhir).
4. Bila halaman tetap terbuka lebih dari **15 menit** tanpa respons dari server, indikator **`Offline · data per HH:mm`** akan tampil di layar.

## Pemeliharaan Otomatis

Saat berjalan normal (bukan `?pratinjau=1`), `/tv` melakukan pemeliharaan otomatis di latar belakang:

- **Sinkronisasi jam server:** memanggil `/api/waktu` setiap **30 menit** untuk menjaga akurasi jam layar.
- **Polling pembaruan jadwal & pengaturan:** memanggil `/api/tv` setiap **60 detik** (menggunakan `ETag` agar hemat kuota saat data tidak berubah).
- **Muat ulang harian:** memuat ulang halaman secara otomatis pada pukul **`03.00`** waktu masjid untuk menyegarkan memori browser dan mengambil pembaruan aplikasi bila ada.
