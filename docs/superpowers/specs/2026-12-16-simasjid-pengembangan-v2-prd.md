# PRD Pengembangan Fase 2 (v2.0) — Ekspansi Manajemen Takmir SiMasjid

| Atribut | Nilai |
|---|---|
| **Nama Dokumen** | PRD Pengembangan Fase 2 (v2.0) — Inventaris, ZISWAF & Kurban, Petugas Harian & DKM, dan Program Donasi |
| **Status** | Draft v1.0 |
| **Tanggal** | 16 Desember 2026 |
| **Lisensi** | MIT (Open Source, selaras dengan repositori inti SiMasjid) |
| **PRD Inti (v1)** | [`2026-12-11-simasjid-design.md`](./2026-12-11-simasjid-design.md) (M1–M5, selesai) |
| **PRD Klien TV & Remote** | [`2026-12-16-simasjid-android-tv-remote-prd.md`](./2026-12-16-simasjid-android-tv-remote-prd.md) (v0.1.0, rilis) |
| **Stack Teknis** | Next.js 16 (App Router) · React 19 · Drizzle ORM + PostgreSQL (Neon / Mandiri) · Better Auth (Multi-Masjid) · shadcn/ui (*Pualam & Zaitun*) · Vercel Hobby / Docker Standalone |

---

## 1. Ringkasan Eksekutif

Setelah seluruh fondasi **SiMasjid v1** tuntas — meliputi layar TV 24/7, murottal ayat sinkron, sorotan kas layar penuh, pencatatan kas *immutable*, multi-masjid (`owner` hingga 3 masjid + isolasi `admin` per masjid), aplikasi Android TV & Remote (`v0.1.0`), serta opsi deploy **Vercel** maupun **Standalone** — pengurus masjid (DKM/Takmir) masih mengelola empat proses operasional penting secara terpisah di buku tulis, spreadsheet, atau grup WhatsApp:

1. **Modul M6 — Inventaris & Aset Masjid:** pencatatan aset fisik & wakaf barang, peminjaman/pengembalian, jadwal perawatan berkala, pengingat jatuh tempo di Beranda Admin, dan ekspor CSV.
2. **Modul M7 — Zakat, Infak Khusus & Kurban (ZISWAF / Musiman):** pencatatan Zakat Fitrah/Mal/Fidyah, distribusi mustahik (8 asnaf), pendaftaran shohibul qurban (termasuk patungan sapi 7 orang) & distribusi daging, serta ringkasan agregat non-PII untuk layar TV Ramadan/Idul Adha.
3. **Modul M8 — Petugas Harian, Piket Marbot & Direktori DKM:** jadwal Imam Rawatib & Muadzin harian (tampil di TV & portal publik), jadwal piket kebersihan marbot internal, serta direktori struktur pengurus DKM di portal publik `/m/[slug]`.
4. **Modul M9 — Program Donasi & Progres Target Pembangunan:** penggalangan dana terukur (mis. renovasi tempat wudhu/atap) yang terhubung langsung ke `kas_pos` (angka terkumpul otomatis dari transaksi kas *immutable*) dan tampil sebagai kartu progres + QRIS di layar TV (karousel maupun sorotan penuh) dan portal publik.

Keempat modul dirancang **100% terisolasi per masjid (`masjid_id`)**, menjaga prinsip **zero-PII di layar TV & portal publik**, mempertahankan **auditabilitas transaksi keuangan (*append-only / void-only*)**, dan tetap nyaman berjalan di batas gratis **Vercel Hobby + Neon Free** maupun **Standalone Docker/VPS**.

---

## 2. Pernyataan Masalah

Berdasarkan pola operasional DKM/Takmir di Indonesia:

