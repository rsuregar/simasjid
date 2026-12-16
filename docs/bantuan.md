# Panduan Operasional Pengurus SiMasjid

Panduan singkat dan praktis bagi takmir, editor konten, dan bendahara dalam mengoperasikan SiMasjid sehari-hari. Panduan yang sama juga tersedia langsung di panel admin pada menu **Bantuan** (`/admin/bantuan`).

---

## Peran & Hak Akses

SiMasjid membedakan 3 peran pengguna agar pengelolaan aman dan jejak kas tetap jelas:

| Peran | Menu yang Dapat Diakses |
|---|---|
| **Admin Takmir** (`admin`) | Semua menu, termasuk Pengaturan Masjid, Manajemen Pengguna, Jadwal, dan Remote TV. |
| **Editor Konten** (`editor`) | Beranda, Petugas Jumat, Agenda, Tayangan, Siaran, Pengumuman, Remote TV, dan Bantuan. |
| **Bendahara** (`bendahara`) | Beranda, Kas, QRIS, dan Bantuan. |

> Disarankan membuat akun terpisah untuk tiap pengurus agar riwayat pencatatan kas dan perubahan konten tercatat atas nama masing-masing.

---

## 1. Beranda (`/admin`)

Menampilkan ringkasan cepat kondisi masjid hari ini:
- **Pratinjau Layar TV** secara langsung (`?pratinjau=1`) serta tautan cepat membuka layar penuh `/tv` dan `/remote`.
- **Kartu Status** jadwal salat berikutnya, petugas Jumat pekan ini, jumlah agenda aktif, status pengumuman darurat (beserta tombol hentikan cepat), dan ringkasan kas bulan berjalan.

---

## 2. Jadwal Salat (`/admin/jadwal`)

- **Sumber jadwal:** disinkronkan otomatis setiap hari pukul `01.00 WIB` dari data resmi **Kemenag (equran.id)**. Bila layanan luar sedang gangguan, SiMasjid otomatis beralih ke perhitungan lokal (`adhan`) memakai koordinat masjid.
- **Koreksi menit (±15 menit):** dipakai bila masjid membutuhkan penyesuaian ihtiyat tertentu dari jadwal Kemenag kota/kabupaten. Nilai `+2` menambah 2 menit; `-1` mengurangi 1 menit.
- **Jeda Iqamah & Durasi Salat:** mengatur berapa menit hitung mundur iqamah per waktu salat (isi `0` untuk langsung masuk layar salat tanpa hitung mundur) dan berapa lama layar meredup saat salat / khutbah Jumat.
- **Koreksi Hijriah (-2 sampai +2 hari):** menyesuaikan tanggal Hijriah pada layar TV mengikuti hasil sidang isbat pemerintah / keputusan takmir.
- **Sinkronkan sekarang:** tombol untuk mengambil ulang jadwal bulan ini & bulan depan secara manual setelah mengubah lokasi atau koreksi.

---

## 3. Petugas Jumat (`/admin/petugas`)

- Mengatur jadwal **Khatib**, **Imam**, **Muadzin**, **Bilal**, dan **Tema Khutbah** untuk tiap hari Jumat.
- Jadwal Jumat terdekat otomatis tampil sebagai slide **Info Jumat** di panel kanan layar TV mulai Sabtu hingga Jumat, serta nama khatib muncul di layar redup saat khutbah Jumat berlangsung.

---

## 4. Agenda Masjid (`/admin/agenda`)

- Mencatat jadwal kajian rutin, rapat takmir, pengajian, atau kegiatan khusus masjid (judul, tanggal, jam mulai/selesai, lokasi, pemateri).
- Agenda dalam **7 hari ke depan** otomatis tampil di slide Agenda pada layar TV dan halaman depan publik (`/`).

---

## 5. Tayangan & Running Text (`/admin/tayangan`)

Kelola konten yang bergilir di panel kanan layar TV serta pita teks berjalan di bagian bawah:

- **Teks:** pengumuman singkat atau nasihat masjid.
- **Poster:** unggah gambar (JPEG/PNG/WebP ≤ 1 MB) lengkap dengan judul dan keterangan pendamping agar tetap terbaca dari jauh.
  - Centang **Sorot (Layar Penuh)** jika ingin poster tampil layar penuh selama **15 detik setiap 3 putaran slide** (jadwal salat tetap terlihat dan tidak mengganggu 10 menit menjelang adzan).
- **Ayat Al-Qur'an & Doa Harian:** pilih langsung dari katalog `equran.id` — teks Arab, terjemahan, dan sumber tampil rapi tanpa perlu menyalin manual.
- **Running Text (Teks Berjalan):** atur pesan yang bergulir di pita bawah TV beserta kecepatan geraknya. Pisahkan beberapa pesan dengan baris baru atau tanda `|` agar ikon pemisah tampil rapi.

