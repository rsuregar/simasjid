# SiMasjid — PRD dan desain

Tanggal: 11 Desember 2026 · Status: siap disetujui

Aplikasi manajemen masjid open source dengan layar informasi untuk TV. Satu masjid men-deploy satu
salinan sendiri di Vercel Hobby dengan database Neon gratis, tanpa biaya bulanan.

Penanda di dokumen ini:
- **[Pemilik]**: diputuskan pemilik proyek di percakapan.
- **[Usulan]**: pilihan penulis (fitur diserahkan ke penulis), boleh dikoreksi.
- **[Builder]**: diserahkan ke pembangun.

---

## 1. Kenapa aplikasi ini ada

Banyak masjid memakai layar jadwal salat komersial (kotak running text atau aplikasi berbayar) dan
mencatat kas di buku atau Excel. Hasilnya, jadwal sering tidak sinkron dengan Kemenag, pengumuman
basi tetap tayang, dan laporan kas hanya dibacakan sekali seminggu.

SiMasjid memberi setiap masjid tiga hal gratis dan open source:
1. Layar TV yang selalu benar: jadwal salat Kemenag, hitung mundur adzan dan iqamah, petugas Jumat,
   agenda, pengumuman, dan ringkasan kas.
2. Panel pengurus yang bisa dipakai dari HP oleh orang non-teknis.
3. Halaman publik untuk transparansi jadwal, agenda, dan kas.

**[Pemilik]** Satu deploy untuk satu masjid. Open source. Stack: Next.js (App Router) + Neon + Vercel Hobby.

## 2. Tujuan, non-tujuan, anti-tujuan

**Tujuan**
- G1. TV menampilkan jadwal dan informasi 24/7 tanpa biaya bulanan, termasuk saat internet putus.
- G2. Orang dengan sedikit pengalaman teknis bisa men-deploy sendiri dalam ±15 menit dengan
  mengikuti README, tanpa menulis kode.
- G3. Pengurus bisa memperbarui isi TV dari HP, dan perubahan muncul di TV dalam ≤ 2 menit.
- G4. Kas masjid tercatat rapi dan bisa dilihat jamaah.

**Non-tujuan v1** [Usulan]
Banyak masjid dalam satu instans, zakat fitrah, qurban, inventaris, data jamaah atau anggota,
donasi online atau payment gateway, notifikasi WhatsApp/email, pemutaran audio adzan, aplikasi
mobile native, dan bahasa selain Indonesia. Zakat dan qurban jadi kandidat v2.

**Anti-tujuan** (gagal walaupun "jalan")
- A1. TV menampilkan jadwal salah, kosong, atau macet. Ini kegagalan paling serius.
- A2. Masjid tiba-tiba ditagih biaya, atau layanan mati di tengah bulan karena kuota gratis habis.
- A3. Transaksi kas bisa diubah atau dihapus tanpa jejak.
- A4. Operasional harian butuh developer.

## 3. Pengguna dan konteks

Belum ada data pengguna nyata. Semua di bawah adalah **asumsi**, masing-masing dengan cara uji
termurahnya.

| Peran | Tugas | Perangkat (asumsi) |
|---|---|---|
| **Admin** (ketua/sekretaris takmir) | Setup awal, pengaturan masjid, kelola akun pengurus; semua modul | HP, kadang laptop |
| **Bendahara** | Catat pemasukan/pengeluaran, laporan bulanan | HP saat kotak infaq dihitung, laptop untuk laporan |
| **Editor** (marbot/remaja masjid) | Pengumuman, agenda, petugas Jumat | HP |
| **Jamaah** (tanpa login) | Melihat TV dan halaman publik | TV di dinding (jarak 3–15 m), HP |

| Asumsi | Uji termurah |
|---|---|
| Pengurus lebih sering memakai HP daripada laptop | Tanya 3 pengurus masjid Al Akhyar perangkat apa yang dipakai untuk WhatsApp grup takmir |
| TV dinyalakan pakai Android TV/STB dengan browser | Foto perangkat di 2–3 masjid sasaran |
| Infaq Jumat dihitung dan diumumkan tiap Jumat | Tanya bendahara kapan dan bagaimana kas diumumkan |
| Internet masjid sering putus | Tanya marbot; uji TV dengan Wi-Fi dicabut selama 1 hari |

Akibat untuk desain:
- Panel pengurus dibuat **mobile-first**. Lebar 375 px dipakai untuk semua tugas harian, 1280 px
  untuk tabel laporan kas.
- TV dioperasikan **tanpa keyboard/mouse** setelah setup.

## 4. Batasan

| Batasan | Akibat |
|---|---|
| Vercel Hobby hanya untuk penggunaan non-komersial | Cocok untuk masjid; tidak boleh ada fitur berbayar |
| Cron Vercel Hobby maksimal 1×/hari | Sinkronisasi jadwal Kemenag dijalankan harian, bukan per jam |
| Neon Free: 100 CU-jam/bulan/proyek, tidur setelah 5 menit idle, kuota habis = database berhenti | **TV tidak boleh mengakses database langsung** (lihat §6.3) |
| Vercel Blob Hobby: gratis dalam kuota (operasi tulis ±2.000/bulan, storage ±1 GB, cek halaman resmi); lewat kuota = diblokir 30 hari | Poster dikompres di browser sebelum upload (sisi panjang ≤ 1920 px, WebP), maksimal 1 MB per poster |
| equran.id: tanpa API key, tanpa SLA | Hasilnya disalin ke database; TV tidak pernah memanggil equran.id |
| STB/Smart TV murah: RAM 1–2 GB, browser lama | JS halaman `/tv` dibuat ringan, tanpa animasi berat |

## 5. Pendekatan yang dipertimbangkan

**5.1 Model deploy.** **[Pemilik]** memilih (a).
- (a) Satu deploy per masjid: data terpisah dan cocok dengan Vercel Hobby, tapi tiap masjid perlu
  setup.
- (b) Satu instans banyak masjid: masjid tinggal mendaftar, tapi butuh isolasi tenant, super-admin,
  dan kuota gratis cepat habis.

**5.2 Database.** **[Pemilik]** memilih Neon karena tidak ada pause 7 hari.

| | Neon | Supabase | Turso | Prisma Postgres |
|---|---|---|---|---|
| Idle | Tidur 5 menit, bangun otomatis | Pause setelah 7 hari, harus resume manual | Tidak tidur | Tidak di-pause |
| Kuota kritis | 100 CU-jam | 5 GB egress | 500 juta baris dibaca | 200 ribu operasi |
| Catatan | Integrasi Vercel | Ada auth/storage/realtime | SQLite, bukan Postgres | "Untuk evaluasi", tanpa backup |

**[Usulan]** Kode tidak dikunci ke Neon:
- Drizzle ORM dengan driver Postgres standar `postgres` (postgres.js) lewat TCP, bukan driver HTTP
  khusus Neon.
- Supabase (sebagai Postgres biasa), VPS, atau Postgres lokal bisa dipakai dengan mengganti
  `DATABASE_URL`.

**5.3 Cara TV mengambil data.** **[Usulan]**, pemilik tidak keberatan. Dipilih (a).
- (a) **Cache CDN Vercel dengan tag, di-invalidate saat data berubah**: database hanya disentuh saat
  ada perubahan, dan perubahan tampil dalam ±1–2 menit.
- (b) TV mengambil data dari database tiap 15–30 menit: lebih sederhana, tapi perubahan lambat
  tampil dan kuota terpakai 30–60 CU-jam/bulan.
- (c) Snapshot JSON di Vercel Blob: lebih banyak bagian yang bergerak dan kuota operasi Blob kecil.

**5.4 Sumber jadwal salat.** **[Usulan]**, setelah pemilik menunjuk equran.id.
- (a) **Jadwal resmi Bimas Islam Kemenag dari equran.id** (`/api/v2/shalat`, per provinsi dan
  kab/kota) disalin ke database, dengan **perhitungan lokal sebagai cadangan**. Dipilih.
- (b) Hanya hitung lokal dari koordinat (library `adhan`, parameter Kemenag): selalu jalan, tapi
  bisa beda 1–2 menit dari jadwal Kemenag yang dipegang jamaah. Itu mengikis kepercayaan (A1).
- (c) Hanya equran.id: kalau API mati berhari-hari di awal bulan, jadwal kosong.

**5.5 Gaya layar TV.** **[Pemilik]**, setelah mencoba dua arah.
- (a) **Tata letak gaya equran.id/tv** (jam besar kiri, panel kanan bergilir, baris jadwal + iqamah,
  ticker) dengan **tema, warna, dan contoh isi milik SiMasjid sendiri**. Dipilih. Pemilik sedang
  menghubungi tim equran.id untuk izin; selama itu bagian yang paling khas (nama dan warna tema,
  tema foto Nabawi/Haram) sudah diganti. Pemilik memutuskan pembangunan **tidak menunggu** izin; bila
  tim equran.id keberatan, layar beralih ke arah (b).
