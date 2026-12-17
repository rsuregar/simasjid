# Panduan Operasional Pengurus SiMasjid

Panduan singkat dan praktis bagi takmir, editor konten, dan bendahara dalam mengoperasikan SiMasjid sehari-hari. Panduan yang sama juga tersedia langsung di panel admin pada menu **Bantuan** (`/admin/bantuan`).

---

## Peran & Hak Akses

SiMasjid membedakan 3 peran pengguna agar pengelolaan aman dan jejak kas tetap jelas:

| Peran | Menu yang Dapat Diakses |
|---|---|
| **Admin Takmir** (`owner` / `admin`) | Semua menu, termasuk Pengaturan Masjid, Manajemen Pengguna, Jadwal, Inventaris, ZISWAF, Donasi, Kajian, dan Remote TV. |
| **Editor Konten** (`editor`) | Beranda, Petugas (Jumat/Harian/Marbot/DKM), Agenda, Kajian & RSVP, Tayangan, Siaran, Pengumuman, Inventaris & Aset, Remote TV, dan Bantuan. |
| **Bendahara** (`bendahara`) | Beranda, Kas (termasuk Cetak Mading & Ekspor CSV), QRIS, ZISWAF & Kurban, Program Donasi, dan Bantuan. |

> Disarankan membuat akun terpisah untuk tiap pengurus agar riwayat pencatatan kas dan perubahan konten tercatat atas nama masing-masing.

---

## 1. Beranda (`/admin`)

Menampilkan ringkasan cepat kondisi masjid hari ini:
- **Pratinjau Layar TV** secara langsung (`?pratinjau=1`), tombol **Cetak Poster QR Portal** (membuat poster A4 siap cetak berisi QR Portal Jamaah, Arsip Kajian & RSVP, serta Laporan Kas), serta tautan cepat membuka layar penuh `/tv` dan `/remote`.
- **Kartu Status** jadwal salat berikutnya, petugas Jumat pekan ini, jumlah agenda aktif, status pengumuman darurat (beserta tombol hentikan cepat), pengingat perawatan & peminjaman inventaris, serta ringkasan kas bulan berjalan.

---

## 2. Jadwal Salat (`/admin/jadwal`)

- **Sumber jadwal:** disinkronkan otomatis setiap hari pukul `01.00 WIB` dari data resmi **Kemenag (equran.id)**. Bila layanan luar sedang gangguan, SiMasjid otomatis beralih ke perhitungan lokal (`adhan`) memakai koordinat masjid.
- **Koreksi menit (±15 menit):** dipakai bila masjid membutuhkan penyesuaian ihtiyat tertentu dari jadwal Kemenag kota/kabupaten. Nilai `+2` menambah 2 menit; `-1` mengurangi 1 menit.
- **Jeda Iqamah & Durasi Salat:** mengatur berapa menit hitung mundur iqamah per waktu salat (isi `0` untuk langsung masuk layar salat tanpa hitung mundur) dan berapa lama layar meredup saat salat / khutbah Jumat.
- **Koreksi Hijriah (-2 sampai +2 hari):** menyesuaikan tanggal Hijriah pada layar TV mengikuti hasil sidang isbat pemerintah / keputusan takmir.
- **Selisih awal Ramadan (-3 sampai +3 hari):** menggeser awal dan akhir Ramadan bila keputusan sidang isbat berbeda dari perkiraan (0 = ikut perkiraan). Berlaku untuk Mode Ramadan di TV dan status remote. Kartu **Perkiraan Ramadan** di halaman yang sama menampilkan awal menurut eQuran/Kemenag, awal yang dipakai TV, dan jadwal imsakiyah. Selisih baru berlaku setelah data Ramadan dari eQuran tersedia.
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
- **Cetak Laporan Kas Mading (`@media print`):** klik tombol **Cetak Mading** di halaman Kas untuk mencetak ringkasan kas bulanan 1 halaman A4 lengkap dengan kop masjid, 4 angka ringkasan, tabel saldo per pos, dan kolom tanda tangan Ketua DKM & Bendahara — tanpa menampilkan nama donatur (_zero-PII_).
- **Transparansi Publik:** aktifkan sakelar **"Tampilkan kas di halaman publik & TV"** di Pengaturan jika ingin menampilkan ringkasan kas Jumat pada layar TV dan laporan publik di `/kas` (atau `/m/[slug]/kas`).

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

### Kata sandi pengurus

- **Pengurus lupa sandi:** Admin/Owner membuka **Pengaturan → Pengurus**, menekan **Reset sandi** pada baris pengurus, lalu mengisi sandi baru dua kali (atau **Buat acak** lalu **Salin**). Sampaikan sandi baru langsung kepada yang bersangkutan; sesi lamanya otomatis dikeluarkan. Admin tidak dapat mereset sandi Owner, sandi sendiri, atau pengurus yang juga terdaftar di masjid lain (hanya Owner yang bisa).
- **Ubah sandi sendiri:** kartu **Ubah kata sandi saya** di halaman Pengaturan (isi sandi saat ini, sandi baru, ulangi sandi baru). Perangkat lain akan dikeluarkan.
- **Owner lupa sandi:** gunakan halaman `/pemulihan` dengan `PEMULIHAN_TOKEN` dari server.