---

## 6. Siaran YouTube & Murottal (`/admin/siaran`)

- **Siaran Kajian YouTube:** masukkan tautan video atau _live stream_ YouTube (satu video atau _playlist_ banyak video) beserta jam mulai, jam selesai, dan pengulangan (sekali, harian, mingguan).
  - **10 menit sebelum adzan**, pemutar YouTube otomatis berhenti dan dilepas dari layar sehingga tidak pernah menabrak waktu adzan/salat. Untuk video rekaman, pemutaran dilanjutkan dari posisi terakhir setelah salat selesai bila jendela siaran masih aktif.
- **Siaran Murottal:** pilih qari dan satu surat atau _playlist_ beberapa surat dari `equran.id`.
  - Murottal berjalan di latar belakang pada tata letak normal, tetap jalan saat poster sorotan/kabar duka tampil, dan otomatis berhenti menjelang adzan lalu berlanjut setelah salat.
  - Dapat dikendalikan lewat **Remote TV (D-Pad/OK/Play-Pause)** maupun **Remote HP (`/remote`)**.

---

## 7. Pengumuman Darurat & Kabar Duka (`/admin/pengumuman`)

- **Pengumuman Darurat:** langsung mengambil alih layar penuh TV (mis. kendaraan menghalangi pintu keluar, anak terpisah dari orang tua, informasi mendesak) hingga dihentikan atau masa berlakunya habis. Dapat juga dikirim cepat dari `/remote`.
- **Kabar Duka:** tampil sebagai kartu tenang berlatar gelap selama **20 detik setiap 2 menit** (atau pita bawah saat siaran YouTube sedang berlangsung).

---

## 8. Kas Masjid & Ekspor CSV (`/admin/kas`)

- **Prinsip Transparansi & Imutabilitas:** setiap transaksi masuk, keluar, atau pindah pos yang sudah dicatat **tidak dapat diubah atau dihapus**. Jika ada salah catat, gunakan tombol **Batalkan** dengan menuliskan alasan pembatalan — catatan asli tetap tersimpan sebagai jejak audit.
- **Pos & Kategori:** kelola beberapa pos kas (mis. Kas Operasional, Kas Pembangunan, Kas Yatim) dan saldo awal (khusus Admin).
- **Ekspor CSV (`/admin/kas/ekspor`):** unduh buku kas per bulan atau per pos dalam format CSV yang siap dibuka di Excel / Google Sheets.
- **Transparansi Publik:** aktifkan sakelar **"Tampilkan kas di halaman publik & TV"** di Pengaturan jika ingin menampilkan ringkasan kas Jumat pada layar TV dan laporan publik di `/kas`.

---

## 9. QRIS Infaq (`/admin/qris`)

- Unggah gambar kode QRIS resmi masjid beserta nama rekening/label (mis. *"Infaq Operasional Masjid"*).
- QRIS aktif otomatis tampil sebagai slide di layar TV dan di halaman depan publik (`/`).

---

## 10. Pengaturan Masjid & Pengguna (`/admin/pengaturan`)

- **Profil & Lokasi Masjid:** nama masjid, alamat, provinsi/kabupaten-kota (Kemenag), koordinat, dan zona waktu.
- **Tema Layar TV:** pilih dari 5 tema bawaan (*Zaitun*, *Kobalt*, *Pualam*, *Bata*, *Arang*) atau unggah **Foto Masjid Sendiri** (otomatis dilengkapi lapisan gelap agar teks jadwal tetap kontras).
- **Suara & Pengingat:** aktifkan bunyi pengingat adzan/iqamah (`Mati`, `Bip`, atau `Nada`) serta pengumuman suara menjelang salat dan iqamah.
- **Pengguna:** tambah akun pengurus baru (`admin`, `editor`, `bendahara`), ubah peran, atau nonaktifkan akun pengurus yang sudah tidak aktif.

---

## 11. Remote TV dari HP (`/remote`)

- Pengurus (`admin` atau `editor`) dapat membuka **`https://<domain-masjid>/remote`** di browser HP lalu memilih **Add to Home Screen** (atau memasang APK **SiMasjid Remote**).
- **Pasangkan TV:** masukkan kode 6 karakter dari Aplikasi Android TV (atau pindai QR code).
- **Kendali yang tersedia:** putar/jeda/ganti surat murottal, atur volume & bisu TV, kirim/hentikan pengumuman darurat cepat, sinkron paksa / muat ulang TV, dan cek status online/offline TV.