- (b) Arah sendiri "Dinding Ubin Kufi" (grid ubin, bintang delapan). Disimpan di kanvas sebagai
  arsip, tidak dibangun.

**5.6 Video kajian dan murottal.** **[Usulan]**, pemilik setuju.
- (a) **Kajian dari YouTube (pemutar resmi), murottal dari audio equran.id.** Dipilih. Murottal
  tanpa iklan dan bisa disimpan di TV untuk diputar offline; kajian bisa rekaman atau siaran
  langsung. Harga: dua jenis pemutar.
- (b) Semua lewat YouTube: satu pemutar, tapi murottal dari channel bermonetisasi bisa disela iklan
  dan tidak ada yang jalan offline.
- (c) Unggah video sendiri ke Vercel Blob: tanpa iklan, tapi kuota Blob gratis terlalu kecil untuk
  video.

## 6. Arsitektur

### 6.1 Stack

| Lapisan | Pilihan | Sumber keputusan |
|---|---|---|
| Framework | Next.js 16 App Router (React, SSR, server actions), deploy Vercel (sebelumnya TanStack Start; dipindah di commit 9928e06) | [Pemilik] |
| Hosting | Vercel Hobby | [Pemilik] |
| Database | Neon Postgres (default), driver `postgres`, Drizzle ORM + drizzle-kit migrations | [Pemilik] + [Usulan] |
| Auth | Better Auth (email + kata sandi), tabel di database yang sama, plugin `nextCookies` | [Usulan] |
| File | Vercel Blob (poster, logo) | [Usulan] |
| UI | Tailwind CSS + shadcn/ui (Radix, aksesibel) | [Usulan] |
| Jadwal cadangan | `adhan` (perhitungan lokal) | [Usulan] |
| Data Al-Quran | SDK npm `equran` (`getAllSurat`, `getAyatRange`), dipanggil hanya di server | [Pemilik] |
| Jadwal salat, imsakiyah, doa | equran.id API v2 lewat `fetch` (tidak dicakup SDK), dibungkus satu modul `equran-jadwal` | [Pemilik] + [Usulan] |
| Lisensi | MIT | [Usulan] — lihat §15 |

### 6.2 Rute

| Rute | Siapa | Isi |
|---|---|---|
| `/` | Publik | Jadwal hari ini, petugas Jumat, agenda, ringkasan kas |
| `/kas` | Publik | Laporan kas bulanan |
| `/tv` | Publik (tanpa login) | Layar TV |
| `/setup` | Hanya selama belum ada pengguna | Wizard setup awal |
| `/masuk` | Pengurus | Login |
| `/pemulihan` | Hanya bila env `PEMULIHAN_TOKEN` diisi | Reset kata sandi admin saat semua admin terkunci (§11) |
| `/admin` | Semua peran | Beranda: apa yang sedang tayang di TV, peringatan |
| `/admin/jadwal` | Admin | Sumber jadwal, koreksi menit, iqamah, durasi salat/Jumat |
| `/admin/petugas` | Admin, Editor | Petugas Jumat |
| `/admin/agenda` | Admin, Editor | Agenda/kajian |
| `/admin/tayangan` | Admin, Editor | Teks, poster, ayat, doa, running text |
| `/admin/qris` | Admin, Bendahara | Gambar QRIS infaq dan sakelar tampil di TV (§8.5) |
| `/admin/siaran` | Admin, Editor | Jadwal kajian YouTube dan murottal (§8.10) |
| `/admin/pengumuman` | Admin, Editor | Pengumuman darurat dan kabar duka layar penuh (§8.11) |
| `/admin/kas` | Admin, Bendahara | Transaksi, kategori, laporan, ekspor CSV |
| `/admin/pengaturan` | Admin | Profil masjid, lokasi, pengguna |
| `GET /api/tv` | Publik, di-cache CDN | Snapshot JSON untuk TV |
| `GET /api/waktu` | Publik, tanpa cache | `{ now }` waktu server (untuk koreksi jam TV) |
| `GET /api/cron/harian` | Vercel Cron (`CRON_SECRET`) | Sinkronisasi jadwal Kemenag |

### 6.3 Alur data TV (inti desain)

```
Pengurus menyimpan ──► server function ──► tulis DB ──► invalidateByTag('tv')
                                                         │
TV (tiap 60 dtk) ──► GET /api/tv ──► CDN Vercel ──(cache MISS saja)──► function ──► DB
                         │
                         └─► simpan snapshot terakhir di localStorage
TV ──► hitung status (normal/adzan/iqamah/salat) dari snapshot + jam lokal yang dikoreksi
```

- Respons `/api/tv`:
  - `Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400`
  - `Vercel-Cache-Tag: tv`
  - `ETag` agar TV melewati render ulang bila isinya sama.
- Setiap mutasi yang mengubah isi TV memanggil `invalidateByTag('tv')` dari `@vercel/functions`.
  Menurut dokumentasi, permintaan pertama setelah invalidasi masih mendapat isi lama sambil CDN
  memperbarui. Karena itu TV melihat perubahan pada polling berikutnya (≤ 2 menit, G3).
- Batas 1 jam pada `s-maxage` adalah pengaman kalau invalidasi gagal.
- Database hanya bangun saat: pengurus memakai admin, cache CDN kosong (maksimal 1×/jam per region
  bila tanpa perubahan), dan cron harian. Perkiraan pemakaian ≤ 25 CU-jam/bulan. Ini **harus
  diukur** di minggu pertama uji coba (§14).
- **Isi snapshot** dibuat cukup untuk ≥ 30 hari tanpa jaringan:
  - jadwal salat hari ini s.d. +35 hari;
  - pengaturan iqamah/durasi;
  - petugas Jumat 5 minggu ke depan;
  - agenda 30 hari ke depan;
  - semua tayangan aktif beserta tanggal mulai/selesai (TV menyaring sendiri berdasarkan tanggal);
  - ringkasan kas;
  - siaran aktif (definisi hari/jam; TV menghitung jendelanya sendiri) beserta URL audio murottal;
  - pengumuman darurat/duka yang `selesai`-nya belum lewat;
  - profil masjid (termasuk `bunyi_pengingat` dan `suara_pengumuman`);
  - `generatedAt`.
- Field baru hanya ditambahkan, tidak diubah maknanya; TV memperlakukan field yang tidak ada sebagai
  kosong, jadi `versi` snapshot tetap 1 selama penambahan itu.
- **Jam TV.** Jam STB sering salah.
  - TV memanggil `/api/waktu` (tanpa cache, tanpa DB) saat mulai dan tiap 30 menit, lalu menyimpan
    selisihnya.
  - Semua hitungan memakai `Date.now() + selisih`. Jika `/api/waktu` gagal, selisih terakhir tetap
    dipakai.
- **Offline penuh.**
  - Service worker menyimpan app shell `/tv` dan gambar poster yang sudah pernah tampil, jadi TV
    yang reboot tanpa internet tetap bisa membuka `/tv`.
  - Snapshot terakhir dibaca dari localStorage.

### 6.4 Sinkronisasi jadwal salat

- Saat setup atau saat lokasi diubah, server langsung mengambil bulan ini dan bulan depan dari
  `GET https://equran.id/api/v2/shalat?provinsi=..&kabkota=..&bulan=..&tahun=..`. Hasilnya disimpan
  ke tabel `jadwal_salat` dengan `sumber = 'kemenag'`.
- Cron harian (`0 18 * * *` UTC = 01.00 WIB) memastikan bulan ini dan bulan depan sudah ada. Kalau
  gagal, dicoba lagi keesokan harinya. Cron ini sekaligus "menyentuh" sistem setiap hari.
- Kalau untuk suatu tanggal tidak ada baris `kemenag`, server mengisi dengan perhitungan lokal
  `adhan`:
  - parameter Kemenag (Subuh 20°, Isya 18°, ihtiyat +2 menit, kecuali terbit −2 menit);
  - memakai koordinat masjid;
  - disimpan dengan `sumber = 'hitung'`.
- Koordinat wajib diisi di setup (lewat tombol "Pakai lokasi saya" atau ketik manual), karena
  dipakai untuk cadangan ini.
- Admin melihat peringatan (`status.warning`) di `/admin` bila ada tanggal dalam 7 hari ke depan
  yang bersumber `hitung`: "Jadwal 3 hari ke depan memakai perhitungan lokal karena jadwal Kemenag
  belum berhasil diambil. Coba ambil ulang".