---

## 11. Remote TV dari HP (`/remote`)

- Pengurus (`owner`, `admin`, atau `editor`) dapat membuka **`https://<domain-masjid>/remote`** di browser HP lalu memilih **Add to Home Screen** (atau memasang APK **SiMasjid Remote**).
- **Pemilih Masjid Aktif (_Masjid Switcher_):** bila akun pengurus mengelola lebih dari satu masjid, pilih masjid tujuan langsung di header Remote.
- **Pasangkan TV:** masukkan kode 6 karakter dari Aplikasi Android TV (atau pindai QR code). Di APK Android pada jaringan Wi-Fi masjid yang sama, perangkat TV juga terdeteksi otomatis melalui **LAN Direct**.
- **Kendali yang tersedia:** putar/jeda/ganti surat murottal, atur volume & bisu TV, pilih preset & durasi pengumuman darurat cepat, ganti tema TV seketika, sinkron paksa / muat ulang TV, dan cek status online/offline TV.
- **Tab Konten & Tema Lengkap:** kelola tema & foto latar masjid (dengan pratinjau thumbnail), _running text_, petugas Khutbah Jumat, agenda (tambah & edit cepat), poster/tayangan (unggah gambar, pratinjau thumbnail, edit cepat, sakelar sorot), serta siaran murottal/YouTube langsung dari HP.

---

## 12. Inventaris, Aset, & Wakaf Publik (`/admin/inventaris`)

- Catat katalog barang/aset masjid beserta foto, kategori, kondisi, dan status wakaf.
- Kelola **peminjaman inventaris warga** (dengan tenggat kembali) dan **jadwal perawatan berkala** (peringatan otomatis tampil di Beranda Admin saat jatuh tempo).
- **Wakaf Publik:** aktifkan sakelar **Tampilkan aset wakaf di portal publik** agar jamaah dapat melihat daftar aset wakaf masjid secara transparan di portal tanpa menampilkan data pribadi peminjam (_zero-PII_).

---

## 13. ZISWAF & Kurban (`/admin/ziswaf`)

- **Buku Zakat (_Void-Only_):** catat zakat fitrah (beras dalam presisi gram maupun uang) serta zakat mal/infak/fidyah. Transaksi hanya bisa dibatalkan beralasan untuk menjaga jejak audit.
- **Cetak Kuitansi Zakat (`ZKT-xxxx`):** setiap penerimaan zakat dapat dicetak langsung sebagai bukti resmi untuk muzakki.
- **Manajemen Kurban & Kupon Daging (`KBN-xx-xxx`):** kelola kelompok patungan sapi (maks. 7 peserta) atau kambing, distribusi daging mustahik, dan cetak lembar kupon pengambilan daging.
- **Privasi TV:** slide ZISWAF & Kurban di layar TV hanya menampilkan total agregat tanpa nama muzakki atau mustahik.

---

## 14. Petugas Harian, Piket Marbot, & Pengurus DKM (`/admin/petugas`)

- Selain jadwal petugas Jumat, kelola **Imam & Muadzin salat 5 waktu** (otomatis tampil di kartu harian), **jadwal piket marbot** (privat internal pengurus), serta **struktur pengurus DKM** yang tampil rapi di portal publik.

---

## 15. Program Donasi & Progres Pembangunan (`/admin/donasi`)

- Buat kampanye donasi khusus (mis. renovasi tempat wudhu, pengadaan karpet) yang terhubung ke salah satu Pos Kas atau nominal manual.
- Progres capaian target tampil sebagai bilah kemajuan di portal publik serta dapat disorot di layar penuh TV.

---

## 16. Arsip Kajian & RSVP Jamaah (`/admin/kajian`, `/kajian`)

- Catat seri kajian rutin/tematik lengkap dengan pemateri, tautan rekaman/materi, dan kuota kehadiran.
- Jamaah dapat mendaftar **RSVP** langsung melalui halaman publik `/kajian` (atau `/m/[slug]/kajian`) tanpa perlu membuat akun, sementara daftar peserta tetap bersifat privat di panel admin.

---

## 17. Direktori Mustahik & Donatur Tetap (`/admin/jamaah`)

- **Privat DKM (khusus Admin & Bendahara):** simpan daftar kepala keluarga penerima manfaat ZISWAF/Kurban menurut 8 golongan asnaf agar tidak perlu mengetik ulang setiap tahun, serta catat komitmen donatur rutin bulanan (tidak pernah ditampilkan di TV maupun portal publik).

---

## 18. Booking Ruangan & Fasilitas Masjid (`/admin/ruangan`)

- Daftarkan ruangan/fasilitas masjid (mis. Aula Serbaguna, Pendopo Akad Nikah, Ruang Rapat DKM) dan kelola jadwal peminjaman.
- Sistem otomatis menolak jadwal booking yang bentrok di ruangan yang sama dan memberi peringatan bila beririsan dengan jadwal agenda masjid.