1. **Aset & Barang Wakaf Tidak Terlacak:** Barang masjid (AC, sound system, mikrofon, karpet, tenda, keranda jenazah, proyektor) sering rusak tanpa jadwal servis rutin, hilang saat dipinjam warga tanpa catatan pengembalian, atau tidak memiliki bukti daftar aset saat serah-terima kepengurusan DKM.
2. **Beban Pencatatan Musiman (Ramadan & Idul Adha):** Panitia Zakat dan Panitia Kurban setiap tahun membuat spreadsheet dadakan yang rawan salah hitung (konversi jiwa → kg beras/rupiah, pembagian kelompok sapi 7 orang, status lunas, distribusi mustahik) dan tidak bisa langsung menampilkan rekap transparan di layar TV masjid.
3. **Jadwal Operasional Harian Terbatas pada Salat Jumat:** SiMasjid v1 baru mengelola *Petugas Jumat* (Khatib, Imam, Muadzin). Masjid yang memiliki jadwal giliran Imam Rawatib 5 waktu, Muadzin harian, dan piket marbot masih menempel kertas di papan pengumuman; jamaah baru juga sulit mengetahui struktur pengurus DKM resmi di portal masjid.
4. **Penggalangan Dana Pembangunan Kurang Terukur di Layar TV:** Masjid yang sedang merenovasi bangunan/fasilitas ingin menunjukkan progres dana terkumpul terhadap target secara jujur dan real-time (tersinkron dari kas) berdampingan dengan QRIS, agar jamaah terdorong berinfak tanpa pengurus perlu mengganti gambar poster secara manual setiap minggu.

---

## 3. Target Pengguna & Persona

| Persona | Peran di SiMasjid | Kebutuhan Utama di Fase 2 | Modul Utama |
|---|---|---|---|
| **Ketua DKM / Admin Takmir** | `admin` / `owner` | Melihat ringkasan kesehatan aset, jadwal servis, kepengurusan DKM, serta memantau progres zakat, kurban, dan program pembangunan di semua masjid miliknya | M6, M7, M8, M9 |
| **Sie Sarpras / Perlengkapan** | `editor` / `admin` | Mendata barang baru/wakaf beserta foto, mencatat peminjaman barang warga & pengembaliannya, serta mencatat jadwal cuci AC / servis sound system | M6 |
| **Bendahara / Panitia ZISWAF & Kurban** | `bendahara` / `admin` | Mencatat penerimaan zakat fitrah/mal, mustahik, pendaftaran & pelunasan shohibul qurban, serta mengelola target & pos kas program pembangunan | M7, M9 |
| **Sie Ibadah / Sekretaris DKM** | `editor` / `admin` | Menyusun jadwal Imam Rawatib & Muadzin harian, jadwal piket kebersihan marbot, serta memperbarui struktur pengurus DKM | M8 |
| **Jamaah Masjid** | Publik (`/tv`, `/m/[slug]`) | Melihat petugas salat hari ini, progres pembangunan + QRIS, rekap zakat/kurban (tanpa nama pribadi), dan struktur resmi pengurus DKM | TV & Portal Publik |

---

## 4. Konteks Strategis & Prinsip Arsitektur

### 4.1 Prinsip Inti (Tidak Boleh Dilanggar)
1. **Isolasi Multi-Masjid Wajib:** Setiap tabel baru WAJIB memiliki kolom `masjid_id integer NOT NULL REFERENCES masjid(id) ON DELETE CASCADE` dengan indeks komposit `(masjid_id, ...)`. Semua kueri baca/tulis/ekspor wajib menyaring `masjidId` dari konteks sesi (`wajibPeran` / `bacaKonteksAdmin`).
2. **Privasi Jamaah Ketat (Zero-PII di Publik & TV):**
   - Nama/nomor HP peminjam barang (M6), nama/alamat muzakki & mustahik (M7), nama/nomor HP shohibul qurban (M7), dan catatan piket marbot (M8) **TIDAK PERNAH** dikirim ke `/api/tv`, `/m/[slug]`, atau endpoint publik mana pun.
   - Layar TV & portal publik hanya menerima **angka agregat** (mis. total zakat terkumpul, jumlah sapi/kambing kurban, total paket tersalurkan, progres Rp program pembangunan) atau informasi organisasi resmi yang memang ditandai `tampil_publik = true`.