- **Koreksi menit** per waktu salat (−10…+10) diterapkan saat membuat snapshot, bukan saat
  menyimpan. Jadi data mentah Kemenag tetap utuh.
- Waktu yang ditampilkan: Imsak (hanya saat Ramadan), Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya.
  Terbit tidak punya adzan/iqamah.
- **Tanggal Hijriah** dihitung dengan `Intl.DateTimeFormat('id-u-ca-islamic-umalqura')`, plus
  pengaturan **koreksi hari Hijriah** (−2…+2) karena penetapan Indonesia bisa berbeda dari Umm
  al-Qura.
- **Ramadan**: periode diambil dari `GET /api/v2/imsakiyah?provinsi=..&kabkota=..` (`mulai`,
  `selesai`, `perkiraan`, `hijriah`). Cron harian memanggilnya, lalu menyimpan/memperbarui baris di
  tabel `ramadan`. Dengan begitu, perubahan setelah sidang isbat ikut masuk otomatis.
  - Bila endpoint belum aktif (musiman) atau gagal, periode diperkirakan dari bulan Hijriah ke-9
    setelah koreksi.
  - Selama Ramadan, imsak tampil di baris jadwal (jamnya dari `/api/v2/shalat`, yang sudah memuat
    `imsak`).
  - Bila `perkiraan = true`, admin melihat catatan "Awal Ramadan masih perkiraan sampai sidang
    isbat".

### 6.5 Zona waktu

- Indonesia punya WIB/WITA/WIT. Zona IANA diturunkan dari provinsi saat setup (pemetaan statis 38
  provinsi) dan bisa diubah admin.
- Semua tanggal "hari ini" dihitung di zona masjid, bukan zona server (UTC) atau zona browser.

## 7. Model data

Tabel Better Auth (`user`, `session`, `account`, `verification`) dibuat sesuai dokumentasinya.
`user` ditambah kolom `peran` (array: `admin`, `bendahara`, `editor`; satu orang boleh memegang beberapa peran, misalnya bendahara sekaligus editor) dan `nonaktif_pada`. [Usulan, dari review]

| Tabel | Kolom penting | Catatan |
|---|---|---|
| `masjid` | nama, alamat, logo_url, provinsi, kabkota, lat, lng, zona_waktu, koreksi_hijriah, koreksi_menit (jsonb per waktu), iqamah_menit (jsonb per waktu), durasi_salat_menit, durasi_jumat_menit, running_text, tampilkan_kas_publik, tema, foto_latar_url, bunyi_pengingat ('mati' \| 'bip' \| 'nada', default 'mati'), suara_pengumuman (bool, default false), qris_url, qris_penerima, qris_ajakan, qris_tampil (bool) | Tepat **satu baris** |
| `jadwal_salat` | tanggal (PK), imsak, subuh, terbit, dzuhur, ashar, maghrib, isya, sumber (`kemenag`\|`hitung`), diambil_pada | Mentah, tanpa koreksi |
| `ramadan` | tahun_hijriah (PK), mulai, selesai, perkiraan, diambil_pada | Dari endpoint imsakiyah |
| `petugas_jumat` | tanggal (unik, harus Jumat), khatib, imam, muadzin, tema | |
| `agenda` | judul, mulai (timestamptz), selesai, pemateri, tempat, catatan, tayang_di_tv, berulang (`tidak`\|`mingguan`), berulang_sampai (opsional), dihapus_pada | Kajian rutin pekanan cukup diisi sekali; kemunculan dihitung saat membuat snapshot |
| `tayangan` | jenis (`teks`\|`poster`\|`ayat`\|`doa`), judul, isi, gambar_url, lebar, tinggi, sorot, teks_arab, terjemahan, rujukan, mulai_tanggal, selesai_tanggal (opsional), urutan, aktif, dihapus_pada | Ayat/doa **disalin** dari equran.id saat disimpan |
| `siaran` | jenis (`youtube`\|`murottal`), judul, youtube_url, youtube_id, youtube_live (bool), qari (`01`–`06`), surat (int[] berurutan), hari (int[] 0–6, kosong = sekali), tanggal (untuk sekali), jam_mulai, jam_selesai (waktu masjid), aktif, dihapus_pada | Jendela tayang tidak boleh tumpang tindih (dicek saat simpan) |
| `pengumuman` | jenis (`darurat`\|`duka`), judul, isi, nama_almarhum, keterangan_duka, mulai (timestamptz), selesai (timestamptz), dibuat_oleh, dihentikan_pada | Hanya satu `darurat` aktif pada satu waktu |
| `kas_pos` | nama, saldo_awal (bigint), saldo_awal_tanggal, urutan, aktif | Seed: "Kas umum". Contoh lain: "Dana pembangunan", "Rekening bank" [Pemilik: beberapa pos] |
| `kas_kategori` | nama, jenis (`masuk`\|`keluar`), aktif | Seed: Infaq Jumat, Kotak amal, Donatur, Listrik & air, Kebersihan, Honor petugas, Kegiatan, Lain-lain |
| `kas_transaksi` | id (uuid dari klien), tanggal, jenis (`masuk`\|`keluar`\|`pindah`), jumlah (bigint rupiah, > 0), pos_id, pos_tujuan_id (hanya `pindah`), kategori_id (kosong untuk `pindah`), keterangan, dibuat_oleh, dibuat_pada, dibatalkan_pada, dibatalkan_oleh, alasan_batal | **Tidak bisa diedit atau dihapus** (A3) |

Aturan kas:
- Salah input dikoreksi dengan **membatalkan** transaksi (wajib menyertakan alasan) lalu
  mencatat yang benar.
- Transaksi yang dibatalkan tetap terlihat (dicoret) di admin dan dikecualikan dari saldo.
- Saldo dihitung per pos dengan query, tidak disimpan.
- **Pindah antar-pos** (misalnya setor kotak amal ke rekening bank) dicatat sebagai satu transaksi
  `pindah`. Transaksi ini mengurangi pos asal dan menambah pos tujuan, tapi tidak dihitung sebagai
  pemasukan atau pengeluaran.
- **Saldo awal** diisi sekali per pos (jumlah + tanggal) saat mulai memakai aplikasi. Saldo awal
  bukan transaksi pemasukan, jadi tidak menggelembungkan "total masuk". Saldo awal hanya bisa
  diubah admin, dan perubahannya tercatat (siapa dan kapan).
- Transaksi boleh bertanggal mundur, dan tidak ada penguncian bulan di v1. Transaksi yang
  `tanggal`-nya di bulan sebelum `dibuat_pada` ditandai "dicatat terlambat" di admin. Di laporan
  publik, bulan yang angkanya berubah setelah bulan itu berakhir diberi catatan "Diperbarui
  [tanggal]", supaya perubahan saldo bulan lalu tetap terlihat (A3).
- Admin dan bendahara boleh membatalkan transaksi siapa pun. Nama yang membatalkan dan alasannya
  selalu tampil di admin.

## 8. Fitur dan kriteria terima

Setiap layar punya keadaan `loading`, `empty`, `ready`, `error`, dan `warning` bila ada risiko.
Kunci keadaan mengikuti katalog behave (`page.loading`, `table.empty`, `form.submitFailed`, dan
seterusnya).

### 8.1 Setup awal (`/setup`)

Wizard 3 langkah, hanya bisa diakses selama tabel `user` kosong:
1. Akun admin: nama, email, kata sandi.
2. Masjid: nama dan alamat.
3. Lokasi:
   - provinsi lalu kab/kota, diambil dari `equran.id/api/v2/shalat/provinsi` dan `/kabkota`;
   - koordinat;
   - zona waktu terisi otomatis.

Setelah selesai, pengguna dibawa ke `/admin`, yang menampilkan tautan "Buka layar TV" dan petunjuk
memasang TV.

1. Diberikan deploy baru, ketika seseorang membuka `/` atau `/admin`, maka ia diarahkan ke
   `/setup`.
2. Diberikan sudah ada pengguna, ketika seseorang membuka `/setup`, maka ia diarahkan ke `/masuk`.
   Tidak ada cara membuat admin kedua lewat setup.
3. Jika equran.id gagal di langkah 3, kotak pilih berubah menjadi isian teks bebas dengan pesan
   "Daftar wilayah tidak bisa dimuat. Ketik nama sesuai jadwal Kemenag, atau lanjutkan dan atur
   nanti". Setup tetap bisa selesai, dan jadwal memakai perhitungan lokal.
4. Hanya dengan keyboard, seluruh wizard bisa diselesaikan. Fokus pindah ke judul langkah
   berikutnya setiap kali lanjut.

### 8.2 Jadwal (`/admin/jadwal`)

