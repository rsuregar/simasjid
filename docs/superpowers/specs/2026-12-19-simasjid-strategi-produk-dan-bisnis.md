# Diskusi Produk & Strategi Bisnis SiMasjid (Open Source + Paket Langsung Jadi)

> **Tanggal:** 19 Desember 2026  
> **Status:** Draf diskusi (keputusan harga, merek jualan, dan eksekusi landing page `/paket` menunggu masukan pemilik)  
> **Komitmen Utama:** SiMasjid tetap **100% open source (`MIT License`)** dan gratis untuk *self-host*.

---

## 1. Prinsip Non-Negotiable

1. **Open Source Gratis Selamanya:** siapa pun boleh men-deploy SiMasjid sendiri (VPS, Docker, Vercel, atau Desktop Tauri) tanpa biaya lisensi.
2. **Bebas Iklan di Layar Ibadah:** tidak ada iklan komersial di layar `/tv`, mode salat, khutbah, maupun mode Ramadan.
3. **Privasi & Kepercayaan DKM:** data kas, ZISWAF, donatur, dan jamaah tetap milik masing-masing masjid (laporan publik menyamarkan identitas donatur).
4. **Yang Dijual adalah *Kemudahan*, Bukan *Akses Kode*:** DKM membayar untuk *"colok listrik langsung jalan"*, hosting tanpa pusing server, perangkat keras bergaransi, pelatihan, dan dukungan teknis.

---

## 2. Posisi Produk Saat Ini vs Kompetitor

### Aset SiMasjid yang Sudah Berjalan
- **Layar TV 24/7 (`/tv` & `/tv/[slug]`):** jadwal salat resmi Kemenag (via `equran.id`), hitung mundur adzan/iqamah/salat/Jumat, mode Ramadan otomatis (*Imsak* / *Berbuka* + selisih sidang isbat), ticker info, anti *burn-in*, sinkron jam server, reload harian `03.00`, multi-tema (termasuk tema foto masjid).
- **Aplikasi Android TV (`id.simasjid.tv`):** kompatibel Android TV/Google TV & STB murah, autostart saat listrik nyala, *keep screen on*, Leanback banner 16:9, Adaptive Icon, splash screen, watchdog diagnosa iframe, dan **cache offline SQLite + media murottal lokal**.
- **Remote HP (PWA `/remote` & Android APK `id.simasjid.remote`):** kendali murottal, volume & bisu hardware, pengumuman darurat + durasi, ganti tema, manajemen konten (poster/tayangan, agenda, petugas Jumat, siaran YouTube), **multi-masjid switcher**, dan **LAN Direct** (HTTP lokal `_simasjid-tv._tcp.`, port `48910`, HMAC-SHA256) yang tetap jalan meski internet mati.
- **Operasional Masjid Lengkap (Admin):** kas permanen (tanpa ubah/hapus sembarangan, pembatalan beralasan) + cetak mading + broadcast WA, ZISWAF, donasi & QRIS, inventaris, kajian + pendaftaran publik, jamaah/mustahik, booking ruangan, dan backup/restore.
- **Multi-Masjid & Multi-Deploy:** satu instalasi bisa menampung banyak masjid; mendukung VPS mandiri (PM2/systemd + Nginx), Docker, Vercel + Neon, dan Desktop Tauri.

### Benchmark Pasar: `zamzamtv.id` & Ekosistem Jam Azan TV