3. **Integritas Keuangan (*Immutable / Void-Only*):** Pencatatan zakat (M7) dan pembayaran kurban (M7) mengikuti pola Kas v1 — tidak ada hard-delete; koreksi dilakukan dengan status `dibatalkan` + `alasan_batal` + `dibatalkan_oleh` + `dibatalkan_pada`.
4. **Efisiensi Kuota Vercel Hobby & Neon Free:** Tidak ada polling baru dari layar TV. Semua data TV dari M7/M8/M9 disisipkan sebagai field opsional ringkas pada `TvSnapshot` (`/api/tv`) yang di-cache CDN dan hanya disegarkan lewat `segarkanTv(masjidId)` saat pengurus menyimpan perubahan.
5. **Kompatibel Vercel & Standalone:** Semua unggahan foto (aset inventaris, foto pengurus DKM, QRIS program) memakai `simpanBerkasUpload` (`src/lib/upload/server.ts`) sehingga otomatis ke **Vercel Blob** (bila `BLOB_READ_WRITE_TOKEN` ada) atau **disk lokal `UPLOAD_DIR`** (Standalone/Docker).
6. **Ekspor CSV Aman:** Seluruh ekspor CSV memakai utilitas `buatCsv` (`src/lib/kas/csv.ts`) yang sudah melindungi dari *CSV formula injection* (`=`, `+`, `-`, `@`).

---

## 5. Rincian Spesifikasi per Modul

### 5.1 Modul M6 — Inventaris & Aset Masjid

#### Fitur Utama
1. **Katalog Aset & Barang (`/admin/inventaris`, Tab *Daftar Aset*):**
   - Atribut barang:
     - `kode` (opsional/auto-generate per masjid, mis. `INV-001`, unik per `masjid_id`),
     - `nama` (wajib, maks. 120 karakter),
     - `kategori`: `elektronik`, `pendingin`, `karpet_ibadah`, `jenazah`, `mushaf_buku`, `kebersihan`, `perabot`, `lainnya`,
     - `jumlah` (integer ≥ 1), `satuan` (default `'unit'`, mis. `unit`, `buah`, `set`, `lembar`),
     - `kondisi`: `baik`, `perlu_perbaikan`, `rusak`, `hilang`,
     - `lokasi` (mis. `Ruang Utama`, `Serambi Utara`, `Gudang`, `Tempat Wudhu`),
     - `sumber`: `kas`, `wakaf`, `hibah`, `lainnya`,
     - `tanggal_perolehan` (opsional, `YYYY-MM-DD`),
     - `nilai_estimasi` (bigint rupiah opsional, untuk rekap nilai aset),
     - `foto_url` (opsional, kategori upload baru `'inventaris'`, maks. 1 MB WebP/JPG/PNG),
     - `catatan` (opsional),
     - `diarsipkan_pada` (soft-archive agar histori peminjaman & servis tetap utuh).
   - Filter cepat: pencarian nama/kode, filter kategori, filter kondisi, filter lokasi, serta kartu KPI ringkas (**Total Jenis/Unit**, **Kondisi Baik**, **Perlu Perbaikan/Rusak**, **Sedang Dipinjam**, **Total Estimasi Nilai**).
   - **Ekspor CSV:** `GET /admin/inventaris/ekspor` (`inventaris-<slug>-YYYY-MM-DD.csv`).

2. **Peminjaman & Pengembalian Barang (Tab *Peminjaman*):**
   - Catat peminjaman terhadap barang yang tersedia:
     - Validasi stok tersedia di server: `jumlah_tersedia = barang.jumlah - sum(pinjaman aktif.jumlah)`. Peminjaman ditolak jika melebihi stok tersedia atau kondisi barang `rusak`/`hilang`.
     - Atribut: `barang_id`, `peminjam_nama`, `peminjam_kontak` (opsional), `jumlah`, `tanggal_pinjam`, `jatuh_tempo_kembali` (opsional), `keperluan`, `status` (`dipinjam` | `kembali` | `batal`), `dikembalikan_pada`, `kondisi_kembali`, `catatan_kembali`, `dicatat_oleh`.
   - Aksi 1-klik **Tandai Dikembalikan** (memilih kondisi saat kembali; bila berubah ke `perlu_perbaikan`/`rusak`, tawarkan update kondisi barang sekaligus).
   - Status visual **Terlambat** otomatis dihitung jika `status = 'dipinjam'` dan `jatuh_tempo_kembali < hariIni`.

