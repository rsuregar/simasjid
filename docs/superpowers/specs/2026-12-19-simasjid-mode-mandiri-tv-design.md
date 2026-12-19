# Desain: Mode Mandiri Aplikasi TV (paket "SiMasjid Layar")

> **Status:** draf untuk persetujuan pemilik (19 Des 2026).
> **Dasar:** dokumen strategi §13.3–13.5 (`2026-12-19-simasjid-strategi-produk-dan-bisnis.md`).

## 1. Tujuan

Aplikasi TV Android (`clients/apps/tv`) bisa berjalan **tanpa server SiMasjid**: jadwal salat dihitung di perangkat, pengaturan dan konten tersimpan di perangkat, dan semuanya diatur dari aplikasi Remote di HP. Ini syarat sebelum paket SiMasjid Layar (Rp490rb aplikasi saja / Rp1,19 jt dengan stick) dijual.

**Sasaran:**
- Tampilan sama dengan layar TV versi server: tema, hitung mundur azan/iqamah, mode salat, Jumat, Ramadan/imsakiyah, teks berjalan, agenda, petugas Jumat, poster, murottal.
- Jadwal salat akurat **≤ 1 menit** dibanding data Kemenag (equran.id), tanpa batas waktu.
- Diatur dari HP pengurus lewat Wi-Fi masjid. Fase 3: lewat hotspot perangkat, tanpa Wi-Fi masjid.
- Satu stick bisa naik kelas menjadi layar yang tersambung ke Box Server tanpa ganti perangkat.

**Bukan sasaran:** kas, infak/QRIS dengan progres donasi, ZISWAF, inventaris, booking, multi-masjid, siaran YouTube terjadwal dari server.

**Anti-sasaran:**
- Dua kode layar TV yang terpisah dan lama-lama berbeda.
- Jadwal salat yang salah tanpa peringatan.

## 2. Kondisi saat ini (hasil pemetaan kode)

- **APK TV adalah cangkang React + Capacitor** yang menampilkan `/tv` server lewat iframe (`clients/apps/tv/src/App.tsx:803-822`).
- **Cache offline hanya snapshot `/api/tv` selama 36 hari**, disimpan di SQLite key-value. Tampilan cadangannya sangat minim: jam, enam waktu salat, hitung mundur.
- **Bug yang sudah ada:** setelah 36 hari tanpa server, layar cadangan APK diam-diam memakai jadwal hari pertama cache (`klien-core/src/offline.ts:108-110`), jadi **waktunya salah**. Layar `/tv` web menampilkan "Menghubungkan ke server…". Dokumentasi (`docs/pasang-tv.md:128`, halaman bantuan admin) mengklaim ada perkiraan lokal, padahal belum ada kodenya.
- **Hitungan jadwal ala Kemenag sudah ada di server:** `src/lib/jadwal/hitung.ts` (adhan, Subuh 20°, Isya 18°, ihtiyat +2 menit). Ditambah `koreksi.ts`, `ramadan.ts`, `keadaan.ts`, dan lain-lain. Semuanya TypeScript murni.
- **Komponen layar TV** (`src/components/tv`, `src/hooks/tv`, sekitar 6.100 baris) semuanya client component tanpa `next/*`. Penghambat untuk dibundel ke APK: alias `#/`, token Tailwind di `src/styles.css`, fetch `/api/*`, dan aset `/suara/*.mp3`.
- **LAN Direct satu arah, hanya untuk perintah media/sistem.** Rahasianya berasal dari pairing server. Belum ada perintah pengumuman, konten, atau baca status.
- **Remote hanya mengelola konten lewat API server.** Lokasi masjid, iqamah, dan koreksi jadwal hanya bisa diatur dari admin web.
- **Belum ada mekanisme lisensi atau aktivasi.**

## 3. Pendekatan