| Tier Paket | Target Masjid | Harga `zamzamtv.id` (promo) | Harga Reseller / Marketplace |
| --- | --- | --- | --- |
| Lisensi / Aplikasi saja | Sudah punya Android / Google TV | Rp499.000 *(normal ~Rp1.500.000)* | Rp1.199.000 – Rp1.499.000 |
| Stick / Box Android + Aplikasi | Sudah punya TV HDMI biasa | Rp1.100.000 *(normal ~Rp2.000.000)* | Rp2.000.000 – Rp2.050.000 |
| Bundel TV Lengkap *(32" / 43" / 55")* | Belum punya TV / terima beres | Rp3.999.000 / Rp5.499.000 / Rp8.999.000 | 32" Rp4.999.000 · 43" Rp6.999.000 |

**Pola keberhasilan kompetitor:**
- Menjual **hasil akhir ("terima beres")**, bukan software teknis.
- Menggunakan *price anchoring* (harga normal dicoret, lisensi murah sebagai *lead magnet*, margin tebal di bundel Stick/STB dan TV).
- Menutup penjualan lewat banyak kanal: Play Store, YouTube demo, marketplace (Tokopedia/Shopee untuk kepercayaan transaksi DKM), dan WhatsApp.

**Celah pasar yang bisa dimenangkan SiMasjid:**

| Aspek | Jam Azan TV Biasa | SiMasjid |
| --- | --- | --- |
| Fokus utama | Display jadwal & media | Display TV **+ manajemen DKM penuh** |
| Kas, ZISWAF, Donasi, QRIS, Inventaris | Umumnya hanya tampil angka ringkas | **Sudah terintegrasi penuh** |
| Kajian, Jamaah/Mustahik, Booking Ruangan | Tidak ada | **Tersedia** |
| Remote HP + LAN Direct (tanpa internet) | Umumnya terbatas cloud / BT | **PWA + APK + LAN Direct HMAC** |
| Multi-Masjid (yayasan/jaringan cabang) | Lisensi per unit | **1 sistem kelola banyak masjid** |
| Transparansi & *lock-in* | Kode tertutup | **Open source `MIT`, bebas self-host** |

---

## 3. Lima Pilar Pendapatan (Tetap Open Source)

| # | Pilar | Deskripsi | Model Harga | Indikasi Harga* |
| --- | --- | --- | --- | --- |
| 1 | **Hardware *"Siap Colok"*** | STB/Android Box sudah di-setup + pre-pairing, atau bundel **TV 32"/43"/55" + bracket + remote** | Sekali beli (*one-time*) | STB: **Rp850 rb – Rp1,5 jt**<br>TV 32": **Rp3,5 jt – Rp4,5 jt**<br>TV 43": **Rp5,0 jt – Rp6,2 jt**<br>TV 55": **Rp8,0 jt – Rp9,5 jt** |
| 2 | **Managed Cloud** | Hosting terkelola multi-masjid: subdomain/domain, HTTPS, backup otomatis, update rutin, dukungan WA | Langganan tahunan / bulanan | **Rp49 rb – Rp99 rb/bln** atau **Rp499 rb – Rp899 rb/thn** |
| 3 | **Setup, Training & White-Label** | Pre-setting tema/foto, migrasi saldo awal kas, pelatihan DKM, atau instalasi khusus yayasan/sekolah | Proyek / *one-time* | Setup remote: **Rp350 rb – Rp750 rb**<br>Yayasan/multi-cabang: **Rp3 jt – Rp15 jt+** |
| 4 | **Mitra Teknisi / Reseller** | Harga grosir STB siap colok untuk teknisi sound system/CCTV/listrik masjid di daerah | Margin perangkat + bagi hasil Cloud | Reseller mengambil jasa pasang lokal Rp250–750 rb + margin hardware |
| 5 | **Wakaf / Donasi Pengembangan** | Kanal dukungan sukarela di README, web komunitas, dan `/admin/bantuan` (tanpa iklan di layar TV) | Sukarela | Variabel (menutup VPS demo, domain, & riset) |

*\*Indikasi awal berdasarkan pasar Indonesia; finalisasi menunggu riset modal unit STB/TV, ongkir, dan garansi.*

---

## 4. Simulasi Unit Economics Tahun Pertama (Ilustrasi)

Skenario realistis untuk *solo founder / tim kecil* (tanpa biaya iklan besar):

| Komponen | Volume | Asumsi Laba Bersih / Unit | Estimasi Laba / Tahun |
| --- | --- | --- | --- |
| Managed Cloud | 20 masjid | ~Rp500 rb *(setelah share biaya VPS)* | Rp10.000.000 |
| STB Siap Colok | 15 unit | ~Rp400 rb | Rp6.000.000 |
| Bundel TV 43" | 5 unit | ~Rp1.000 rb | Rp5.000.000 |
| Proyek Yayasan / Multi-Masjid | 2 proyek | ~Rp4.500 rb | Rp9.000.000 |
| **Total (Konservatif)** | **~20–40 masjid** | — | **≈ Rp30.000.000 / tahun** |

Catatan skala:
- **1 VPS Rp150–250 rb/bln** cukup untuk melayani puluhan masjid di mode multi-masjid, sehingga **Managed Cloud** adalah pilar dengan *recurring margin* tertinggi.
- **Word of mouth antar-takmir** sangat kuat jika 3–5 masjid perintis berjalan stabil (tidak mati/blank menjelang salat).

---

## 5. Strategi Lisensi & Perlindungan Merek

- **Rekomendasi saat ini: tetap `MIT`.**
  - Paling ramah untuk adopsi sekolah Islam, yayasan, kampus, dan kontributor open source.
  - Aset yang paling sulit ditiru kompetitor bukan baris kode, melainkan **kepercayaan komunitas, distribusi Play Store/marketplace, garansi hardware, pre-configuration rapi, dan SLA dukungan WhatsApp**.
- **Opsi evaluasi masa depan (hanya jika bisnis Cloud sudah besar):** bila nanti ingin mencegah pihak ketiga menjalankan layanan SaaS tertutup dari modifikasi kode tanpa membuka perubahannya, versi mayor berikutnya dapat mempertimbangkan *dual licensing* atau `AGPLv3`. Belum mendesak untuk tahap awal.
- **Pisahkan *codebase* vs *brand layanan*:** repositori tetap `SiMasjid` (open source), sementara penawaran komersial memakai merek/domain layanan resmi, akun Google Play resmi, dan layanan garansi resmi.

---

## 6. Risiko Utama & Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| **Ketergantungan `equran.id`** (data jadwal/ayat/murottal) | Jadwal/murottal gagal disinkron | Pastikan izin & atribusi tertulis; andalkan cache offline 36 hari + fallback perhitungan koordinat lokal; pertimbangkan mirror cache internal untuk pelanggan *Managed Cloud*. |
| **Kualitas STB/TV murah 24/7** | Overheat, hang, tidak autostart | Tetapkan 1–2 SKU STB standar yang sudah lolos uji *burn-in* 72 jam, autostart setelah cabut listrik, dan *keep screen on*. |
| **Hambatan `X-Frame-Options` di reverse proxy** | Layar hitam pada APK TV | Sudah terdokumentasi di `docs/pasang-tv.md` & `docs/install-vps.md`, plus watchdog diagnosa di APK TV `v0.3.5+`. |
| **In-app updater belum membaca tag `release-clients-*`** | Tombol *Cek Pembaruan APK* melewatkan rilis gabungan | Segera perbaiki `cocokTagRilis()` di `clients/packages/klien-core/src/pembaruan.ts` + pertimbangkan cek update otomatis 1×/hari saat online. |
| **Beban support non-teknis** | Waktu pendiri habis untuk setup manual | Rekam video tutorial 1–2 menit, terbitkan di Play Store (hapus friksi ADB), dan sediakan checklist *QC pra-kirim* untuk setiap unit STB. |

---

## 7. Rencana Roadmap 90 Hari

1. **Hari 1–14 — Fondasi & Validasi Aset:**
   - Perbaiki `cocokTagRilis()` di `klien-core` agar auto-update membaca `release-clients-*`.
   - Jadikan **Masjid Dzulkifli / Al Akhyar** sebagai studi kasus nyata (video demo 60 detik: layar TV live, pindah tema, kontrol murottal via Remote HP, mode offline).
   - Bangun landing page **`/paket`** (tidak mengganggu `/` portal masjid) dengan konfigurasi harga terpusat di satu file.
2. **Hari 15–45 — 5 Masjid Perintis:**
   - Tawarkan harga perintis untuk 3–5 masjid terdekat/jaringan sekolah untuk mengumpulkan testimoni & foto terpasang asli.
   - Uji coba & tetapkan 1 SKU **STB Android TV** resmi + SOP *pre-configuration* sebelum kirim.
3. **Hari 46–90 — Distribusi & Skala:**
   - Buka listing Tokopedia/Shopee untuk *STB Siap Colok* dan *Bundel TV*.
   - Rilis `SiMasjid TV` & `SiMasjid Remote` di Google Play Store.
   - Luncurkan program **Mitra Teknisi Lokal** (1 halaman pendaftaran + harga grosir).

---

## 8. Rancangan Awal Landing Page `/paket`

Rute usulan: **`/paket`** (di aplikasi yang sama, tidak mengubah `/` portal masjid; kelak dapat diarahkan ke domain pemasaran tersendiri).

1. **Hero:** headline *"Ubah TV Masjid Jadi Pusat Informasi, Jadwal Salat & Manajemen DKM — Gratis Open Source atau Terima Beres"* + pratinjau layar TV asli + CTA **Pesan via WhatsApp** & **Lihat Demo Live**.
2. **3–4 Kartu Paket:**
   - *Open Source / Self-Host (`Rp0`)* — link ke GitHub & panduan install.
   - *Cloud Terkelola* — tidak pusing server/SSL/backup (untuk masjid yang sudah punya Android TV).
   - *Box / STB Siap Colok* (*Paling Diminati*) — tinggal colok HDMI & Wi-Fi.
   - *Paket Lengkap TV 32" / 43" / 55"* — TV + bracket + setup selesai + garansi.
3. **Perbandingan:** *SiMasjid vs Jam Digital TV Biasa*.
4. **Alur 3 Langkah:** *Pilih Paket → Kami Pre-setting Data Masjid → Colok & Langsung Jalan*.
5. **Fitur Lengkap DKM:** ringkasan visual Kas, ZISWAF, QRIS, kajian, inventaris, booking ruangan, Remote HP & LAN Direct, Mode Ramadan, Offline 36 hari.
6. **FAQ:** internet mati, ganti masjid, garansi hardware, biaya tersembunyi, cara pindah dari self-host ke cloud.
7. **CTA Penutup:** tombol WhatsApp dengan pesan otomatis terisi nama paket yang dipilih.

---

## 9. Keputusan Eksekusi (Finalisasi Brand, CMO & CTO)

1. **Brand Executor:** Tetap memakai satu merek kuat **`SiMasjid`** (tidak memecah ekuitas merek), dengan sub-identitas layanan **`Layanan Siap Pakai untuk DKM`**. Kode sumber tetap 100% open source (`MIT`).
2. **Nomor WhatsApp Resmi:** **`0853-4211-6212`** (`https://wa.me/6285342116212`) dengan pesan otomatis sesuai paket.
3. **Strategi Harga CMO (Promo Perintis — terpusat di `src/lib/paket/config.ts`):**
   - *Open Source / Self-Host:* **`Rp0 / selamanya`** (MIT)
   - *Cloud Terkelola:* **`Rp499.000/thn`** *(coret Rp588.000; setara Rp49.000/bln)*
   - *Box / STB Siap Colok (Paling Diminati):* **`Rp990.000`** *(coret Rp1.490.000, gratis 1 thn Cloud)*
   - *Bundel TV Terima Beres:* **32" `Rp3.890.000`** · **43" `Rp5.390.000`** · **55" `Rp8.790.000`** *(coret + gratis 1 thn Cloud)*
4. **Urutan Eksekusi CTO:**
   - Memperbaiki `cocokTagRilis()` di `clients/packages/klien-core/src/pembaruan.ts` agar mengenali tag `release-clients-*` & `release-all-*`.
   - Membangun landing page **`/paket`** dengan pratinjau layar TV interaktif (`/tv?pratinjau=1&tema=...`) — tidak mengganggu portal masjid di `/`.
   - Selanjutnya: deploy web terbaru (mengaktifkan ikon/PWA + `/paket`) & rilis APK baru agar perbaikan `cocokTagRilis()` aktif di perangkat TV.

---

## 10. Revisi Positioning: "Bayar Sekali, Layar Menyala Selamanya" (19 Des 2026)

### 10.1 Masalah yang dipecahkan
DKM menolak biaya bulanan/tahunan: langganan terasa seperti utang yang berjalan dan memunculkan rasa takut *"kalau tidak bayar, layarnya mati"*. Kompetitor (zamzamtv.id, jam azan TV) menang karena menjual **beli putus**. Positioning lama (§2, §8) berperang di daftar fitur dan harga perangkat — arena kompetitor.

### 10.2 Pernyataan positioning
> **SiMasjid adalah layar informasi & amanah masjid: bayar sekali, layar menyala selamanya, dan jamaah bisa melihat sendiri kas serta infaknya.**

- **Kategori baru:** bukan "jam azan TV", melainkan *layar amanah masjid* — jadwal salat **plus** transparansi kas/infak di depan jamaah.
- **Pembeli & pemberi keputusan:** takmir/bendahara DKM; **donatur** sebagai pembeli alternatif (wakaf layar untuk masjid kampung halaman).
- **Alasan percaya:** open source (data milik masjid, tidak terkunci vendor), masjid perintis nyata, nomor WA yang dijawab orang, garansi perangkat.

### 10.3 Model harga (keputusan)
Semua paket berbayar adalah **sekali bayar** dan **sudah termasuk Layanan Online 3 tahun** (hosting, backup, update, dukungan WA). Biaya hosting 3 tahun (±Rp5–10 rb/masjid/bulan di VPS multi-masjid) ditanam di harga awal.

| Paket | Harga sekali bayar (Promo Perintis) | Isi |
| --- | --- | --- |
| Open Source / Self-Host | Rp0 selamanya | Kode MIT, semua fitur, pasang sendiri |
| Aplikasi untuk TV yang Sudah Ada | **Rp990.000** *(coret Rp1.490.000)* | Untuk Android TV/Google TV; pre-setting + online 3 thn |
| Box Siap Colok *(paling diminati)* | **Rp1.490.000** *(coret Rp1.990.000)* | STB teruji 72 jam + online 3 thn + garansi unit 1 thn |
| Paket Lengkap TV 32" / 43" / 55" | **Rp3.990.000 / Rp5.490.000 / Rp8.990.000** | TV + bracket + box + pasang + online 3 thn |

**Setelah 3 tahun (opsional, tanpa paksaan):** perpanjangan Layanan Online **Rp299.000/tahun** — bisa dibayar dari infak jamaah lewat QRIS di layar, atau pindah ke server sendiri gratis dengan data utuh.

### 10.4 Jaminan "Layar Tetap Menyala"
Bila tidak diperpanjang, **yang tetap jalan:** jadwal salat & hitung mundur azan/iqamah, mode Jumat & Ramadan, tema, konten terakhir, murottal offline, kendali Remote lewat Wi-Fi lokal (LAN Direct). **Yang berhenti:** kelola dari luar masjid, kas & laporan online, update konten jarak jauh, backup otomatis.

> ⚠️ **Prasyarat produk sebelum dijual:** aplikasi TV harus punya *mode mandiri* yang menghitung jadwal dari koordinat tanpa batas 36 hari cache bila server tidak dapat dihubungi. Saat ini APK menyimpan cache 36 hari; jaminan ini wajib diuji (cabut server ≥ 40 hari) sebelum diiklankan.

### 10.5 Tiga janji pesan (urut prioritas)
1. **Tanpa biaya bulanan** — bayar sekali, layar milik masjid.
2. **Jamaah percaya** — kas, infak, dan progres donasi tampil di layar; laporan bisa dicetak untuk mading.
3. **Pengurus tenang** — diatur dari HP, tetap jalan saat internet mati, ada orang yang bisa dihubungi.

Fitur teknis (LAN Direct, multi-masjid, open source) menjadi **bukti**, bukan judul.

### 10.6 Kanal "Wakaf Layar"
CTA khusus donatur: *"Wakafkan layar untuk masjid kampung halaman"* — donatur membayar paket, kami kirim & pasang ke masjid tujuan, lalu donatur menerima foto pemasangan. Memindahkan keputusan beli dari kas DKM ke donatur yang mencari amal jariyah.

### 10.7 Perubahan landing page `/paket`
Hero dengan janji #1, kartu paket bayar sekali, blok "Apa yang terjadi setelah 3 tahun?" yang jujur, blok tiga janji, blok Wakaf Layar, tabel perbandingan dibingkai biaya 3 tahun, FAQ diperbarui. Harga tetap terpusat di `src/lib/paket/config.ts`.

---

## 11. Catatan Lanjutan: Infrastruktur Layanan & Edisi Desktop Berbayar (19 Des 2026, DITUNDA)

> **Status:** catatan diskusi, belum keputusan. Eksekusi bisnis ditunda. Perubahan halaman `/paket` dari §10 **belum di-merge** ke `main`.

### 11.1 Temuan: "Layanan Online 3 Tahun" belum bisa dilayani dalam skala besar

- Arsitektur saat ini: **satu deploy untuk satu masjid**. Akun `owner` dibuat sekali oleh wizard setup, perannya global untuk seluruh server, dan dibatasi `MAKS_MASJID_PER_OWNER = 3` (`src/lib/masjid/batas.ts`).
- Belum ada: pendaftaran owner baru per pelanggan, isolasi antar-pelanggan, kuota per pelanggan, dan penagihan.
- Modal yang sudah ada: data sudah dipisah per `masjidId` (±76 referensi di `src/lib/db/schema.ts`), jadi cloud multi-pelanggan bisa dibangun nanti tanpa perombakan besar.
- **Vercel Hobby melarang pemakaian komersial.** Menjual layanan di atasnya melanggar ketentuan; perlu Vercel Pro atau VPS.
- Model "1 pelanggan = 1 VPS/instans cloud" **ditolak**: terlalu repot dioperasikan (pasang, pantau, update, backup per pelanggan).

### 11.2 Arah yang dipertimbangkan: perangkat all-in-one lokal (model zamzamtv / Jasma)

- Kompetitor menjual **perangkat lokal** (Raspberry Pi / mini-PC / STB) yang sudah berisi aplikasi: colok ke TV, jalan tanpa server pusat. DKM bayar sekali karena memang tidak ada biaya server.
- SiMasjid sudah punya fondasinya: **SiMasjid Desktop** (`desktop/`, Tauri v2 + Next.js standalone + PGlite tertanam + portal LAN untuk Remote HP dan Android TV).
- Yang perlu dikaji bila arah ini dipilih:
  - Varian **headless untuk ARM Linux** (Raspberry Pi / STB): server Node + PGlite tanpa jendela Tauri, auto-start, layar `/tv` di browser kiosk.
  - Akses Remote/admin dari HP: cukup LAN masjid; akses dari luar (opsional) via tunnel, menjadi satu-satunya komponen berlangganan.
  - Update aplikasi di perangkat (mekanisme updater `release-clients-*` sudah ada untuk APK).
  - Backup: flashdisk/auto-backup lokal sudah ada di Desktop.
- Konsekuensi: janji "Layar Tetap Menyala" (§10.4) otomatis terpenuhi karena tidak bergantung server pusat.

### 11.3 Pertanyaan: bisakah edisi Desktop all-in-one dijual tertutup (tidak open source)?

**Secara hukum: bisa.**

- Lisensi repo `MIT`, dan seluruh commit di `rsuregar/simasjid` ditulis oleh pemilik sendiri, sehingga pemilik memegang hak cipta penuh dan bebas merilis edisi tertutup.
- MIT juga mengizinkan turunan tertutup; tidak ada kewajiban membuka kode.

**Batasannya:**

1. **Kode yang sudah dirilis MIT tetap MIT selamanya.** Versi yang sudah publik (termasuk `desktop/` dan rilis `release-desktop-*`) boleh di-fork dan dijual siapa pun. Menutup kode hanya melindungi **kode baru** setelah keputusan.
2. **Bertentangan dengan Prinsip §1.1** ("Open Source Gratis Selamanya") dan rekomendasi §5. Bila edisi tertutup dipilih, §1 dan §5 harus direvisi secara sadar.
3. Dependensi (Next.js, Tauri, PGlite, Drizzle, Better Auth, shadcn) berlisensi permisif (MIT/Apache-2.0), sehingga aman untuk produk tertutup. Wajib menyertakan berkas notice lisensi pihak ketiga di installer.
4. Kode tertutup tetap bisa dibongkar (bundel JS Next.js terbaca). Perlindungan nyata datang dari **aktivasi lisensi, kanal update resmi, garansi perangkat, dan dukungan**, bukan dari menyembunyikan kode.

**Opsi model:**

| Opsi | Cara | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| A. **Open core** (disarankan untuk dikaji) | Inti web/TV tetap MIT di repo publik; edisi "SiMasjid Box/Desktop Pro" (installer all-in-one, aktivasi lisensi, updater, tema/fitur premium) di **repo privat** | Komunitas & kepercayaan tetap; nilai jual jelas | Harus memilah fitur gratis vs berbayar |
| B. **Tutup penuh** versi berikutnya | Repo dijadikan privat atau lisensi diganti (mis. proprietary / source-available seperti FSL/BSL) mulai versi mayor baru | Kendali penuh | Versi MIT lama tetap beredar; kehilangan citra open source |
| C. **Tetap MIT, jual perangkat + layanan** | Kode terbuka, yang dijual perangkat siap pakai, pemasangan, garansi, dukungan | Paling sederhana; sesuai §1.4 | Pesaing bisa menyalin |

### 11.4 Arah yang dipilih: Open Core (inti tetap MIT)

> **Status:** arah yang disepakati pemilik (19 Des 2026). Eksekusi menunggu keputusan model distribusi (11.6 butir 1).

**Pembagian fitur:**

| Lapisan | Repo & lisensi | Isi |
| --- | --- | --- |
| **Inti (gratis)** | `rsuregar/simasjid`, publik, `MIT` | Layar TV & semua tema, jadwal salat & imsakiyah, kas/infak, pengumuman, Remote HP, APK Android TV, self-host via Docker/VPS (dipasang sendiri) |
| **Pro (berbayar)** | Repo privat, proprietary | Installer all-in-one Box/Desktop (colok langsung jalan), aktivasi lisensi & kanal update resmi, akses admin/Remote dari luar Wi-Fi masjid (tunnel), kelola banyak TV/masjid dari satu dasbor, backup terjadwal ke cloud, tema premium, laporan PDF resmi, whitelabel yayasan |

**Prinsip:** yang dijual adalah *kemudahan*, sesuai §1.4. Fitur inti yang dilihat jamaah tidak pernah dikunci.

**Catatan teknis:**

1. `desktop/` saat ini publik dengan MIT. Bila Desktop menjadi bagian Pro, pengembangan berikutnya pindah ke repo privat. Rilis lama tetap MIT.
2. Repo Pro mengambil inti sebagai dependensi (git submodule atau paket privat). Pengembangan inti tetap di repo publik.
3. Repo Pro wajib menyertakan notice lisensi pihak ketiga dan notice MIT milik inti.

**Pengaman jangka panjang:**

- Pasang **CLA** (Contributor License Agreement) di repo publik sejak sekarang, selagi seluruh commit masih milik pemilik. Tanpa CLA, hak menjual atau mengganti lisensi kode kontributor luar menjadi tidak jelas.
- **Pemicu evaluasi ulang:** bila ada pihak yang terbukti menjual ulang inti sebagai box/layanan pesaing, pindahkan inti ke `FSL-1.1-MIT` mulai versi mayor berikutnya. Gratis untuk masjid, larangan penggunaan bersaing, dan setiap versi menjadi MIT setelah 2 tahun.
- Teks lisensi Pro dan CLA ditinjau konsultan hukum sebelum penjualan pertama.

### 11.5 Alternatif lisensi yang dipertimbangkan

| Lisensi | Gratis untuk masjid | Pesaing boleh jual ulang | Tetap "open source" |
| --- | --- | --- | --- |
| MIT (dipilih untuk inti) | Ya | Ya | Ya |
| FSL-1.1-MIT (cadangan) | Ya | Tidak | Tidak (source-available) |
| AGPLv3 + lisensi komersial | Ya | Ya, asal modifikasi dibuka | Ya |
| BSL 1.1 / Elastic License 2.0 | Ya (sesuai izin) | Tidak | Tidak |
| Proprietary penuh | Sesuai aturan pemilik | Tidak | Tidak |

AGPL tidak dipilih karena tidak melarang pesaing menjual box, hanya mewajibkan kode dibuka.

### 11.6 Keputusan yang masih terbuka

1. ~~Model distribusi~~ → diputuskan: server lokal di masjid (§12).
2. ~~Lisensi edisi berbayar~~ → diputuskan: Open Core, inti MIT (11.4).
3. ~~Perangkat keras acuan~~ → diputuskan: mini-PC Intel N100 (§12.2).
4. ~~Nasib `/paket`~~ → ditulis ulang mengikuti §12.4.

---

## 12. Keputusan: Model "Server Masjid Lokal" (19 Des 2026)

> **Status:** diputuskan tim atas mandat pemilik ("serahkan ke tim"). Menggantikan model "Layanan Online 3 tahun" di §10.3–10.5. Harga di §12.3 adalah **draf**; cek ulang HPP sebelum halaman terbit.

### 12.1 Model

Setiap masjid berbayar menjalankan **server SiMasjid di masjid itu sendiri** (mini-PC atau PC sekretariat), memakai SiMasjid Desktop (Tauri + Next.js standalone + PGlite). TV tambahan dan HP pengurus terhubung lewat Wi-Fi masjid.

- **Tidak ada biaya server pusat**, sehingga "bayar sekali" benar-benar tanpa langganan. Ini menjawab psikologi DKM (§10.1) tanpa janji layanan online yang belum siap (§11.1).
- Sama dengan pola zamzamtv/Jasma (perangkat lokal), tetapi isinya manajemen DKM penuh, bukan hanya jam azan.
- Cloud multi-pelanggan **ditunda** sampai jumlah pelanggan membenarkan investasinya.

### 12.2 Perangkat acuan: mini-PC Intel N100

| Kandidat | Harga pasar (Des 2026, marketplace) | Kerja tambahan | Keputusan |
| --- | --- | --- | --- |
| **Mini-PC Intel N100 8GB/256GB** | ±Rp2,1–3 juta | Tidak ada: Desktop Windows/Linux x86 sudah dirilis | **Dipilih** |
| Raspberry Pi 5 4GB (kit lengkap) | ±Rp2,3–2,5 juta (harga naik 2026) | Port headless ARM64, image kiosk | Ditolak: harga setara, kerja lebih banyak |
| STB Android | ±Rp0,3–1 juta | Server tidak bisa berjalan di STB | Hanya sebagai **layar tambahan** (APK TV via LAN) |

### 12.3 Lini paket (draf harga)

| Paket | Isi | Harga | Coret |
| --- | --- | --- | --- |
| **Gratis (Self-Host)** | Kode MIT: Docker/VPS/Vercel atau SiMasjid Desktop dipasang sendiri | Rp0 | — |
| **Desktop Pro** | Dipasang & disetel tim di PC/laptop masjid yang sudah ada, bantuan jarak jauh, update resmi | Rp990.000 | Rp1.490.000 |
| **Box Server Masjid** *(unggulan)* | Mini-PC N100 + SiMasjid terpasang, colok HDMI ke TV, garansi perangkat 1 tahun | Rp3.490.000 | Rp4.290.000 |
| **Layar Tambahan** | STB Android + APK TV, tersambung ke Box lewat Wi-Fi masjid | Rp690.000/layar | — |
| **Paket TV Lengkap** 32" / 43" / 55" | Box + TV baru + bracket + pemasangan | ~~Rp5.990.000 / Rp7.490.000 / Rp10.490.000~~ → lihat §13.2 | — |

Perpanjangan tahunan **dihapus**. Akses dari luar Wi-Fi masjid (tunnel) direncanakan sebagai add-on tahunan opsional, **belum dijual** sampai fiturnya ada.

### 12.4 Perubahan `/paket`

- Hero tetap "Bayar Sekali". Janji: tanpa biaya bulanan, layar tetap jalan tanpa internet, data tersimpan di masjid.
- Bagian "Setelah 3 tahun" diganti **"Kenapa tidak ada biaya bulanan?"**: server ada di masjid, jadi tidak ada sewa server.
- Tidak menjanjikan fitur yang belum ada (akses jarak jauh, aktivasi lisensi): disebut "segera hadir" atau tidak disebut.
- Wakaf Layar tetap.

### 12.5 Backlog teknis sebelum Box dijual

1. **Mode kiosk satu layar:** Desktop saat ini membuka `/tv` fullscreen hanya di monitor ke-2. Box N100 hanya tersambung ke TV, jadi perlu opsi fullscreen di monitor utama + auto-start saat listrik nyala (BIOS "power on AC loss").
2. **Image siap pakai:** OS (Windows 11 atau Linux) + SiMasjid terpasang + auto-login, didokumentasikan sebagai SOP perakitan.
3. **Uji 72 jam nonstop** di N100: RAM, suhu, pemulihan setelah listrik padam.
4. **Repo Pro privat** (§11.4) + aktivasi lisensi: setelah penjualan pertama, bukan prasyarat.
5. **Akses jarak jauh** (tunnel) sebagai add-on: setelah butir 1–3.

---

## 13. Revisi Harga Bundel TV & Paket Masuk "SiMasjid Layar" (19 Des 2026)

> **Status:** disetujui pemilik. Harga tetap draf sampai HPP dicek dengan pemasok.

### 13.1 Temuan harga

Harga TV TCL Google TV di marketplace (Des 2026, listing tak bertanggal): 32" ±Rp1,7–2,8 jt, 43" (V6C/P6K) ±Rp3,35–3,5 jt, 55" (55P6K/55V6C) ±Rp5,25–5,5 jt.

- Harga bundel §12.3 sama dengan Box + TV dibeli terpisah, tanpa potongan bundel. Paket 55" bahkan ±Rp1 jt di atas jumlah keduanya.
- Selisih dengan zamzamtv (Rp3,999 / 5,499 / 8,999 jt) sekitar Rp1,5–2 jt, karena kita butuh mini-PC sebagai server, sedangkan pesaing cukup STB.

### 13.2 Harga bundel baru (modal + margin wajar)

Modal ≈ TV + mini-PC N100 (±Rp2,6 jt) + bracket & pasang (±Rp0,3–0,5 jt).

| Paket | Harga | Coret | Perkiraan margin |
| --- | --- | --- | --- |
| TV 32" | Rp5.490.000 | Rp6.490.000 | ±Rp0,7 jt |
| TV 43" | Rp6.990.000 | Rp8.290.000 | ±Rp0,6 jt |
| TV 55" | Rp9.490.000 | Rp11.290.000 | ±Rp1,1 jt |

Isi paket ditampilkan di halaman: Box Server Masjid dengan SiMasjid terpasang, TV TCL Google TV bergaransi resmi, bracket & pemasangan, data masjid disetel, garansi Box 1 tahun & bantuan WhatsApp.

**Penghematan berikutnya:** uji mini-PC kelas N95/Celeron (±Rp1,5–2 jt) bersama uji 72 jam (§12.5). Bila lolos, harga Box dan semua bundel bisa turun lagi ±Rp0,5–1 jt.

### 13.3 Paket masuk "SiMasjid Layar" (tanpa manajemen kas)

**Masalah:** paket termurah dengan server (Desktop Pro Rp990rb) masih butuh PC menyala terus. Pesaing menjual stick Rp1,1 jt dan lisensi Rp499rb tanpa server.

**Solusi:** aplikasi TV berjalan **mandiri** di Android TV/stick, tanpa server.

| Paket | Isi | Harga | Coret |
| --- | --- | --- | --- |
| Layar (Aplikasi) | Untuk Android/Google TV yang sudah ada | Rp490.000 | Rp990.000 |
| Layar + Stick | Stick Android terpasang & disetel | ~~Rp990.000~~ Rp1.190.000 (§13.5) | Rp1.690.000 |

- **Fitur:** jadwal salat Kemenag dihitung di perangkat (tanpa internet, tanpa batas cache), hitung mundur azan/iqamah, mode Jumat & Ramadan/imsakiyah, pengumuman, teks berjalan, agenda & kajian, petugas Jumat, poster, murottal, semua tema, diatur dari HP lewat Wi-Fi masjid.
- **Tidak termasuk:** kas, infak/QRIS dengan progres donasi, ZISWAF, inventaris, booking ruangan, multi-masjid.
- **Jalur naik kelas:** masjid membeli Box Server kapan saja; stick yang sama disambungkan ke Box sebagai layar.
- **Tangga harga:** Layar Rp490rb → Layar + Stick Rp990rb → Desktop Pro Rp990rb → Box Rp3,49 jt → TV Lengkap. Paket masuk setara/lebih murah dari pesaing; lebih mahal hanya bila masjid butuh kas.
- Di `/paket` ditampilkan **"Segera Hadir"** dengan tombol **Daftar Antrean**, bukan tombol pesan.

### 13.4 Backlog teknis "Mode Mandiri" aplikasi TV

1. Hitung jadwal salat di perangkat dengan parameter Kemenag (Subuh 20°, Isya 18°, ihtiyat). Uji akurasi: selisih ≤ 1 menit terhadap data Kemenag (equran.id) untuk beberapa kota di berbagai zona waktu dan lintang.
2. Penyimpanan pengaturan & konten di perangkat; aplikasi tidak menunggu server.
3. Pengelolaan dari HP lewat Wi-Fi: jalur LAN Direct sudah ada untuk murottal, volume, pengumuman, tema; tambah agenda, poster, petugas Jumat, pengaturan masjid & iqamah.
4. Aktivasi lisensi (edisi Pro, §11.4).
5. Mode beralih: stick mandiri → layar yang tersambung ke Box Server.

**Urutan:** Mode Box (§12.5) → Mode Mandiri → uji akurasi jadwal → buka penjualan paket Layar.

### 13.5 Pembanding Jasma Digital & penyesuaian (19 Des 2026, disetujui pemilik)

Sumber: jasmadigital.com/harga (halaman bertanggal 16 Agustus 2018, harga bisa sudah berubah). Semua sekali bayar, tanpa langganan.

| Paket Jasma | Harga | Catatan |
| --- | --- | --- |
| Standart (perangkat mini + software) | Rp2.500.000 | Jadwal dari koordinat GPS, kalender Masehi/Hijriah, hitung mundur azan/iqamah, teks berjalan, 2 tata letak |
| PRO (perangkat + software) | Rp2.900.000 | + pengumuman terjadwal & info layar penuh |
| Software Standart / PRO saja | Rp1.500.000 / Rp1.900.000 | Dikirim di kartu MMC 16GB |

- Diatur dari HP Android **langsung ke perangkat, tanpa internet dan tanpa Wi-Fi**.
- Tidak ada kas/keuangan. Garansi perangkat **1 bulan**, software 1 tahun. Diskon reseller 5–15%.

**Keputusan:**

1. **Layar + Stick naik ke Rp1.190.000** (coret Rp1.690.000). Masih jauh di bawah Jasma (Rp2,5 jt), sedikit di atas stick zamzamtv (Rp1,1 jt), dengan fitur lebih banyak. Layar (aplikasi) tetap Rp490.000 sebagai pancingan.
2. **Box Server Rp3,49 jt kini wajar**: hanya ±Rp0,6 jt di atas Jasma PRO, tetapi termasuk kas, infak, QRIS, Remote HP dan garansi 1 tahun.
3. **Garansi perangkat 1 tahun ditonjolkan** di `/paket` (baris hero & tabel perbandingan "umumnya 1 bulan"), tanpa menyebut nama pesaing.
4. **Backlog Mode Mandiri butir 6 — mode hotspot:** stick/TV membuat hotspot sendiri sehingga HP pengurus bisa mengatur tanpa Wi-Fi masjid (banyak mushola tak punya Wi-Fi). Di `/paket` disebut "sedang disiapkan".
5. Pertimbangkan program reseller/mitra (diskon 5–15%) setelah penjualan pertama.