3. **Riwayat & Jadwal Perawatan / Servis (Tab *Perawatan*):**
   - Catat log perawatan berkala per barang (mis. cuci AC ruang utama, cek amplifier, laundry karpet):
     - Atribut: `barang_id`, `judul` (mis. `Cuci 6 unit AC`), `tanggal_servis`, `jadwal_berikutnya` (opsional, `YYYY-MM-DD`), `biaya` (bigint opsional), `pelaksana` (teknisi/vendor opsional), `catatan`, `dicatat_oleh`.
   - **Integrasi Peringatan Beranda Admin (`src/lib/admin/peringatan.ts`):**
     - Kode peringatan baru `'inventaris-pinjaman-terlambat'`: muncul jika ada peminjaman melewati `jatuh_tempo_kembali`.
     - Kode peringatan baru `'inventaris-servis-jatuh-tempo'`: muncul jika ada `jadwal_berikutnya <= hariIni + 7 hari` yang belum dicatat servis barunya.

#### Hak Akses & Rute
- **Rute Admin:** `/admin/inventaris`, `/admin/inventaris/ekspor` (grup menu sidebar baru: **Operasional** atau di bawah **Keuangan & Aset**).
- **RBAC:** `admin`, `editor` (dan `owner`). `bendahara` tidak mengakses ubah/hapus inventaris.
- **Upload API:** Tambah `'inventaris'` ke `KATEGORI_UPLOAD` (`max 1 MB`, izin `['admin', 'editor']`).

#### Kriteria Penerimaan (Acceptance Criteria M6)
- [ ] Admin/Editor dapat menambah, mengubah, mengarsipkan barang inventaris dengan foto (lokal maupun Vercel Blob) dan terisolasi per `masjidId`.
- [ ] Peminjaman memvalidasi stok tersedia secara atomik (mencegah over-borrow) dan menandai pinjaman lewat tempo sebagai terlambat.
- [ ] Pengembalian mengembalikan kuota stok dan mencatat kondisi akhir.
- [ ] Jadwal perawatan berkala memunculkan peringatan di `/admin` dalam 7 hari sebelum jatuh tempo.
- [ ] Ekspor CSV bebas dari *formula injection* dan hanya mencakup masjid aktif.

---

### 5.2 Modul M7 — Zakat, Infak Khusus & Kurban (ZISWAF / Musiman)

#### Fitur Utama
1. **Zakat Fitrah, Zakat Mal & Fidyah (`/admin/ziswaf`, Tab *Zakat*):**
   - **Periode Zakat (`zakat_periode`):** per tahun (mis. `Ramadan 1448 H`), menyimpan nilai acuan bawaan masjid: `standar_beras_kg` (default `2.5` atau `2.7` / `3.0` kg per jiwa) dan `standar_uang_rp` (mis. `45000` per jiwa), plus sakelar `tampil_di_tv`.
   - **Penerimaan Zakat (`zakat_terima` — *void-only*):**
     - `periode_id`, `jenis` (`fitrah` | `mal` | `fidyah` | `infak_ramadan`), `bentuk` (`beras` | `uang`), `nama_muzakki`, `jumlah_jiwa` (untuk fitrah/fidyah; otomatis hitung saran jumlah beras/uang), `berat_beras_gram` (integer gram agar presisi tanpa galat floating-point!), `nominal_rp` (bigint), `tanggal`, `catatan`, `dicatat_oleh`, `dibatalkan_pada`, `alasan_batal`.
   - **Penyaluran Mustahik (`zakat_salur` — *void-only*):**
     - `periode_id`, `nama_mustahik`, `asnaf` (`fakir` | `miskin` | `amil` | `muallaf` | `riqab` | `gharimin` | `fisabilillah` | `ibnu_sabil`), `berat_beras_gram`, `nominal_rp`, `tanggal`, `status` (`terjadwal` | `tersalurkan` | `batal`), `catatan`.
   - **Rekap Otomatis & Ekspor CSV:** Total jiwa, total beras (kg), total uang (Rp), total tersalurkan per asnaf, sisa belum tersalurkan, serta ekspor CSV penerimaan & penyaluran.