| | Pendekatan | Untung | Rugi |
| --- | --- | --- | --- |
| **A (dipilih)** | Pindahkan layar TV ke paket bersama `clients/packages/layar-tv`, dipakai Next.js **dan** APK. Mode mandiri merender layar itu langsung di APK dengan "penyedia snapshot lokal". | Satu sumber tampilan; semua tema dan keadaan ikut; perbaikan berlaku di dua mode | Refactor awal: alias, Tailwind, injeksi fetch |
| B | Server HTTP mini di TV yang melayani hasil ekspor statis `/tv` ke iframe | Perubahan web minimal | Tetap butuh pembangun snapshot dan penyimpanan; dua proses; menyajikan halaman Next statis dari Java rumit |
| C | Layar sederhana baru khusus APK | Cepat untuk versi pertama | Dua kode layar (anti-sasaran), tema dan keadaan harus ditulis ulang |

**A dipilih** karena memenuhi sasaran "tampilan sama" tanpa membuat dua kode layar.

## 4. Rancangan

### 4.1 Data: `TvSnapshot` tetap jadi kontrak
- Mode server: snapshot dari `/api/tv` (tidak berubah).
- Mode mandiri: `bangunSnapshotLokal(pengaturan, konten, tanggal)` di perangkat menghasilkan `TvSnapshot` yang sama. Jadwal dihitung `hitungJadwal` yang dipindah ke paket bersama, untuk hari ini dan beberapa hari ke depan, lalu dihitung ulang setiap tengah malam.
- Field kas, ZISWAF, donasi, dan QRIS dibiarkan kosong. Komponen sudah menganggapnya opsional.

### 4.2 Paket bersama `clients/packages/layar-tv`
- Isi: `components/tv`, `hooks/tv`, `lib/tv` (keadaan, siklus, playlist, tarhim, tema), `lib/jadwal` (hitung, koreksi, ramadan), `lib/waktu`.
- Ketergantungan ke `/api/*` diganti antarmuka `SumberLayar`: `snapshot()`, `waktuServer()`, `ayatMurottal()`, `urlAset()`. Next.js menyuntikkan versi fetch; APK menyuntikkan versi lokal: jam perangkat, audio murottal yang sudah diunduh, serta aset suara yang ikut dibundel.
- Token Tailwind tema TV dipindah ke CSS paket tersebut dan diimpor dari `src/styles.css` maupun APK.
- Next.js tetap merender lewat paket ini, dan seluruh test serta e2e `/tv` yang ada wajib tetap lulus.

### 4.3 APK: dua mode
- Saat pertama dibuka, pilih **Sambungkan ke Server** (pairing seperti sekarang) atau **Mode Mandiri**.
- Mode mandiri: wizard di TV untuk nama masjid dan lokasi (pilih kota dari daftar bawaan, atau koordinat). Setelah itu TV menampilkan QR pairing untuk Remote.
- Pengaturan dan konten disimpan di SQLite key-value yang sudah ada. Media diunduh dengan `TvNative.unduhMedia` dan dipakai lewat `urlBerkasLokal`, yang sekarang belum pernah dipanggil.
- **Naik kelas:** dari menu manajer, "Sambungkan ke Box/Server". Konten lokal tidak dipindahkan otomatis pada versi pertama, cukup dikonfirmasi ke pengguna.

### 4.4 Remote ↔ TV tanpa server (LAN dua arah)
- **Pairing langsung:** QR di TV berisi `{deviceId, ip, port, lanSecret}`. `lanSecret` dibuat di TV. Remote menyimpannya sebagai "TV mandiri".
- **Protokol diperluas, tetap memakai HMAC yang sama** (`klien-core/src/lan.ts`):
  - `GET /status`: jadwal hari ini, keadaan, dan versi konten
  - `GET /konten`, `PUT /pengaturan`, `PUT /konten/<jenis>`: agenda, petugas, tayangan/poster, teks berjalan, tema, iqamah, koreksi jadwal, lokasi
  - `POST /media`: unggah poster dari HP ke TV, dengan batas ukuran
  - perintah `pengumuman_darurat`
- **Remote:** tab "TV Mandiri" yang memakai ulang form dan skema zod konten (`src/lib/remote/skema.ts`), tetapi mengirimnya ke TV, bukan ke server.