Menampilkan:
- sumber dan wilayah;
- tabel jadwal 7 hari ke depan (sudah dikoreksi), dengan label sumber per hari;
- isian koreksi menit dan iqamah per waktu;
- durasi salat (default 10 menit) dan durasi Jumat (default 45 menit);
- koreksi Hijriah;
- tombol "Ambil ulang jadwal Kemenag".

1. Ketika admin mengubah koreksi Isya menjadi +2 dan menyimpan, maka tabel di halaman yang sama
   langsung menampilkan Isya +2 menit, dan TV menampilkannya dalam ≤ 2 menit.
2. Jika "Ambil ulang" gagal, pesan menyebut penyebabnya (tidak terhubung ke equran.id atau wilayah
   tidak dikenali), dan jadwal yang sudah ada tidak terhapus.
3. Pembaca layar mengumumkan "Jadwal tersimpan" lewat live region setelah simpan.

### 8.3 Petugas Jumat (`/admin/petugas`)

Daftar per Jumat, dari 2 minggu lalu sampai 8 minggu ke depan. Jumat yang belum diisi tampil sebagai
baris kosong dengan aksi "Isi petugas", bukan disembunyikan. Pemilih tanggal hanya mengizinkan hari
Jumat (`date.unavailable`).

1. Diberikan Jumat ini belum ada petugas, maka `/admin` menampilkan peringatan "Petugas Jumat ini
   belum diisi". TV tidak menampilkan kartu petugas, dan tidak menampilkan "—".
2. Isian khatib dan imam mengingat nama yang pernah dipakai (saran isian dari data sebelumnya).

### 8.4 Agenda (`/admin/agenda`)

Judul, tanggal dan jam mulai, jam selesai (opsional), pemateri, tempat, centang "Tayang di TV".

1. Diberikan agenda "Kajian tafsir" berulang mingguan setiap Senin, maka TV dan halaman publik
   menampilkan kemunculan Senin terdekat tanpa editor mengisi ulang setiap pekan.
2. Ketika editor menghapus agenda, maka agenda hilang dan muncul toast "Agenda dihapus · Urungkan"
   selama 8 detik (`action.undo`). Tidak ada dialog "Yakin?".
3. Agenda yang sudah lewat otomatis hilang dari TV dan halaman publik, tanpa tindakan pengurus.

### 8.5 Tayangan (`/admin/tayangan`)

Empat jenis tayangan dalam satu daftar berurutan (bisa diurutkan dengan tombol naik/turun, bukan
hanya seret):
- **Teks**: judul + isi maksimal 280 karakter.
- **Poster**:
  - gambar dikompres di browser lalu diunggah ke Vercel Blob;
  - rasio potret 4:5 (ukuran Instagram) dan lanskap 16:9 sama-sama didukung, dan rasionya disimpan;
  - isian pendamping: judul, tanggal, satu baris keterangan;
  - sakelar "Sorot" untuk menampilkannya sebagai poster sorotan (§9.2b).
- **Ayat**:
  - pilih surat (`getAllSurat`) dan nomor ayat (maksimal 5 ayat berurutan);
  - server mengambil `teksArab` dan `teksIndonesia` lewat SDK `equran` (`getAyatRange`) lalu
    menyalinnya;
  - pratinjau tampil sebelum disimpan.
- **Doa**: pilih dari `/api/doa` (cari nama). Server menyalin `ar` dan `idn`.

**QRIS infaq** diatur di halaman tersendiri `/admin/qris` (admin dan bendahara), bukan di daftar
tayangan, karena salah gambar berarti dana masuk ke rekening lain. Isinya: gambar QRIS (dikompres
tanpa dipotong), nama penerima sesuai QRIS, satu baris ajakan (default "Infaq lewat QRIS"), dan
sakelar "Tampilkan di TV". Saat aktif, QRIS ikut bergilir di panel kanan, tampil besar (sisi ≥ 360
px) dengan nama penerima di bawahnya. Setiap penggantian gambar tercatat (siapa dan kapan).

Setiap tayangan punya tanggal mulai, tanggal selesai (opsional), dan sakelar "Aktif" yang langsung
berlaku (bukan bagian dari form yang perlu disubmit).

Running text adalah satu isian di halaman yang sama, maksimal 300 karakter.

1. Diberikan tanggal selesai sudah lewat, maka tayangan tidak muncul di TV, dan di admin bertanda
   "Selesai" di grup terpisah.
2. Jika upload poster gagal, gambar yang dipilih tetap ada di form dengan tombol "Coba unggah lagi".
3. Jika equran.id gagal saat memilih ayat, pesan "Data Al-Quran tidak bisa dimuat sekarang. Coba
   lagi" muncul, dan isian lain tidak hilang.
4. Diberikan tidak ada tayangan aktif, maka `/admin/tayangan` menampilkan keadaan kosong yang
   menjelaskan apa yang tampil di TV sebagai gantinya (§9.4), dengan tombol "Tambah tayangan".

### 8.6 Kas (`/admin/kas`)

- Ringkasan bulan berjalan per pos dan totalnya: saldo awal, total masuk, total keluar, saldo
  akhir.
- Daftar transaksi dengan filter bulan, pos, dan kategori.
- Form "Catat transaksi" (dioptimalkan untuk HP):
  - jenis (masuk, keluar, atau pindah pos);
  - pos (terisi otomatis dengan pos terakhir yang dipakai; disembunyikan bila hanya ada satu pos);
  - pos tujuan (hanya untuk pindah pos);
  - tanggal (default hari ini);
  - jumlah, dengan format ribuan saat mengetik dan `inputmode="numeric"`;
  - kategori (tidak ada untuk pindah pos);
  - keterangan.
- Ekspor CSV per bulan (rincian lengkap, hanya untuk pengurus).
- Pengaturan pos (nama, saldo awal, aktif) dan kategori.

Aturan tampilan "Kas Jumat ini" di TV dan publik:
- **Infaq Jumat ini** = jumlah transaksi kategori "Infaq Jumat" pada Jumat terakhir.
- **Saldo** = saldo akhir saat ini, dijumlahkan dari semua pos aktif.
- Bisa dimatikan admin dengan sakelar "Tampilkan kas ke publik". Sakelar ini menyembunyikan kas di
  TV, di `/`, dan di `/kas` sekaligus (`/kas` lalu menampilkan "Laporan kas tidak dipublikasikan").

1. Transaksi tidak punya aksi edit atau hapus. Aksi "Batalkan transaksi" membuka dialog yang wajib
   diisi alasan (`action.confirm`). Setelah dibatalkan, baris tampil dicoret dengan alasan dan nama
   yang membatalkan.
2. Jika simpan gagal karena koneksi, isian tetap ada dan tombol berubah menjadi "Coba simpan lagi".
   Tidak ada transaksi ganda saat dicoba ulang: setiap form membawa `id` yang dibuat di klien, dan
   server menolak duplikat (idempotent).
3. Bendahara tidak bisa membuka `/admin/tayangan`, dan menu itu tidak tampil untuknya
   (`action.hidden`). Akses langsung lewat URL mendapat `page.noAccess`.
4. Di lebar 375 px, form catat transaksi muat tanpa scroll horizontal, dan tombol simpan terlihat
   tanpa menggulir setelah keyboard angka muncul.

### 8.7 Pengaturan (`/admin/pengaturan`)

- Profil masjid dan logo.
- Lokasi.
- Sakelar "Tampilkan kas ke publik" (TV, `/`, `/kas`).
- Tema layar TV (§9.2a) dengan pratinjau langsung, dan unggah foto latar untuk tema "Foto sendiri".
- Suara di TV (M3): pilihan bunyi pengingat "Mati", "Bip", atau "Nada lonceng" (§9.2g), dan sakelar
  "Putar pengumuman suara" (§9.2i). Tiap pilihan punya tombol "Dengarkan" untuk mencoba di HP pengurus.
- Pengguna:
  - tambah pengguna (nama, email, peran, kata sandi sementara);
  - ubah peran;
  - nonaktifkan;
  - reset kata sandi (admin membuat kata sandi sementara).

Admin tidak bisa menonaktifkan dirinya sendiri, dan tidak bisa menurunkan peran admin terakhir.

1. Diberikan hanya ada satu admin, maka aksi "Ubah peran" dan "Nonaktifkan" pada akun itu tampil
   tidak aktif dengan alasan "Harus ada minimal satu admin" (`action.blocked`).

### 8.8 Halaman publik (`/` dan `/kas`)

Halaman ringan, di-render di server dan di-cache CDN dengan tag yang sama (`tv`). Isinya:
- jadwal hari ini dengan waktu berikutnya disorot (bukan dengan warna saja: ada label "Berikutnya");
- petugas Jumat;
- agenda 14 hari;
- ringkasan kas bulan ini.