2. **Kurban Idul Adha (`/admin/ziswaf`, Tab *Kurban*):**
   - **Periode Kurban (`kurban_periode`):** per tahun (mis. `Idul Adha 1448 H`), harga acuan patungan sapi & kambing, sakelar `tampil_di_tv`.
   - **Hewan & Kelompok Patungan (`kurban_hewan`):**
     - `periode_id`, `kode_hewan` (mis. `SAPI-01`, `KMB-01`), `jenis` (`sapi` | `kerbau` | `kambing` | `domba`), `kapasitas_peserta` (`7` untuk sapi/kerbau, `1` untuk kambing/domba), `harga_estimasi_rp`, `status` (`terbuka` | `penuh` | `disembelih` | `selesai`), `catatan`.
   - **Peserta / Shohibul Qurban (`kurban_peserta` — *void-only*):**
     - `hewan_id`, `nama_peserta`, `atas_nama` (bila berbeda dari pendaftar), `kontak` (opsional), `nominal_rp`, `status_bayar` (`belum_lunas` | `lunas` | `batal`), `tanggal_daftar`, `lunas_pada`.
     - Validasi server: jumlah peserta aktif pada 1 hewan tidak boleh melebihi `kapasitas_peserta` (menggunakan transaksi / kunci agar tidak melebihi 7 orang untuk sapi).
   - **Rekap Distribusi Daging (`kurban_distribusi`):**
     - Mencatat kelompok penerima (mis. `Warga RT 01`, `Shohibul Qurban`, `Panti Asuhan`), jumlah paket/kupon, estimasi berat per paket, dan status terkirim.

3. **Integrasi Layar TV & Portal Publik (Zero-PII):**
   - Bila `periode.tampil_di_tv = true` dan periode sedang aktif:
     - **Slide TV Zakat:** menampilkan *Total Beras Terkumpul (kg)*, *Total Zakat Uang (Rp)*, *Total Jiwa/Muzakki*, dan *Tersalurkan* — **tanpa nama siapa pun**.
     - **Slide TV Kurban:** menampilkan *Total Sapi & Kambing Terdaftar* + *Slot Patungan Tersedia* (jika masih dibuka) agar jamaah bisa mendaftar — **tanpa nama shohibul qurban**.

#### Hak Akses & Rute
- **Rute Admin:** `/admin/ziswaf`, `/admin/ziswaf/ekspor`
- **RBAC:** `admin`, `bendahara` (dan `owner`).

#### Kriteria Penerimaan (Acceptance Criteria M7)
- [ ] Panitia dapat membuat periode Zakat/Kurban dan mencatat penerimaan dengan perhitungan gram beras (integer) & rupiah yang presisi.
- [ ] Transaksi zakat & peserta kurban tidak bisa dihapus permanen (hanya batal beralasan).
- [ ] Pendaftaran patungan sapi menegakkan batas maksimal 7 peserta aktif secara aman dari race condition.
- [ ] Slide TV dan portal publik hanya menampilkan rekap agregat tanpa membocorkan nama/kontak muzakki, mustahik, atau shohibul qurban.

---

### 5.3 Modul M8 — Petugas Harian, Piket Marbot & Direktori DKM

#### Fitur Utama
1. **Jadwal Imam Rawatib & Muadzin Harian (`/admin/petugas`, Tab baru *Jadwal Harian*):**
   - **Pola Mingguan (`petugas_harian_pola`):** pemetaan `(hari: 0..6, waktu: subuh|dzuhur|ashar|maghrib|isya)` → `imam`, `muadzin`. Pengurus cukup mengisi sekali untuk rutinitas mingguan!
   - **Override Tanggal Spesifik (`petugas_harian_khusus`):** mengganti imam/muadzin untuk tanggal & waktu tertentu (mis. Imam tamu atau hari raya) tanpa mengubah pola mingguan.
   - **Integrasi Layar TV & Portal Publik:**
     - Sakelar per masjid `tampilkan_petugas_harian_tv` (default `false` sampai diisi): menambahkan slide **Petugas Salat Hari Ini** di `PanelInfo` (menampilkan Imam & Muadzin 5 waktu hari ini, menyorot waktu salat berikutnya!).
     - Tampil di portal publik `/m/[slug]` di samping jadwal salat hari ini.

2. **Jadwal Piket Kebersihan / Marbot (`/admin/petugas`, Tab *Piket Marbot*):**
   - **Jadwal Piket (`piket_marbot`):** nama marbot/petugas, hari/shift, area tugas (mis. *Ruang Utama, Tempat Wudhu, Halaman, Sound System*), catatan, aktif/nonaktif.
   - **Log Checklist Harian (`piket_log`):** catatan selesai harian oleh marbot/pengurus (privat internal admin, tidak pernah tampil di TV atau publik).