### 4.5 Fase 3: hotspot & lisensi
- **Hotspot:** `WifiManager.startLocalOnlyHotspot` (Android 8+). TV menampilkan QR SSID/kata sandi, HP tersambung, lalu pairing seperti 4.4. Tidak semua stick mendukungnya, jadi harus diuji per model stick yang dijual.
- **Lisensi (edisi Pro, §11.4):** kode aktivasi yang ditandatangani Ed25519 (`deviceId`, edisi, tanggal), diverifikasi offline di TV, dan diterbitkan manual lewat WhatsApp. Kunci privat tidak pernah masuk repo. Sebelum diaktivasi, mode mandiri tetap jalan dengan tanda kecil "Belum diaktivasi" (tanpa iklan, tanpa mematikan jadwal).

## 5. Fase & urutan

| Fase | Isi | Hasil yang bisa diuji |
| --- | --- | --- |
| **0. Perbaikan bug (segera, kedua mode)** | Jadwal dihitung lokal saat snapshot tidak memuat hari ini: di layar cadangan APK (port `hitung.ts` ke `klien-core`) dan di `/tv` web. Hapus pemakaian jadwal hari pertama untuk tanggal lain. Selaraskan dokumentasi. | Unit test: tanggal di luar cache tetap memberi jadwal benar dan ditandai "perkiraan lokal" |
| **0b. Uji akurasi** | Test yang membandingkan `hitungJadwal` dengan data Kemenag/equran.id untuk ±8 kota (Banda Aceh, Medan, Jakarta, Surabaya, Makassar, Jayapura, Kupang, Pontianak) selama satu tahun, toleransi ≤ 1 menit. Data acuan disimpan sebagai fixture. | Laporan selisih per kota |
| **1. Paket `layar-tv` + layar mandiri di APK** | 4.1–4.3, tanpa Remote (pengaturan awal lewat wizard TV) | APK menampilkan layar lengkap tanpa server; e2e `/tv` web tetap lulus |
| **2. LAN dua arah + Remote "TV Mandiri"** | 4.4 | Ubah agenda, poster, iqamah dari HP lewat Wi-Fi |
| **3. Hotspot + lisensi** | 4.5 | Atur tanpa Wi-Fi; aktivasi offline |
| **Rilis paket Layar** | Uji 72 jam di stick yang akan dijual; ubah "Segera Hadir" menjadi bisa dipesan | — |

## 6. Risiko

- **Akurasi jadwal:** Kemenag memakai metode dan pembulatan sendiri. Fase 0b dijalankan sebelum fase 1. Jika selisih lebih dari 1 menit, sediakan koreksi per waktu dari Remote (`koreksi.ts` sudah ada).
- **Zona waktu perangkat:** `hitung.ts` memakai zona waktu runtime. Di perangkat, zona harus diambil dari pengaturan masjid (WIB/WITA/WIT), bukan dari pengaturan TV.
- **Jam perangkat salah:** stick tanpa internet bisa kehilangan jam setelah listrik padam, karena sebagian besar stick tidak punya baterai RTC. Mitigasi: Remote mengirim waktu HP saat tersambung, dan TV memberi peringatan bila jam terdeteksi mundur atau tahunnya tidak masuk akal. **Ini risiko terbesar untuk "jalan tanpa internet"** dan harus diuji di stick yang dijual.
- **Ukuran refactor fase 1:** dikerjakan bertahap. Pindahkan logika murni dulu, baru komponen, dengan e2e web sebagai jaring pengaman.
- **Performa stick murah:** animasi dan tema foto harus diuji di stick kelas bawah; sediakan opsi "hemat".

## 7. Diserahkan ke pelaksana

- Struktur direktori paket, nama fungsi, dan cara impor CSS.
- Format penyimpanan konten di SQLite (key-value JSON per jenis sudah cukup).
- Daftar kota bawaan untuk wizard (boleh diturunkan dari data equran.id yang sudah ada).