`/kas` berisi laporan per bulan: **total per kategori per pos** (masuk, keluar, saldo awal dan akhir
per pos). Rincian per transaksi dan isi keterangan tidak pernah tampil di publik, karena keterangan
sering memuat nama donatur. [Pemilik]

1. Diberikan transaksi masuk berketerangan "Hamba Allah — Bpk. Fulan", maka nama itu tidak muncul
   di `/kas`, `/`, maupun di respons `/api/tv`.

### 8.9 Beranda admin (`/admin`)

- Pratinjau kecil layar TV (iframe `/tv?pratinjau=1`).
- Daftar peringatan:
  - petugas Jumat kosong;
  - jadwal memakai cadangan;
  - sinkron jadwal Kemenag gagal ≥ 2 hari berturut-turut.

  Pemakaian kuota Neon/Vercel tidak dipantau dari aplikasi (butuh token API tambahan). README
  menjelaskan cara mengeceknya di dashboard masing-masing.
- Pintasan sesuai peran.

Kalau tidak ada peringatan, halaman menampilkan "Semua siap tayang". Halaman ini tidak dibiarkan
kosong.

### 8.10 Siaran: kajian YouTube dan murottal (`/admin/siaran`)

Satu daftar jadwal siaran. Setiap siaran punya hari (Senin–Ahad, boleh beberapa) **atau** satu
tanggal, jam mulai, dan jam selesai. Jendela tidak boleh melewati tengah malam (jam selesai harus
setelah jam mulai di hari yang sama).
- **Kajian YouTube**: tempel tautan YouTube berisi ID video (`watch?v=…`, `youtu.be/…`, atau
  `/live/…`). Tautan `/live/…` menandai `youtube_live`. Tautan live channel tanpa ID video (misalnya
  `/@nama/live`) belum didukung di v1; form menjelaskan cara mengambil tautan siaran yang spesifik.
  Server memeriksa tautan lewat oEmbed YouTube (tanpa API key) dan mengisi judul otomatis.
  Video yang pemiliknya melarang embed ditolak dengan pesan "Video ini tidak boleh diputar di luar
  YouTube. Pilih video lain".
- **Murottal**: pilih qari (6 qari dari equran.id) dan satu atau beberapa surat berurutan (misalnya
  Al-Kahfi). Bila surat habis sebelum jam selesai, daftar diulang dari awal.
- Teks bantuan di form: "Siaran berhenti otomatis 10 menit sebelum adzan dan baru boleh lanjut
  setelah salat selesai." dan untuk YouTube: "Video dari channel yang dimonetisasi bisa menampilkan
  iklan."

1. Diberikan siaran murottal Kamis 19:45–21:00 dan Isya 19:27 (iqamah 10, salat 10), maka murottal
   mulai 19:47 (setelah `salat` selesai), bukan 19:45.
2. Diberikan siaran kajian 18:00–19:30 dan Isya 19:27, maka video berhenti pukul 19:17 dan tidak
   lanjut setelah salat karena jam selesai sudah lewat.
3. Diberikan pengurus menyimpan siaran yang jamnya bertabrakan dengan siaran lain di hari yang
   sama, maka form menolak dengan pesan yang menyebut siaran yang bertabrakan, dan isian tidak hilang.
4. Diberikan TV offline, maka kajian YouTube dilewati (layar normal) dan murottal tetap diputar bila
   audionya sudah tersimpan di TV.

### 8.11 Pengumuman darurat dan kabar duka (`/admin/pengumuman`)

- **Darurat**: judul + isi maksimal 200 karakter, durasi (15 menit, 1 jam, 3 jam, atau 12 jam;
  `selesai` selalu terisi, supaya TV yang offline tidak menampilkannya tanpa batas). Tampil layar penuh di TV sampai selesai. Tombol "Hentikan sekarang" selalu terlihat
  di `/admin` selama ada pengumuman darurat aktif.
- **Kabar duka**: templat "Innalillahi wa inna ilaihi raji'un" + nama almarhum/almarhumah, satu
  baris keterangan (misalnya "bin Fulan, warga RT 03, wafat Kamis pukul 14.00"), dan satu baris
  waktu/tempat pemakaman. Default tampil sampai 24 jam. Di TV tampil sebagai kartu layar penuh 20
  detik setiap 2 menit, dan sebagai item pertama ticker selama aktif.
- Keduanya tidak pernah menutupi keadaan `iqamah`, `salat`, dan `jumat`.

1. Diberikan pengumuman darurat dibuat, maka TV menampilkannya dalam ≤ 2 menit (G3), dan menghilang
   dalam ≤ 2 menit setelah "Hentikan sekarang".
2. Diberikan sudah ada pengumuman darurat aktif, maka membuat yang kedua meminta konfirmasi
   "Ganti pengumuman yang sedang tayang?", bukan menumpuk.

## 9. Layar TV (`/tv`)