3. **Struktur & Direktori Pengurus DKM (`/admin/pengaturan` atau `/admin/dkm`):**
   - Tabel `pengurus_dkm`: `nama`, `jabatan` (mis. *Ketua DKM*, *Sekretaris*, *Bendahara*, *Sie Ibadah*, *Sie Sarpras*), `bidang`, `periode` (mis. *2025–2028*), `foto_url` (opsional, kategori upload `'dkm'`), `urutan`, `tampil_publik` (default `true`).
   - Tampil sebagai bagian **Struktur Pengurus DKM** di portal publik `/m/[slug]` bila minimal ada 1 pengurus aktif dengan `tampil_publik = true`.

#### Hak Akses & Rute
- **Rute Admin:** Tab tambahan di `/admin/petugas` + tab/halaman `/admin/dkm` (atau bagian khusus di `/admin/pengaturan`).
- **RBAC:** `admin`, `editor` (dan `owner`).

#### Kriteria Penerimaan (Acceptance Criteria M8)
- [ ] Pola mingguan Imam & Muadzin harian otomatis dipetakan ke hari berjalan di zona waktu masjid, dan override tanggal spesifik menimpa pola pada slot tersebut saja.
- [ ] Slide TV *Petugas Salat Hari Ini* menyorot waktu salat berikutnya dan hanya muncul bila aktif & terisi.
- [ ] Piket marbot tidak pernah bocor ke endpoint `/api/tv` maupun `/m/[slug]`.
- [ ] Struktur Pengurus DKM tampil rapi di portal publik `/m/[slug]` sesuai `urutan`.

---

### 5.4 Modul M9 — Program Donasi & Progres Target Pembangunan

#### Fitur Utama
1. **Manajemen Program Donasi (`/admin/donasi`):**
   - Tabel `program_donasi`:
     - `slug` (unik per `masjid_id`), `judul` (mis. *Renovasi Tempat Wudhu & Toilet*), `deskripsi` (ringkas untuk TV & portal),
     - `target_rp` (bigint > 0),
     - `dana_awal_rp` (bigint ≥ 0, untuk dana yang terkumpul sebelum memakai SiMasjid),
     - `kas_pos_id` (opsional, `REFERENCES kas_pos(id)`): **sumber kebenaran otomatis!** Jika ditautkan ke suatu pos kas (mis. pos *"Dana Pembangunan"*), maka:
       `terkumpul_rp = dana_awal_rp + sum(kas_transaksi aktif jenis='masuk' pada kas_pos_id dalam rentang program)` (atau saldo akhir pos — dapat dipilih mode hitung `total_masuk` vs `saldo_pos`).
     - `qris_url` (opsional, kategori upload `'qris'`; bila kosong otomatis memakai QRIS utama masjid bila aktif), `qris_penerima`, `qris_ajakan`,
     - `mulai_tanggal`, `target_tanggal` (opsional),
     - `status`: `aktif` | `tercapai` | `arsip`,
     - `tampil_di_tv` (boolean, default `true`),
     - `sorot_tv` (boolean, default `false` — ikut layar penuh sorotan bergantian!).
   - Pengurus tidak perlu memasukkan angka terkumpul secara manual dua kali karena otomatis terhitung dari transaksi Kas (M4) yang sudah teraudit!

2. **Tampilan Layar TV (`/tv`) & Portal Publik (`/m/[slug]`):**
   - **Slide `PanelInfo` (`/tv`):** Kartu *Program Pembangunan / Donasi* menampilkan judul program, nominal terkumpul vs target (`Rp 45.000.000 / Rp 100.000.000`), persentase (`45%`), bilah progres emas yang tebal & mudah terbaca dari jarak 10 meter, serta QRIS mini di sampingnya.
   - **Mode Layar Penuh `DonasiSorotan` (opsional via `sorot_tv`):** Bergantian dalam siklus `daftarSorotan` bersama `PosterSorotan` dan `KasSorotan` (memakai `IndikatorSorotan` yang sama, tanpa memutus audio murottal!).
   - **Portal Publik (`/m/[slug]`):** Menampilkan kartu program aktif dengan progress bar, deskripsi, dan tombol lihat/unduh QRIS infak.

