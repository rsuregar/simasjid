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