Mockup: kanvas "SiMasjid — layar TV" (https://claude.ai/artifact/GdMTHTY3dD4sNT2pHn2whx). Kanvas
ini memakai **tata letak gaya equran.id/tv** (§5.5) dengan tema dan contoh isi SiMasjid sendiri.
Kanvas berisi:
- normal dengan panel Info Jumat;
- normal dengan panel poster;
- poster sorotan;
- menjelang adzan (+ indikator offline);
- iqamah;
- salat;
- khutbah Jumat;
- ikhtisar tema;
- poster contoh;
- siaran kajian YouTube (tata letak video), murottal di panel, pengumuman darurat, kabar duka, QRIS,
  dan Ramadan dengan hari besar Islam (ditambahkan setelah PRD ini disetujui);
- arsip arah "Dinding Ubin Kufi" (tidak dibangun).

Tema bisa diganti di setiap artboard lewat tombol Tweaks. Aturannya:
- Mockup **mengikat untuk tata letak, hierarki, ukuran huruf, dan token tiap tema**.
- Untuk perilaku dan aturan, dokumen ini yang berlaku.
- Huruf: Plus Jakarta Sans (angka tabular), Amiri untuk teks Arab. Font dibundel di aplikasi
  (bukan dari Google Fonts) supaya layar tetap benar saat offline.

### 9.1 Kanvas dan keterbacaan

- Didesain untuk 1920×1080 landscape dan diskalakan proporsional ke layar apa pun (kanvas tetap
  diskalakan dengan `transform: scale` agar tata letak identik di 720p/4K).
- Ukuran minimum pada kanvas 1080p untuk jarak baca hingga ±12 m:
  - teks isi 32 px;
  - waktu salat 56 px;
  - jam utama 120 px;
  - hitung mundur besar 260 px.
- Kontras teks utama ≥ 7:1. Teks waktu yang sudah lewat boleh diredupkan, tapi tetap ≥ 4,5:1.
  Waktu berikutnya ditandai dengan blok terang dan label "Berikutnya", bukan dengan warna saja.
- Tidak ada interaksi. Kursor disembunyikan. Wake Lock API diminta bila tersedia.
- Pencegah burn-in: seluruh konten bergeser maksimal 4 px setiap 10 menit.

### 9.2 Tata letak normal

- **Atas**: nama masjid + alamat singkat (kiri); tanggal Masehi + Hijriah (kanan, Hijriah berwarna
  aksen).
- **Tengah kiri (panggung)**:
  - jam HH:MM setinggi ±300 px dengan detik kecil;
  - di bawahnya "Menuju [waktu]" + hitung mundur berwarna aksen;
  - bilah progres sejak waktu salat sebelumnya.
- **Tengah kanan (panel 700 px)**: slide bergilir tiap 12 detik, dengan titik penanda slide. Isinya:
  - Info Jumat (Sabtu–Jumat);
  - poster;
  - ayat/doa;
  - teks;
  - agenda 7 hari;
  - kas Jumat ini (bila dipublikasikan);
  - QRIS infaq;
  - hitung mundur hari besar Islam (§9.2e).
- **Bawah**: 6 sel jadwal (7 saat Ramadan, dengan Imsak).
  - Tiap sel memuat nama, jam besar, dan jam iqamah. Sel Terbit memuat jam Dhuha (`dhuha` dari
    equran.id).
  - Waktu yang sudah lewat diredupkan.
  - Waktu berikutnya diisi warna aksen dan diberi label "Berikutnya", jadi penandanya bukan warna
    saja.
- **Paling bawah**: ticker INFO (running text). Kalau running text kosong, ticker disembunyikan.

### 9.2a Tema

Tema adalah set token (latar, teks, teks redup, aksen, isian aksen, panel, garis, sel, warna
lewat). Struktur tata letaknya sama untuk semua tema. Nama dan warna tema milik SiMasjid sendiri,
bukan nama dan warna tema equran.id. Pilihan tema:

| Tema | Kapan cocok |
|---|---|
| **Zaitun** (bawaan) | Hijau zaitun gelap + kuningan; cocok untuk ruang mana pun |
| **Kobalt** | Biru kobalt + kunyit; ruang redup dan malam hari |
| **Pualam** | Putih pualam + arang + hijau; ruang yang sangat terang |
| **Bata** | Merah bata tua + krem; hangat |
| **Arang** | Hitam + kuning; kontras penuh untuk TV murah |
| **Foto masjid sendiri** (M2) | Pengurus mengunggah foto masjidnya ke Vercel Blob |

- Tema foto selalu memakai scrim gelap berlapis dan panel blur, supaya kontras teks tetap ≥ 4,5:1.
- Aplikasi tidak membundel foto Masjid Nabawi, Masjidil Haram, atau masjid lain.
- Saat salat dan khutbah, semua tema beralih ke layar redup yang sama.
- Disimpan di `masjid.tema` dan `masjid.foto_latar_url`.
- Dipilih di `/admin/pengaturan` dengan pratinjau langsung.

### 9.2b Poster

Poster adalah tayangan berjenis `poster`. Ada dua cara tampil:

1. **Di panel kanan**:
   - poster tampil utuh (`contain`), dengan judul, tanggal, dan keterangan singkat di sebelahnya;
   - teks pendamping itu diisi pengurus dan terbaca dari jauh, karena huruf di dalam poster
     biasanya terlalu kecil untuk TV.
2. **Poster sorotan (layar penuh)**:
   - poster yang ditandai "Sorot" tampil 15 detik setiap 3 putaran slide;
   - **poster potret** (rasio ≤ 1): poster di tengah, jam + hitung mundur di kiri, daftar jadwal
     vertikal di kanan;
   - **poster lanskap**: poster memenuhi layar, dengan strip bawah berisi jam, "Menuju [waktu]",
     dan 6 jam salat;
   - **jadwal tidak pernah hilang dari layar.**
   - Poster sorotan tidak tampil dari 10 menit sebelum adzan sampai keadaan salat selesai.

Rasio dan ukuran gambar disimpan saat upload, di kolom `tayangan.lebar` dan `tayangan.tinggi`.

### 9.2c Siaran kajian YouTube

Selama jendela siaran YouTube aktif dan keadaan `normal`, layar memakai **tata letak video**:
- video 16:9 1280×720 px di kiri, memakai pemutar resmi YouTube (`youtube-nocookie.com`, IFrame
  Player API, `autoplay=1`, `controls=0`, `rel=0`, `playsinline=1`);
- kolom kanan: jam, "Menuju [waktu]" + hitung mundur, dan 6 waktu salat vertikal;
- judul kajian di bawah video; ticker tetap di bawah.

Aturan:
- 10 menit sebelum adzan (`menjelang`), pemutar dihentikan dan dilepas dari halaman (bukan hanya
  dijeda), lalu layar kembali normal. Siaran boleh lanjut setelah `salat` selesai bila jendelanya
  belum habis; video rekaman lanjut dari detik terakhir, siaran langsung lanjut dari live.
- Bila video gagal dimuat, error, atau TV offline, layar kembali normal dan dicoba lagi tiap 5 menit.
- Bila browser menolak autoplay bersuara, video tetap diputar tanpa suara dan label kecil "Suara
  diblokir browser TV, lihat panduan pemasangan" tampil di pojok.

### 9.2d Murottal

Selama jendela murottal aktif dan keadaan `normal`, tata letak tetap normal. Audio diputar dari
`audioFull` equran.id (`cdn.equran.id`) untuk qari dan surat yang dipilih, dan panel kanan berhenti
bergilir di kartu "Murottal: [nama surat] · [qari]" dengan nama surat berikutnya.
- Berhenti dan dilanjutkan dengan aturan yang sama seperti siaran YouTube (§9.2c); surat yang
  terpotong diulang dari awal.
- Service worker menyimpan audio untuk jadwal murottal 7 hari ke depan, maksimal 300 MB, dan audio
  yang tidak dijadwalkan lagi dihapus. **Syarat**: `cdn.equran.id` mengirim header CORS (per 11
  Desember 2026 belum). Tanpa CORS, murottal hanya diputar saat online, dan tetap tanpa iklan.
  Audio tidak diproksi lewat Vercel dan tidak diunggah ulang ke Blob; bila equran.id menolak
  hotlink, murottal beralih ke YouTube (§5.6 b).
- Sumber audio ditulis di kartu: "Audio: equran.id".

### 9.2e Ramadan dan hari besar Islam

- **Ramadan** (dari tabel `ramadan`, atau bulan Hijriah 9 bila tabel kosong): sel Imsak tampil, dan
  antara Ashar dan Maghrib label hitung mundur berubah menjadi "Menuju berbuka". Setelah Isya,
  hitung mundur menuju Imsak.
- **Hari besar Islam**: 1 Muharram, Maulid Nabi (12 Rabiul Awal), Isra Mi'raj (27 Rajab), awal
  Ramadan, Idul Fitri (1 Syawal), hari Arafah (9 Zulhijah), dan Idul Adha (10 Zulhijah). Bila ≤ 30
  hari lagi, satu slide di panel: "[Nama] · [n] hari lagi" + tanggal Masehi, dengan label
  "perkiraan" karena tanggal resmi ditetapkan sidang isbat. Dihitung dari kalender Umm al-Qura +
  `koreksi_hijriah`.

### 9.2f Suara di TV

Murottal, kajian, bunyi pengingat, dan pengumuman suara butuh izin memutar suara tanpa sentuhan. Cara yang didukung:
- **Utama**: browser kiosk yang diatur mengizinkan autoplay bersuara (panduan pemasangan memuat
  langkahnya).
- **Cadangan**: bila suara diblokir, TV menampilkan label kecil "Tekan OK di remote untuk
  mengaktifkan suara". Satu tekan tombol apa pun (keydown/klik) membuka kunci suara sampai halaman
  dimuat ulang. Selama terkunci, murottal, bunyi pengingat, dan pengumuman suara tidak diputar; kajian YouTube
  diputar tanpa suara.

### 9.2g Bunyi pengingat

`masjid.bunyi_pengingat` punya tiga pilihan:
- `mati` (bawaan);
- `bip`: tiga bip pendek yang dibuat lewat Web Audio API, tanpa file;
- `nada`: tiga ketuk lonceng lembut dari file `nada-pengingat.mp3` (±3 detik) yang dibundel di aplikasi.

Bunyi diputar saat adzan (T) dan saat hitung mundur iqamah habis (T + I). Bunyi tidak diputar untuk
Terbit dan Imsak. Untuk Dzuhur di hari Jumat, bunyi hanya diputar saat adzan (karena `jumat`
menggantikan `iqamah`); waktu salat lain di hari Jumat tetap berbunyi seperti biasa.

### 9.2h Pengumuman di TV

- **Darurat**: layar penuh dengan judul besar dan isi; jam dan "Menuju [waktu]" tetap tampil kecil
  di pojok atas.
- **Kabar duka**: kartu layar penuh 20 detik setiap 2 menit, berlatar gelap tenang, tanpa warna
  aksen mencolok.

### 9.2i Pengumuman suara

Bila `masjid.suara_pengumuman` aktif, TV memutar kalimat rekaman yang dibundel di aplikasi. Teksnya
tetap (tidak bisa diubah pengurus) dan tidak menyebut nama waktu salat, supaya cukup empat file:

| File | Kalimat | Kapan |
|---|---|---|
| `menjelang.mp3` | "Sepuluh menit lagi masuk waktu salat." | T − 10 menit, untuk Subuh, Dzuhur, Ashar, Maghrib, Isya (bukan Dzuhur di hari Jumat) |
| `jumat.mp3` | "Khutbah Jumat akan segera dimulai. Mohon tidak berbicara selama khutbah berlangsung." | T − 10 menit untuk Dzuhur di hari Jumat |
| `iqamah-1-menit.mp3` | "Iqamah satu menit lagi. Mohon luruskan dan rapatkan shaf." | T + I − 60 detik, bila I ≥ 2 menit |
| `salat-dimulai.mp3` | "Salat akan segera dimulai. Mohon matikan atau senyapkan HP Anda." | T + I, setelah bunyi pengingat selesai |

- Tidak ada suara yang diputar antara T dan T + 2 menit (selain bunyi pengingat di T), supaya tidak
  menimpa adzan muadzin.
- Tidak diputar untuk Terbit dan Imsak.
- Murottal dijeda selama kalimat diputar, lalu dilanjutkan. Saat siaran YouTube, kalimat tidak
  diputar (pemutar sudah ditutup pada T − 10, jadi tidak ada tabrakan).
- Rekaman dibuat dengan ElevenLabs (model v4, suara "Benji", bahasa Indonesia). Asal-usul setiap file
  dicatat di `public/suara/SUMBER.md`.
- Bacaan Al-Qur'an dan adzan **tidak pernah** dibuat dengan suara AI.

### 9.3 Mesin keadaan

Dihitung tiap detik dari jadwal hari ini (sudah dikoreksi) dan jam terkoreksi. Untuk setiap waktu
salat W, dengan T = jam W, I = iqamah_menit[W], S = durasi_salat_menit:

| Keadaan | Kapan | Tampilan |
|---|---|---|
| `normal` | Selain di bawah | Tata letak normal |
| `menjelang` | T − 10 mnt ≤ sekarang < T | Tata letak normal, kartu hitung mundur membesar dan berwarna aksen, slide berhenti di slide terakhir |
| `iqamah` | T ≤ sekarang < T + I | Layar penuh: "Adzan [W] telah berkumandang" lalu hitung mundur iqamah besar MM:SS, ditambah satu baris pengingat ("Luruskan dan rapatkan shaf") |
| `salat` | T + I ≤ sekarang < T + I + S | Layar redup hampir hitam, teks kecil abu-abu: "Salat [W] sedang berlangsung · Mohon matikan HP". Jam kecil di pojok |
| `jumat` | Jumat, T(Dzuhur) ≤ sekarang < T + durasi_jumat | Menggantikan `iqamah` dan `salat` untuk Dzuhur di hari Jumat: layar redup "Khutbah Jumat sedang berlangsung · Dilarang berbicara" + nama khatib bila ada |

- Terbit tidak memicu `menjelang`/`iqamah`/`salat`.
- Imsak menampilkan `menjelang` (hitung mundur ke imsak) hanya saat Ramadan, tanpa iqamah/salat.
- Setelah Isya, "Menuju" menunjuk ke Subuh besok (memakai jadwal besok dari snapshot).
- Urutan prioritas tampilan: `jumat`/`salat`/`iqamah` > `menjelang` > pengumuman darurat > kartu
  kabar duka > poster sorotan > siaran YouTube > tata letak normal (murottal berjalan di dalamnya).
  Siaran dan murottal hanya berjalan saat `normal`.
- Selama siaran YouTube berjalan: poster sorotan tidak tampil, dan kabar duka tampil sebagai pita di
  bawah video (bukan kartu layar penuh) supaya kajian tidak terputus. Pengumuman darurat
  menghentikan dan melepas pemutar, sama seperti `menjelang`.
- Selama murottal berjalan: kartu kabar duka dan poster sorotan tetap tampil dan audio tetap jalan.
  Pengumuman darurat menjeda audio sampai pengumuman selesai.
- Transisi antar-keadaan memakai fade 400 ms. Tidak ada animasi lain kecuali running text dan
  pergantian slide.

### 9.4 Keadaan isi dan keadaan sistem

- **Tidak ada tayangan**: slide memakai agenda, petugas, dan kas. Bila semua kosong, area slide
  menampilkan nama masjid + alamat besar dan satu ayat bawaan yang dibundel di kode (QS Al-Jumu'ah
  62:9). Area tidak pernah kosong.
- **Running text kosong**: baris running text disembunyikan dan baris jadwal mengisi ruangnya.
- **Memuat pertama kali (tanpa snapshot sama sekali)**: layar menampilkan "Menghubungkan ke
  server…" dengan logo SiMasjid, lalu setelah 30 detik, petunjuk "Pastikan TV terhubung ke internet.
  Alamat layar ini: [URL]".
- **Data basi** (`status.stale`): bila sinkron terakhir > 15 menit, titik kecil kuning tampil di
  pojok kanan bawah dengan teks kecil "Offline · data per 14:02". Tayangan tetap berjalan normal.
- **Jadwal hari ini tidak ada di snapshot** (offline > 35 hari): TV menghitung lokal dengan `adhan`
  dari koordinat di snapshot, dan menampilkan label kecil "Jadwal perkiraan".
- **Error render**: error boundary memuat ulang halaman setelah 30 detik. Setiap pukul 03.00 waktu
  masjid, halaman memuat ulang dirinya untuk membersihkan memori dan mengambil versi aplikasi
  terbaru.

### 9.5 Kriteria terima TV

1. Diberikan sekarang 19:45 dan Isya 19:55 dengan iqamah 10 menit, maka TV menampilkan `menjelang`
   dengan hitung mundur 10:00. Pukul 19:55, TV menampilkan `iqamah` 10:00. Pukul 20:05, TV
   menampilkan `salat`. Pukul 20:15 (S = 10), TV kembali `normal` dengan "Menuju Subuh".
2. Diberikan hari Jumat dan Dzuhur 11:58, maka pukul 11:58 TV langsung menampilkan `jumat`, bukan
   `iqamah`.
3. Diberikan internet dicabut selama 3 hari, maka TV tetap menampilkan jadwal yang benar, pergantian
   keadaan tetap tepat, dan indikator "Offline" tampil.
4. Diberikan TV di-reboot tanpa internet, maka `/tv` tetap terbuka dari service worker dengan
   snapshot terakhir.
5. Diberikan jam STB terlambat 7 menit, maka keadaan berganti tepat menurut jam server (toleransi
   ≤ 2 detik setelah sinkron waktu).
6. Ketika editor menonaktifkan sebuah tayangan, maka tayangan itu hilang dari TV dalam ≤ 2 menit.
7. Pada 1280×720 dan 3840×2160, tata letak identik dengan 1080p (diskalakan), tanpa teks terpotong.
   Nama masjid sepanjang 60 karakter terpotong dengan elipsis, bukan meluber.
8. TV berjalan 7×24 jam di Android TV 2 GB RAM tanpa macet, dan memori tidak terus naik (diukur
   dengan Chrome remote debugging), termasuk pada hari yang memutar kajian YouTube 2 jam.
9. Diberikan siaran YouTube berjalan dan Maghrib 18:12, maka pukul 18:02 pemutar sudah hilang dari
   halaman dan layar menampilkan `menjelang`.
10. Diberikan bunyi pengingat aktif (`bip` atau `nada`), maka bunyi diputar tepat sekali saat adzan
    dan sekali saat iqamah habis, bukan setiap render.
11. Diberikan pengumuman suara aktif, Maghrib 18:12, dan iqamah 7 menit, maka `menjelang.mp3`
    diputar sekali pukul 18:02, `iqamah-1-menit.mp3` sekali pukul 18:18, dan `salat-dimulai.mp3`
    sekali pukul 18:19. Antara 18:12 dan 18:14 tidak ada kalimat yang diputar.

## 10. Panel pengurus: aturan UI umum

- Mobile-first. Navigasi bawah di HP (Beranda, Tayangan, Kas, Lainnya), sidebar di ≥ 1024 px. Menu
  hanya menampilkan modul sesuai peran.
- Semua daftar punya `table.loading` (skeleton baris), `table.empty` (penjelasan + aksi utama),
  dan `table.loadError` (pesan + "Muat ulang").
- Form:
  - validasi saat blur;
  - ringkasan error di atas saat submit gagal, dan fokus dipindah ke sana;
  - data tidak hilang saat gagal;
  - tombol simpan tidak pernah di-disable (error dijelaskan, bukan diblokir);
  - peringatan saat meninggalkan form yang berubah (`form.dirtyGuard`).
- Tombol memakai kata kerja + benda ("Simpan jadwal", "Catat transaksi"), sentence case, tanpa
  titik.
- Hapus memakai undo, kecuali kas (dibatalkan dengan alasan). Tidak ada dialog "Apakah Anda yakin?".
- Target WCAG 2.2 AA:
  - setiap kontrol punya nama dan peran;
  - fokus terlihat;
  - pesan memakai live region;
  - target sentuh ≥ 44 px.
- Diuji dengan axe di e2e (tidak ada temuan serious/critical) dan satu kali walkthrough keyboard.
- Bantuan: setiap halaman punya tautan "Cara kerja" ke bagian README/dokumentasi yang sesuai. Isian
  koreksi menit dan koreksi Hijriah punya penjelasan singkat di sebelahnya.

## 11. Keamanan

- Otorisasi dicek **di server** pada setiap server function berdasarkan peran sesi. UI yang
  menyembunyikan menu bukan pengaman.
- Rate limit login (bawaan Better Auth).
- Kata sandi minimal 10 karakter.
- Sesi memakai cookie httpOnly.
- `/setup` menolak di server bila sudah ada pengguna, termasuk saat dua request bersamaan:
  pembuatan admin pertama memakai transaksi + cek ulang jumlah `user`.
- **Pemulihan admin.** Tanpa email, admin satu-satunya yang lupa kata sandi bisa mengunci masjid.
  Jalan keluarnya:
  - Pemilik akun Vercel mengisi env `PEMULIHAN_TOKEN` lalu redeploy.
  - Halaman `/pemulihan` aktif hanya selama env itu terisi. Halaman ini meminta token tersebut, lalu
    memungkinkan memilih akun admin dan mengatur kata sandi baru.
  - Setelah dipakai, README meminta env itu dihapus lagi. Setiap pemakaian tercatat di log server.
- `/api/cron/harian` memeriksa header `Authorization: Bearer ${CRON_SECRET}`.
- Upload poster: validasi tipe (jpeg/png/webp) dan ukuran (≤ 1 MB) di server. Token upload Blob
  dibuat di server per pengguna yang login (client upload Vercel Blob).
- Isi teks dari pengurus dan dari equran.id selalu dirender sebagai teks, bukan HTML.

## 12. Setup dan deploy (untuk README)

1. Klik "Deploy to Vercel" di README. Vercel menyalin repo ke GitHub masjid.
2. Di langkah integrasi, tambahkan **Neon** (Vercel Marketplace), yang mengisi `DATABASE_URL`, dan
   **Vercel Blob**, yang mengisi `BLOB_READ_WRITE_TOKEN`.
3. Isi `BETTER_AUTH_SECRET` dan `CRON_SECRET` (README memberi perintah untuk membuat string acak).
   `PEMULIHAN_TOKEN` dibiarkan kosong, dan baru diisi saat darurat (§11).
4. Build menjalankan migrasi Drizzle (`drizzle-kit migrate`) sebelum `vite build`. Migrasi hanya
   menambah (additive) di rilis minor.
5. Buka domain, lalu `/setup`.
6. Di TV, buka `https://<domain>/tv`. README merekomendasikan kiosk browser Android (misalnya Fully
   Kiosk Browser) untuk layar penuh, autostart, dan layar selalu menyala.

Pembaruan versi: masjid menekan "Sync fork" di GitHub, dan Vercel otomatis deploy ulang.

## 13. Kuota dan biaya (perkiraan, harus diverifikasi)

| Sumber daya | Pemakaian perkiraan / bulan | Kuota gratis |
|---|---|---|
| Neon compute | ≤ 25 CU-jam | 100 CU-jam |
| Neon storage | < 50 MB setelah bertahun-tahun | ±0,5–1 GB |
| Vercel function (TV) | ±1.500 eksekusi `/api/waktu` per TV + cache miss `/api/tv` | Kuota Hobby |
| Vercel Blob | Puluhan poster/bulan | Kuota Hobby |
| equran.id | ±3 panggilan/hari (shalat, imsakiyah) + saat pengurus memilih ayat/doa | Tanpa batas tertulis |
| Audio murottal (`cdn.equran.id`) | Diunduh sekali per surat per TV, lalu disimpan; Al-Kahfi ±15–25 MB per qari | Tanpa batas tertulis; minta izin pemakaian ke tim equran.id |
| YouTube | Ditanggung internet masjid, bukan Vercel | — |

## 14. Rilis bertahap

| Milestone | Isi | Selesai bila |
|---|---|---|
| M1 | Setup, auth, peran, jadwal + sinkron Kemenag + cadangan, `/api/tv`, layar TV semua keadaan dengan 5 tema (tanpa foto), offline | Kriteria §9.5 no. 1–8 lulus di 1 TV nyata selama 7 hari, dan pemakaian Neon minggu itu ≤ 6 CU-jam |
| M2 | Petugas Jumat, agenda, tayangan (teks, poster, ayat, doa, QRIS), running text, pengumuman darurat dan duka, tema foto sendiri, beranda admin | Kriteria §8.3–8.5 dan §8.11 lulus |
| M3 | Siaran kajian YouTube, murottal, Ramadan dan hari besar, bunyi pengingat, pengumuman suara | Kriteria §8.10 dan §9.5 no. 9–11 lulus di 1 TV nyata |
| M4 | Kas + ekspor CSV, halaman publik | Kriteria §8.6, §8.8 lulus |
| M5 | README deploy, dokumentasi bantuan, uji aksesibilitas, uji di 2 masjid | Orang yang belum pernah melihat proyek berhasil deploy ≤ 30 menit hanya dengan README |

### Catatan fitur lanjutan (pasca-M1 / multi-masjid)

- **[Pemilik]** Tambahkan dukungan multi-masjid dalam satu instans dengan batas peran baru:
  1. **Role `owner`**: dapat membuat hingga maksimal **3 masjid** dalam satu instans dan menunjuk admin masing-masing.
  2. **Role `admin`**: hanya mengelola masjid yang ditugaskan kepadanya (tidak otomatis lintas masjid).
- **[Pemilik]** Tambahkan pengaturan unggah **thumbnail tema** (gambar pratinjau/sampul untuk tema layar TV) di `/admin/pengaturan` (melengkapi tema foto masjid sendiri pada M2).
- **Dampak arsitektur yang perlu disiapkan saat fase ini dimulai** (mengubah asumsi awal §5.1 dan §7 yang masih mengasumsikan `masjid` satu baris `id=1`):
  - Tambah peran `owner` dan tabel/relasi keanggotaan `pengguna_masjid` (atau `masjid_id` per peran/pengguna) beserta batas maksimal 3 masjid per `owner` yang ditegakkan di server.
  - Tambah kolom `masjid_id` pada tabel terkait (`jadwal_salat`, `ramadan`, petugas, agenda, tayangan, kas, dll.), rute/slug atau pemilih masjid untuk TV (`/tv` / `/api/tv`), serta tag invalidasi cache CDN per masjid (mis. `tv:<masjidId>`).

## 15. Risiko, asumsi, dan cara mengujinya

| Risiko | Dampak | Mitigasi / uji |
|---|---|---|
| `invalidateByTag` tidak berjalan di Hobby (ada laporan komunitas) | Perubahan tampil terlambat (≤ 1 jam) | Uji di M1 hari pertama. Bila gagal: turunkan `s-maxage` ke 300 dan ukur ulang CU-jam |
| equran.id berubah atau mati permanen | Sinkron Kemenag gagal | Cadangan hitung lokal. Sumber jadwal dibungkus satu modul agar bisa diganti |
| Kuota gratis Neon/Vercel/Blob berubah | A2 | Ukur di M1; README memuat cara memantau pemakaian |
| Browser TV lama tidak mendukung fitur modern | TV kosong (A1) | Target build ES2019. Uji di Android TV 9 dan Chrome versi lama di M1 |
| Pengurus berbagi satu akun | Jejak kas kabur | Buat tambah pengguna semudah mungkin; uji di masjid pilot |
| Tata letak gaya equran.id/tv dianggap meniru | Teguran atau citra proyek buruk | Pemilik meminta izin tim equran.id; nama, warna tema, dan contoh isi sudah milik sendiri. Arah "Dinding Ubin Kufi" tersedia sebagai pengganti |
| Browser TV menolak autoplay bersuara | Murottal/kajian tanpa suara | Panduan pemasangan memuat pengaturan browser kiosk; TV menampilkan label bila suara diblokir |
| Hotlink audio `cdn.equran.id` tidak diizinkan atau berubah | Murottal tidak jalan | Tanyakan sekalian ke tim equran.id; audio disimpan di TV; sumber audio dibungkus satu modul |
| Lisensi rekaman ElevenLabs tidak cocok untuk repo MIT (paket gratis ElevenLabs mewajibkan atribusi dan melarang pemakaian komersial) | File suara tidak boleh dibagikan bebas | Pemilik memastikan paket akun saat file dibuat mengizinkan pemakaian komersial dan distribusi, sebelum file di-commit. Bila tidak: pakai `bip` saja, atau rekam suara pengurus sendiri dengan nama file yang sama |
| Iklan di video YouTube | Iklan muncul di masjid | Teks bantuan di form; murottal tidak lewat YouTube |
| Lisensi MIT memungkinkan pihak lain menjual ulang sebagai SaaS tertutup | Bukan masalah teknis | Keputusan pemilik: MIT (adopsi maksimal) atau AGPL-3.0 (fork wajib tetap terbuka) |

## 16. Diserahkan ke pembangun [Builder]

Struktur folder, penamaan komponen, pilihan library tanggal/format angka, detail styling di luar
mockup, strategi testing (unit untuk mesin keadaan TV dan aturan kas wajib ada), cara kompres
gambar di browser, dan bentuk persis JSON snapshot selama memuat isi §6.3.