#### Hak Akses & Rute
- **Rute Admin:** `/admin/donasi`
- **RBAC:** `admin`, `bendahara` (dan `owner`) untuk buat/ubah program & tautan `kas_pos`; `editor` dapat mengatur urutan/sakelar `tampil_di_tv` & `sorot_tv`.

#### Kriteria Penerimaan (Acceptance Criteria M9)
- [ ] Program donasi yang ditautkan ke `kas_pos` otomatis memperbarui angka terkumpul dan memicu `segarkanTv(masjidId)` setiap kali transaksi kas baru dicatat/dibatalkan pada pos tersebut.
- [ ] Progress bar di layar TV dan portal publik membatasi visualisasi maksimal 100% sambil tetap menampilkan nominal aktual bila melebihi target (`> 100%`).
- [ ] Mode `DonasiSorotan` layar penuh bergantian mulus dengan `PosterSorotan` dan `KasSorotan` tanpa menjeda murottal.

---

## 6. Rancangan Skema Database (Ringkasan Migrasi Additive)

Semua migrasi bersifat **additive** (`CREATE TABLE` / `ADD COLUMN IF NOT EXISTS` dengan default aman) agar upgrade dari SiMasjid v1 (Vercel maupun Standalone) berjalan tanpa *downtime*:

| Migrasi | Modul | Tabel / Kolom Baru |
|---|---|---|
| `0011_inventaris.sql` | M6 | `inventaris_barang`, `inventaris_peminjaman`, `inventaris_perawatan` |
| `0012_ziswaf_kurban.sql` | M7 | `zakat_periode`, `zakat_terima`, `zakat_salur`, `kurban_periode`, `kurban_hewan`, `kurban_peserta`, `kurban_distribusi` |
| `0013_petugas_harian_dkm.sql` | M8 | `petugas_harian_pola`, `petugas_harian_khusus`, `piket_marbot`, `piket_log`, `pengurus_dkm`, `masjid.tampilkan_petugas_harian_tv` |
| `0014_program_donasi.sql` | M9 | `program_donasi` |

> **Catatan keamanan skema:** Semua kolom nominal rupiah memakai `bigint({ mode: 'number' })`, semua berat beras memakai `integer` dalam **gram** (bukan `float`), dan seluruh tabel memiliki foreign key `masjid_id` dengan indeks `(masjid_id, ...)` untuk performa kueri multi-masjid.

---

## 7. Metrik Keberhasilan

| Dimensi | Metrik | Target |
|---|---|---|
| **Keandalan & Isolasi** | Kebocoran data lintas masjid atau PII di endpoint publik/TV | **0 kasus** (diverifikasi unit & integration test per modul) |
| **Efisiensi Kuota** | Penambahan panggilan DB per menit dari layar TV saat semua modul M6–M9 aktif | **0 query tambahan** (semua lewat snapshot `/api/tv` ter-cache CDN) |
| **Kualitas Kode & Aksesibilitas** | Unit/integration test, `typecheck`, `lint`, audit axe-core WCAG 2.2 AA pada halaman admin & publik baru | **100% lulus, 0 pelanggaran serius/kritis** |
| **Adopsi Operasional** | Waktu catat barang/pinjaman/zakat/peserta kurban oleh pengurus non-teknis di HP/laptop | **≤ 30 detik** per entri |

---

## 8. Di Luar Cakupan (Out of Scope Fase 2)

Hal-hal berikut **sengaja tidak dibangun** pada Fase 2 agar aplikasi tetap ringan, gratis dioperasikan, dan fokus pada kebutuhan inti DKM:

1. **Payment Gateway Otomatis (Midtrans / Xendit / Virtual Account):** SiMasjid tetap memakai QRIS statis milik masjid + pencatatan kas manual oleh bendahara agar bebas biaya transaksi, bebas KYC pihak ketiga, dan tetap murni open-source.
2. **Notifikasi WhatsApp Blast / SMS Gateway Berbayar:** Pengingat servis & pinjaman jatuh tempo cukup tampil di Beranda Admin (dan ke depan bisa diekspor/salin pesan teks siap tempel ke grup WA pengurus).
3. **Akuntansi Double-Entry / Jurnal Umum Perusahaan (PSAK 45 penuh):** Pencatatan keuangan tetap memakai sistem kas sederhana berbasis Pos + Kategori yang mudah dipahami bendahara masjid.
4. **Aplikasi Native Mobile Baru di Luar TV & Remote:** Pengurus mengakses M6–M9 lewat dashboard web admin responsif (`/admin/...`) yang sudah mobile-friendly.

---

## 9. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Ukuran payload `/api/tv` membengkak** karena banyak slide baru (Zakat, Kurban, Petugas Harian, Donasi) | TV STB RAM kecil lambat / melampaui kuota transfer | Setiap modul hanya menyertakan ringkasan ringkas (< 1 KB JSON) dan hanya dikirim bila sakelar `tampil_di_tv` aktif. |
| **Salah hitung beras zakat (desimal float)** | Selisih laporan panitia zakat | Simpan berat beras dalam satuan **gram (`integer`)** di database; format ke `kg` hanya di lapisan tampilan. |
| **Over-booking slot patungan sapi (> 7 orang) atau stok pinjaman negatif** | Konflik data di lapangan | Validasi dilakukan di dalam transaksi PostgreSQL dengan kunci baris (`SELECT ... FOR UPDATE`) atau *advisory lock* per masjid/item. |
| **Menu sidebar Admin makin padat** | Navigasi pengurus membingungkan | Kelompokkan sidebar secara konsisten: *Ringkasan*, *Layar & Konten TV*, *Operasional & Aset* (Inventaris, ZISWAF & Kurban, Program Donasi), *Keuangan* (Kas, QRIS), dan *Sistem*. |

---

## 10. Urutan Implementasi (Roadmap Milestone)

Urutan eksekusi disusun dari nilai guna harian tertinggi ke fitur musiman, masing-masing dikirim dalam **1 PR terpisah & terverifikasi penuh**:

| Urutan | Milestone | Lingkup Utama | Estimasi Kompleksitas |
|---|---|---|---|
| **1** | **M6 — Inventaris & Aset Masjid** | Schema `0011`, katalog aset + foto, peminjaman & pengembalian, perawatan berkala, peringatan Beranda Admin, ekspor CSV | Sedang |
| **2** | **M9 — Program Donasi & Progres Target** | Schema `0014`, tautan otomatis ke `kas_pos`, kartu progres TV + mode layar penuh `DonasiSorotan`, portal publik `/m/[slug]` | Ringan–Sedang |
| **3** | **M8 — Petugas Harian, Piket Marbot & Direktori DKM** | Schema `0013`, pola mingguan + override Imam/Muadzin, slide TV Petugas Hari Ini, piket marbot internal, struktur DKM publik | Sedang |
| **4** | **M7 — Zakat, Infak Khusus & Kurban (ZISWAF)** | Schema `0012`, penerimaan & penyaluran zakat (*void-only*, presisi gram), hewan & patungan kurban maks. 7 peserta, distribusi daging, slide TV agregat non-PII, ekspor CSV | Sedang–Besar |

> *Catatan urutan:* M9 ditempatkan tepat setelah M6 karena langsung memanfaatkan infrastruktur `kas_pos` & `daftarSorotan` yang sudah ada dan memberi dampak visual instan di layar TV masjid, lalu disusul M8 dan M7.

---

## 11. Pertanyaan Terbuka (Keputusan Sebelum Eksekusi M6–M9)

1. **Akses publik ringkasan aset wakaf (M6):** Apakah daftar barang berstatus `sumber = 'wakaf'` perlu opsi tampil di portal publik `/m/[slug]` (hanya nama, jumlah, kondisi — tanpa nilai & peminjam), atau seluruh Inventaris cukup internal Admin saja? *(Bawaan disarankan: internal Admin dulu, opsi publik menyusul bila diminta).*
2. **Integrasi biaya servis inventaris ke Kas (M6):** Saat mencatat biaya perawatan/servis di Inventaris, apakah cukup tercatat sebagai info riwayat servis saja, atau perlu tombol opsional *"Catat juga ke Kas keluar"*? *(Bawaan disarankan: info riwayat saja dulu agar tidak ada duplikasi entri oleh editor non-bendahara).*
3. **Cetak kuitansi/label (M6 & M7):** Apakah di M7 (Zakat/Kurban) diperlukan tampilan cetak (*print-friendly* browser) untuk tanda terima zakat / kupon kurban? *(Bawaan disarankan: ya, pakai `@media print` CSS ringan tanpa library PDF berat).*
