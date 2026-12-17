# PRD — SiMasjid Android TV & Aplikasi Remote (Android + PWA)

| Atribut | Nilai |
|---|---|
| **Nama Dokumen** | PRD — SiMasjid Android TV & Aplikasi Remote (Android + PWA) |
| **Status** | Draft v1.0 |
| **Tanggal** | 16 Desember 2026 |
| **Lisensi** | MIT (Open Source, selaras dengan repositori inti SiMasjid) |
| **PRD Inti** | [`2026-12-11-simasjid-design.md`](./2026-12-11-simasjid-design.md) |
| **Referensi Stack** | Arsitektur multiplatform `erapor-cbt` (React + TypeScript + Vite + Tailwind CSS + TanStack Router & Query + Capacitor 7 + `vite-plugin-pwa` + SQLite Native) |

---

## 1. Ringkasan Eksekutif

Dokumen ini mendefinisikan spesifikasi produk dan arsitektur teknis untuk dua aplikasi klien resmi pendamping backend **SiMasjid** (Next.js 16 + Drizzle + Neon Postgres + Vercel Hobby), yang dibangun menggunakan **stack multiplatform yang sama dengan `erapor-cbt`**:

1. **SiMasjid TV (`apps/tv` — Aplikasi Android TV / STB Android)**
   Aplikasi pemutar layar masjid berbasis **Capacitor 7** dengan plugin native Java (`TvNativePlugin`), **SQLite Native (`simasjid_tv.db`)** mode WAL, pengunduh media native (`unduhMedia` / `hapusMedia`), kontrol volume hardware (`AudioManager`), autostart saat perangkat menyala (`BootReceiver`), pengunci layar tetap menyala (`FLAG_KEEP_SCREEN_ON`), serta pemetaan tombol remote fisik D-Pad/media. Aplikasi ini menggantikan ketergantungan pada browser kiosk pihak ketiga di Android TV / Google TV / Android STB dan menuntaskan kendala browser web terkait blokir autoplay suara serta pembatasan CORS audio murottal `cdn.equran.id`.

2. **SiMasjid Remote (`apps/remote` — Satu Basis Kode untuk Android APK & Web PWA)**
   Aplikasi pengendali jarak jauh khusus pengurus terautentikasi (`admin` dan `editor`) berbasis React, TypeScript, Vite, Tailwind CSS, TanStack Router, dan TanStack Query. Satu basis kode menghasilkan **APK Android** (via Capacitor 7, mendukung scan QR kamera dan jalur akselerasi LAN Direct di Fase 2) sekaligus **Web PWA** (via `vite-plugin-pwa`, langsung bisa dipasang di Android maupun iPhone/iPad tanpa Play Store/App Store). Pengurus dapat mengendalikan murottal, volume TV, siaran, pengumuman darurat cepat, sinkronisasi snapshot paksa, dan memantau diagnostik layar TV dari jarak jauh tanpa mengorbankan batas kuota gratis **Vercel Hobby** maupun **Neon Free**.

---

## 2. Pernyataan Masalah

Berdasarkan rancangan dan implementasi SiMasjid v1 (`2026-12-11-simasjid-design.md` §9.2d, §9.2f, §14, §15), mengandalkan browser web standar pada layar TV dan ketiadaan pengendali dari HP menimbulkan tiga masalah operasional utama di masjid:

1. **Keterbatasan Browser pada Smart TV & STB Android**
   - **Blokir autoplay bersuara**: browser/WebView TV sering menahan suara murottal, kajian YouTube, bip pengingat, maupun pengumuman suara hingga muncul dialog *"Tekan OK untuk mengaktifkan suara"*, yang menyulitkan masjid karena TV terpasang tinggi tanpa remote di dekat muadzin.
   - **Ketergantungan CORS pada audio murottal 7 hari**: sesuai catatan PRD inti §14, `cdn.equran.id` belum mengirimkan header CORS sehingga Service Worker browser tidak dapat menyimpan respons audio MP3 secara utuh untuk pemutaran offline 7 hari.
   - **Ketahanan 24/7 & mati lampu**: setelah pemadaman listrik, browser biasa tidak otomatis terbuka kembali ke `/tv`, sistem operasi TV bisa mematikan layar (*screensaver*/*sleep*), dan browser STB ber-RAM kecil dapat mengosongkan `localStorage` atau Cache Storage saat memori menipis.
   - **Input URL dengan remote TV**: mengetik alamat HTTPS domain masjid dan mengonfigurasi browser kiosk lewat D-Pad remote TV sangat rawan salah ketik bagi takmir non-teknis.

2. **Kesenjangan Kendali Pengurus di Lapangan**
   - Pengurus (muadzin, operator kajian, takmir) harus mendekat ke TV atau membuka dashboard web admin penuh hanya untuk menjeda murottal, mengecilkan volume saat ada pembicaraan/kegiatan mendadak, melompat surat, memicu pengumuman darurat (mis. kendaraan menghalangi jalan), atau menyegarkan tampilan setelah mengubah agenda.
   - Di PRD inti §14, fitur *Remote murottal dari HP* telah disepakati kebutuhannya dengan syarat otorisasi ketat (`admin`/`editor`, bukan tautan terbuka/PIN) dan jalur komunikasi yang tidak memicu tagihan/kuota berlebih pada endpoint `/api/tv` yang di-cache CDN.

3. **Kebutuhan Dual-Target Remote (Android APK + Web PWA)**
   - Sebagian pengurus memakai HP Android dan terbiasa memasang APK langsung (seperti distribusi internal `erapor-cbt`) agar memiliki ikon terpasang yang stabil, akses kamera native/jaringan lokal, dan tanpa bilah URL browser.
   - Sebagian pengurus lain memakai iPhone/iPad atau pengurus tamu yang baru bergabung dan membutuhkan akses instan lewat browser **Web PWA** (*Tambahkan ke Layar Utama*) tanpa proses sideload APK.

---

## 3. Target Pengguna & Persona

| Persona | Peran di Masjid | Kebutuhan Utama | Target Klien |
|---|---|---|---|
| **Admin Teknis / Pemasang TV** | Pengurus yang memasang TV/STB dan mengelola konfigurasi server SiMasjid | Memasang APK di Android TV/STB sekali jalan, menghubungkan ke URL instans SiMasjid lewat scan QR tanpa mengetik di remote TV, memastikan TV otomatis menyala setelah mati lampu dan mendapat pembaruan aplikasi mudah | **SiMasjid TV (Android TV APK)** + **Remote** |
| **Takmir / Muadzin Lapangan** | Pengurus saf depan atau sekretariat saat jamaah hadir | Menjeda/memutar murottal, mengatur volume TV agar tidak terlalu keras/pelan, melompat ke surat lain, serta mengirim/menghentikan pengumuman darurat dalam hitungan detik dari HP | **SiMasjid Remote (Android APK / Web PWA)** |
| **Editor Konten / Operator Kajian** | Pengurus jadwal agenda, tayangan, dan siaran kajian | Memaksa TV memuat ulang snapshot segera setelah mengubah poster/agenda/running text, mengecek mode layar TV saat ini, dan memverifikasi status cache audio offline | **SiMasjid Remote (Android APK / Web PWA)** |
| **Jamaah (Penerima Dampak Tidak Langsung)** | Jemaah yang beribadah di masjid | Mendapatkan jadwal salat presisi, layar redup otomatis saat salat/khutbah, murottal jernih tanpa jeda macet atau iklan, serta bebas dari tampilan error browser | **SiMasjid TV** |

---

## 4. Konteks Strategis & Keselarasan

### 4.1 Menjawab Item Tertunda PRD Inti (§14)
- **Menutup celah audio murottal 7 hari (§9.2d & §14)**: meniru pola `UjianNativePlugin.unduhMedia` di `erapor-cbt`, pengunduh native Java pada Android TV mengunduh file MP3 langsung via HTTP ke penyimpanan internal aplikasi (`files/media/<sha256 url>.<ext>`) dan memutarnya lewat `Capacitor.convertFileSrc()`, sehingga tidak terhalang kebijakan CORS browser/WebView terhadap `cdn.equran.id`.
- **Menutup item *Remote murottal dari HP* (§14)**: menyediakan antarmuka khusus pengurus berotorisasi (`admin` atau `editor`) beserta mekanisme komunikasi *Two-Step CDN Signal* + audit log yang menjaga efisiensi CDN/database.

### 4.2 Prinsip Open-Source & Multi-Instans Masjid
- Seluruh kode klien dirilis terbuka di bawah lisensi **MIT**.
- **Satu APK untuk semua masjid**: rilis APK standar **tidak me-hardcode URL server satu masjid** (`🔶 Asumsi`: URL server bawaan kosong saat rilis publik open-source dan dapat diisi/dipindai saat pairing, sedangkan opsi whitelabel via `VITE_API_URL` tetap didukung bagi masjid/yayasan yang membuild APK khusus seperti pola `erapor-cbt`).

### 4.3 Keselarasan Toolchain dengan `erapor-cbt` & Batas Kuota Gratis
- Mengadopsi langsung tumpukan teknologi `erapor-cbt` agar tim pengembang memakai satu pola kerja: **React + TypeScript + Vite 7 + Tailwind CSS + TanStack Router + TanStack Query + Capacitor 7 + `vite-plugin-pwa` + SQLite Native (`SQLiteOpenHelper` WAL) + GitHub Actions CI/CD** (OpenJDK 21, Android Gradle `minSdkVersion 23`, `targetSdkVersion 35`).
- Semua komunikasi cloud antara TV, Remote, dan server SiMasjid dirancang ketat agar **1–5 unit TV per masjid tetap nyaman di batas gratis Vercel Hobby (1 juta Edge Request/bulan) dan Neon Free (100 CU-jam/bulan)**.

---

## 5. Gambaran Solusi & Arsitektur Teknis

### 5.1 Matriks Platform & Pilihan Teknologi (Selaras `erapor-cbt`)

| Target Keluaran | Aplikasi | Runtime / Cangkang | Layar, Kiosk & Navigasi | Penyimpanan Lokal & Media | Mekanisme Update & Distribusi |
|---|---|---|---|---|---|
| **Android TV / Google TV / STB Android** | SiMasjid TV (`apps/tv`) | **Capacitor 7** (Android SDK 23–35) | Immersive fullscreen, `FLAG_KEEP_SCREEN_ON`, `BootReceiver` opsional, `setMediaPlaybackRequiresUserGesture(false)`, navigasi D-Pad (`DPAD_*` / media keys) | **SQLite Native** (`simasjid_tv.db` WAL + `CursorWindow` 32 MB) + berkas media lokal (`files/media/<sha256>.<ext>`) | GitHub Releases APK + self-update in-app (`pasangApk` + `FileProvider`) |
| **Android Mobile (Pengurus)** | SiMasjid Remote (`apps/remote`) | **Capacitor 7** (Android SDK 23–35) | Layar mobile vertikal nyaman satu tangan, target sentuh ≥ 48 px, pemindai QR kamera untuk pairing TV, dukungan LAN Direct (Fase 2) | **SQLite Native** (`simasjid_remote.db` WAL) / Preferences untuk URL server, token sesi, & daftar TV | GitHub Releases APK + self-update in-app (`pasangApk`) |
| **Web PWA (Android / iOS Safari / Desktop)** | SiMasjid Remote (`apps/remote`) | **Vite + `vite-plugin-pwa`** (Workbox) | Responsive mobile-first Pualam & Zaitun (tema gelap Zaitun bawaan), instalasi standalone | **IndexedDB / Cache Storage** untuk shell statis PWA saja; API perintah selalu `NetworkOnly` | Deploy web (Vercel subpath/domain atau Cloudflare Workers), pembaruan prompt SW |

### 5.2 Struktur Repositori & Berbagi Kode

> `🔶 Asumsi` — Disarankan memisahkan repositori klien ke **`simasjid-klien`** (mengikuti pola **`erapor` ↔ `erapor-cbt`**) daripada mencampur proyek Android Gradle/Capacitor ke dalam repositori Next.js `simasjid`, agar proses deploy otomatis Vercel Hobby pada repo `simasjid` tetap cepat dan bebas toolchain Android/Java. Opsi monorepo tunggal tetap dicatat di §10 untuk keputusan akhir pemilik.

```text
simasjid-klien/
├── apps/
│   ├── tv/                         # Aplikasi Android TV (React + Vite + Capacitor 7)
│   │   ├── android/                # Proyek Android native (Java/Gradle: MainActivity, TvNativePlugin, BootReceiver)
│   │   └── src/                    # Layar TV (memakai @simasjid/tv-renderer), onboarding QR pairing, menu D-Pad
│   └── remote/                     # Aplikasi Remote (React + Vite + Tailwind + TanStack Router/Query + PWA + Capacitor 7)
│       ├── android/                # Proyek Android native (Java/Gradle: RemoteNativePlugin untuk QR/LAN/APK update)
│       └── src/                    # Halaman Login, Daftar TV, Kontrol Media, Darurat Cepat, Diagnostik
├── packages/
│   ├── tv-core/                    # Logika murni TypeScript (mirror/sinkron dari simasjid/src/lib/tv & src/lib/waktu)
│   ├── tv-renderer/                # Komponen layar TV bersama agar tampilan Android TV identik 100% dengan /tv web
│   └── remote-core/                # Klien API, skema perintah, store adaptor PenyimpananApp (SQLite vs IndexedDB)
├── scripts/
│   ├── sinkron-tv.mjs              # Pola erapor-cbt `sinkron:renderer`: salin & verifikasi tv-core/tv-renderer dari repo simasjid
│   ├── buat-ikon.mjs               # Generator ikon maskable + Android TV Leanback banner (320×180 px)
│   └── build-staging.mjs           # Build whitelabel staging (id aplikasi .staging, lencana & warna staging)
└── .github/workflows/              # CI typecheck/test, build-android-tv.yml, build-android-remote.yml, deploy-remote-pwa.yml
```

**Aturan Build Native vs PWA (Identik `erapor-cbt` `vite.config.ts`)**:
- Saat `VITE_TARGET_NATIVE=1` (build Android TV maupun Remote APK), `vite-plugin-pwa` dimatikan dan plugin `swPembersihNative()` mengeluarkan `sw.js` pembersih yang men-unregister Service Worker lama serta menghapus Cache Storage non-media agar WebView Capacitor selalu memuat bundel APK versi terbaru.
- Saat build PWA (`apps/remote` tanpa `VITE_TARGET_NATIVE`), `VitePWA({ registerType: 'prompt' })` aktif untuk menyimpan aset statis (`**/*.{js,css,html,svg,png,woff2}`), sementara seluruh rute `/api/*` dipaksa `NetworkOnly` agar status TV dan pengiriman perintah tidak pernah disajikan dari cache lama.

### 5.3 Diagram Arsitektur End-to-End

```mermaid
flowchart LR
    subgraph RemoteGroup["Pengurus Masjid (Admin / Editor)"]
        RemotePWA["Remote Web PWA (Android / iOS Browser)"]
        RemoteAPK["Remote Android APK (Capacitor 7)"]
    end

    subgraph Backend["Backend SiMasjid (Vercel Hobby + Neon Postgres + Better Auth)"]
        AuthAPI["Auth & Sesi (Cookie + Bearer)"]
        TvReadAPI["GET /api/tv & GET /api/waktu (CDN Edge Cache)"]
        SinyalCDN["GET /api/tv/sinyal (CDN Edge Cache + Vercel-Cache-Tag)"]
        CmdAPI["API Remote & Perintah (no-store + Audit + Rate Limit)"]
    end

    subgraph TVGroup["Layar Masjid (Android TV / Google TV / STB)"]
        TvApp["SiMasjid TV App (Capacitor 7 + React)"]
        TvPlugin["TvNativePlugin Java (SQLite WAL + Unduh Media + AudioManager + BootReceiver)"]
        MediaFS["Penyimpanan Internal (files/media & simasjid_tv.db)"]
        EquranCDN["equran.id / cdn.equran.id & YouTube"]
    end

    RemotePWA -->|"HTTPS (Cookie / Bearer)"| AuthAPI
    RemoteAPK -->|"HTTPS (Bearer Token)"| AuthAPI
    RemotePWA -->|"POST perintah / sesi / darurat"| CmdAPI
    RemoteAPK -->|"POST perintah / sesi / darurat"| CmdAPI

    CmdAPI -->|"invalidateByTag tv-sinyal & tv"| SinyalCDN
    TvApp -->|"Polling adaptif 15 dtk / 2 dtk"| SinyalCDN
    TvApp -->|"Fetch bila versi berubah (no-store)"| CmdAPI
    TvApp -->|"Sync snapshot 36 hari + ETag"| TvReadAPI
    TvApp <-->|"Bridge JS-Native"| TvPlugin
    TvPlugin <-->|"Persistensi WAL + MP3/Poster"| MediaFS
    TvPlugin -->|"Unduh MP3 murottal native (bebas CORS)"| EquranCDN
    RemoteAPK -.->|"Fase 2: LAN Direct (mDNS + HMAC Wi-Fi lokal)"| TvPlugin
```

### 5.4 Spesifikasi Aplikasi Android TV (`apps/tv`)

#### A. Kompatibilitas Android TV Resmi & STB Android AOSP
Banyak masjid memakai Google TV / Android TV resmi (Xiaomi Mi Box, Chromecast, TCL/Sony Google TV), namun sebagian masjid lain memakai **Android STB AOSP** (box TV berbasis Android mobile/tablet). Karena itu `AndroidManifest.xml` dikonfigurasi toleran seperti pola manifest `erapor-cbt` ditambah dukungan Leanback opsional:
- `<uses-feature android:name="android.software.leanback" android:required="false" />`
- `<uses-feature android:name="android.hardware.touchscreen" android:required="false" />`
- `<activity>` utama memiliki dua `<intent-filter>`: `CATEGORY_LAUNCHER` (muncul di launcher AOSP/tablet) dan `CATEGORY_LEANBACK_LAUNCHER` (muncul di beranda Android TV dengan ikon banner `320×180 px`).
- `android:launchMode="singleTask"`, `android:allowBackup="false"`, orientasi layar default `sensorLandscape` dengan fallback adaptif kanvas 1920×1080 (`transform: scale`).

#### B. Plugin Native Java (`TvNativePlugin.java` & `MainActivity.java`)
Meniru arsitektur `UjianNativePlugin.java` pada `erapor-cbt`, plugin native `TvNative` menyediakan kapabilitas berikut:

1. **Autoplay Audio Tanpa Interaksi & Keep Screen On**
   - Di `MainActivity.onCreate()`, setelah `super.onCreate()`, mengatur `webView.getSettings().setMediaPlaybackRequiresUserGesture(false)` agar `useSuaraTv.ts` (murottal, bip Web Audio, `nada-pengingat.mp3`, dan pengumuman suara) langsung berbunyi sejak detik pertama setelah TV menyala tanpa dialog *"Tekan OK untuk mengaktifkan suara"*.
   - Memanggil `getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)` dan `terapkanLayarPenuhImmersive()` (`WindowInsetsControllerCompat` menyembunyikan status bar & navigation bar).
   - **Berbeda dari CBT**: Android TV **tidak** memasang `FLAG_SECURE` secara default agar pengurus tetap bisa mengambil screenshot atau memantau layar via ADB/diagnostik.

2. **Auto-Start Setelah Nyala / Mati Lampu (`BootReceiver.java`)**
   - Mendaftarkan `BroadcastReceiver` untuk `android.intent.action.BOOT_COMPLETED` dan `android.intent.action.MY_PACKAGE_REPLACED` (dengan `<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />`).
   - Membaca preferensi lokal `autostart_aktif` (default: aktif setelah perangkat berhasil dipasangkan). Jika aktif, membuka `MainActivity` otomatis ketika Android selesai boot atau selesai memutakhirkan APK.
   - Menyediakan pemeriksaan izin `SYSTEM_ALERT_WINDOW` / *"Display over other apps"* (diperlukan Android 10+ untuk meluncurkan Activity dari latar belakang saat boot) di Menu Pengaturan TV.

3. **Penyimpanan Persisten SQLite Native (`simasjid_tv.db`)**
   - Mengimplementasikan kelas `PenyimpananApp` yang identik kontraknya dengan `erapor-cbt/apps/ujian/src/lib/penyimpanan.ts`:
     - Saat inisialisasi (`siapkan()`), melakukan uji `simpan -> ambil -> hapus` sekali per sesi.
     - Menggunakan `SQLiteOpenHelper` Java dengan `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL`, dan menaikkan `CursorWindow` ke **32 MB** pada Android API 28+ (karena snapshot 36 hari + playlist berpotensi besar).
     - Menyimpan: `snapshot:v1` (36 hari jadwal & konten), `konfig:server_url`, `konfig:device_id`, `konfig:device_token` (jika memungkinkan di Android API 23+, nilai `device_token` dienkripsi via Android Keystore / `EncryptedSharedPreferences`), `konfig:lru_limit_mb`, serta `media:indeks`.

4. **Pengunduh Media Offline Native (`unduhMedia`, `hapusMedia`, `infoPenyimpananMedia`)**
   - Mengadaptasi langsung `UjianNativePlugin.unduhMedia` dan `namaBerkasMedia` (`files/media/<sha256 url>.<ext>`):
     - Mengunduh **audio MP3 murottal** (`cdn.equran.id`) untuk seluruh jadwal siaran murottal **7 hari ke depan**, **gambar poster**, **gambar QRIS**, **foto latar tema**, dan 4 berkas pengumuman suara yang dibundel.
     - Kode Java mengunduh via `HttpURLConnection` / OkHttp langsung dari jaringan sehingga **100% bebas blokir CORS browser**.
     - WebView memutar audio dan menampilkan poster dari path lokal menggunakan `Capacitor.convertFileSrc(path)` dengan fallback otomatis ke URL asli bila berkas belum selesai diunduh.
     - **Manajemen Kuota Disk**: menerapkan batas cache LRU yang dapat dikonfigurasi (default **250 MB**, dapat disesuaikan ke 150 MB / 500 MB pada STB memori kecil); media yang tidak lagi dijadwalkan dalam 7 hari ke depan dan melebihi batas kuota dihapus secara otomatis (`hapusMedia`), dan media yang sedang aktif pada playlist hari ini dilindungi dari penghapusan.

5. **Kontrol Audio & Volume Hardware (`ambilVolume`, `aturVolume`, `aturBisu`)**
   - Berinteraksi dengan `AudioManager` pada `AudioManager.STREAM_MUSIC`:
     - Membaca tingkat volume saat ini (`0–100%`) dan status mute perangkat.
     - Mengatur tingkat volume secara programatik dari perintah Remote HP maupun shortcut keyboard/remote.
     - Tetap menghormati aturan senyap salat: saat layar memasuki `iqamah`, `salat`, dan `jumat`, output audio aplikasi dihentikan penuh (`useSuaraTv` & pelepasan YouTube), sementara nilai volume hardware user tidak dirusak.

6. **Navigasi D-Pad & Menu Pengurus Tersembunyi**
   - `MainActivity` meneruskan key event remote (`KEYCODE_DPAD_*`, `KEYCODE_DPAD_CENTER`/`KEYCODE_ENTER`, `KEYCODE_MEDIA_PLAY_PAUSE`, `KEYCODE_MEDIA_NEXT`, `KEYCODE_MEDIA_PREVIOUS`, `KEYCODE_VOLUME_MUTE`, `KEYCODE_BACK`) dengan tepat agar:
     - Saat overlay murottal aktif / dipanggil, tombol diterima murni oleh `kontrol-murottal.ts`.
     - Tombol `BACK` tidak tiba-tiba keluar dari aplikasi secara tidak sengaja saat layar TV normal tampil; keluar/pindah ke Pengaturan TV memakai konfirmasi atau pintasan khusus.
   - **Pintasan Menu Pengurus TV**: meniru pola rahasia pengawas di `erapor-cbt`, menekan tombol `MENU` pada remote TV atau menekan **`OK` 5× berturut-turut dalam 3 detik** saat mode normal (bila sedang tidak ada playlist murottal atau dari sudut status) membuka **Menu Pengaturan TV**:
     - Info koneksi & URL Server saat ini;
     - Status SQLite (`simasjid_tv.db`), jumlah file audio offline & total pemakaian disk (MB);
     - Paksa sinkron snapshot sekarang;
     - Sakelar *Buka otomatis saat TV menyala*;
     - Batas cache audio offline (150 / 250 / 500 MB);
     - Cek pembaruan APK (`pasangApk`);
     - Putuskan / Pairing ulang TV;
     - Keluar ke Launcher Android TV.
     - (`🔶 Asumsi` opsional PIN lokal/kode konfirmasi pengurus bila masjid ingin mencegah jamaah iseng membuka menu ini.)

7. **Self-Update APK (`pasangApk`)**
   - Mengadopsi langsung implementasi `UjianNativePlugin.pasangApk` + `FileProvider` + `REQUEST_INSTALL_PACKAGES` dan modul `pembaruan.ts` dari `erapor-cbt` (cek rilis GitHub Releases dengan cache TTL 1 jam, progres unduh event `progresPembaruan`, saluran rilis terpisah untuk `production` dan `staging`).

#### C. Alur Onboarding & Pairing Tanpa Mengetik di Remote TV
1. Saat pertama dibuka (belum ada `server_url` dan `device_token`), Android TV menampilkan layar **"Hubungkan Layar TV ke SiMasjid"**:
   - **Cara Utama (Scan QR dari HP / Remote)**: QR Code memuat payload JSON ringkas `{ "v": 1, "kode": "A7K9M2", "hint": "pairing" }`. Bila pengurus membuka Remote App dan memindai QR tersebut (atau memasukkan kode 6 karakter `A7K9M2` di Remote / `/admin/pengaturan`), **Remote mengirim URL Server SiMasjid yang sedang ia gunakan + konfirmasi pairing** ke server SiMasjid, atau saat TV belum tahu URL servernya, tersedia **3 opsi input URL ringan** pada TV:
     1. Masukkan URL server atau pilih dari daftar preset singkat / riwayat lokal, lalu TV meminta kode pairing ke server itu dan menampilkan QR + kode 6 karakter; **atau**
     2. Hubungkan via Wi-Fi lokal (atau scan QR dari HP ke halaman web pairing cepat `simasjid` bila QR dipindai kamera bawaan HP) — `🔵 Pertanyaan Terbuka` apakah layar pairing awal TV cukup: (a) ketik/pilih domain server singkat (sekali saja lewat keyboard layar + autocomplete `.vercel.app` / `.id` / riwayat, lalu scan QR untuk otorisasi token tanpa mengetik email/password di TV), atau (b) APK Android TV menerima URL server lewat **Broadcast/HTTP pairing sekali sentuh dari Remote Android di Wi-Fi yang sama**. Kedua opsi ini kompatibel dan disarankan memulai dengan **(a) input/pilih URL + QR otorisasi**, sambil menyiapkan **(b)** sebagai peningkatan UX!
2. Setelah dikonfirmasi admin/editor di Remote atau `/admin/pengaturan`, TV menerima `deviceId` dan `deviceToken` sekali pakai, menyimpannya di SQLite, langsung mengunduh `/api/tv` + audio murottal 7 hari ke depan, dan masuk ke layar TV penuh.

---

### 5.5 Spesifikasi Aplikasi Remote (`apps/remote` — Android APK + Web PWA)

Satu basis kode (`apps/remote`) menghasilkan APK Android dan Web PWA dengan standar visual **Pualam & Zaitun**:

- **Arah Visual & Tema**:
  - Mewarisi palet **Pualam & Zaitun** (`--surface-sidebar: #132B20`, `--brand-primary: #185C3E`, `--accent-brass: #C99B45`, `--surface-canvas: #F5F4EE`).
  - Menyediakan sakelar mode **Gelap (Zaitun `#132B20` / `#0E231A` — bawaan saat dibuka)** agar tidak menyilaukan jamaah ketika pengurus membuka Remote di dalam ruang salat utama yang redup, serta mode **Terang (Pualam `#F5F4EE`)** untuk keterbacaan di luar ruangan siang hari.
- **Ergonomi & Aksesibilitas Lapangan**:
  - Tata letak satu tangan (*bottom-heavy action zone* untuk tombol Play/Pause, Next/Prev, Slider Volume, dan tombol Darurat).
  - Target sentuh tombol kontrol utama minimal **48×48 px**, label jelas Bahasa Indonesia, kontras WCAG 2.2 AA.
  - Umpan balik dua tahap pada setiap perintah: saat dikirim tampil status **"Mengirim ke TV…"** (optimistic indicator), dan berubah menjadi **"Diterima TV · 15:04"** setelah `POST /api/tv/ack` diterima (atau **"TV belum merespons / offline"** bila melewati batas waktu 10 detik pada mode sesi aktif).

#### Modul & Fitur Utama Aplikasi Remote:
1. **Autentikasi & Pengaturan Server**:
   - Pada **Web PWA** yang di-host di origin yang sama dengan SiMasjid (`/remote` atau konfigurasi reverse proxy), alamat server terdeteksi otomatis (`window.location.origin`).
   - Pada **Android APK** atau PWA domain terpisah (`cbt`/`remote` terpisah domain), pengurus memasukkan atau memindai QR URL instans SiMasjid sekali di layar awal, lalu masuk dengan email & kata sandi akun **SiMasjid** (Better Auth).
   - Aplikasi memeriksa peran pengguna: **hanya `admin` dan `editor` yang dapat masuk ke Remote**. Jika pengguna hanya memegang peran `bendahara`, tampil pesan jelas *"Akses Remote khusus untuk peran Admin atau Editor"* (`403 Forbidden`).

2. **Pemilih & Manajemen Perangkat TV (`/perangkat`)**:
   - Daftar seluruh TV yang terpasang di masjid (mis. *TV Ruang Utama*, *TV Serambi Putri*, *TV Aula*), lengkap dengan indikator:
     - Status koneksi (**Terhubung**, **Siaga**, atau **Offline > 2 menit** berdasarkan `terakhir_terlihat`);
     - Mode layar saat ini (Normal, Menjelang Adzan, Iqamah, Salat, Khutbah Jumat, Kajian YouTube, Murottal, Darurat);
     - Tombol **"+ Hubungkan TV Baru"** (buka kamera pemindai QR pada Android APK / web browser `getUserMedia`, atau input manual kode 6 huruf `A7K9M2` + nama TV).
     - Ubah nama perangkat & tombol **"Cabut akses TV"** (khusus `admin` atau pemilik/editor sesuai kebijakan; `🔶 Asumsi`: kedua peran `admin` dan `editor` boleh pairing TV baru, sedangkan mencabut perangkat dibatasi untuk `admin`).

3. **Kontrol Murottal, Siaran & Volume TV (`/`)**:
   - Menampilkan kartu status langsung TV terpilih:
     - Waktu salat berikutnya + hitung mundur (dari snapshot masjid);
     - Kartu **Sedang Diputar**: bila murottal aktif -> nama surat (Latin & Arab), qari, posisi waktu & progres, antrean daftar surat lengkap dengan tombol **Putar/Jeda**, **Sebelumnya**, **Berikutnya**, dan ketuk surat di daftar untuk **Lompat ke Surat**; bila kajian YouTube aktif -> judul kajian & lencana Live/Rekaman/Playlist + kontrol reload/sinkron.
   - **Kontrol Volume Hardware TV**:
     - Slider Volume (`0–100%`) dengan *debounce* 250 ms saat digeser agar tidak membanjiri API perintah, tombol cepat `-10%` / `+10%`, dan tombol **Bisukan / Bunyikan TV**.
   - **Aturan Prioritas Ibadah (Otomatis Terkunci)**:
     - Saat TV melaporkan atau jadwal masjid memasuki jendela `menjelang` (10 menit sebelum adzan), `iqamah`, `salat`, atau `jumat`, kontrol pemutaran media (Putar/Jeda/Lompat/Ganti surat) dinonaktifkan di UI dan ditolak di sisi TV dengan status `ditolak_salat` serta pesan jelas: *"Kontrol media terkunci otomatis menjelang/selama waktu salat"*.

4. **Pengumuman Darurat Cepat (`/darurat`)**:
   - Terintegrasi langsung dengan tabel `pengumuman` (`jenis: 'darurat'`) yang sudah ada di backend SiMasjid (hanya satu darurat aktif pada satu waktu).
   - **Templat sekali ketuk** (*Preset cepat*): mis. *"Kendaraan menghalangi jalan"* (tinggal ketik plat nomor), *"Mohon jaga ketenangan area masjid"*, *"Barang tertinggal / Anak mencari orang tua"*, plus form bebas (judul maks 80 karakter, isi maks 200 karakter sesuai `SkemaPengumumanDarurat`).
   - Pilihan durasi cepat kompatibel dengan skema saat ini (`15`, `60`, `180`, `720` menit — plus opsi tambahan preset singkat `5` / `30` menit jika `SkemaPengumumanDarurat` diperluas pada Fase TV-2).
   - Bila sudah ada pengumuman darurat aktif, Remote menampilkan banner merah/kuning mencolok beserta tombol **"Hentikan pengumuman sekarang"** atau konfirmasi **"Ganti pengumuman yang sedang tayang?"**.

5. **Aksi Cepat & Diagnostik TV (`/diagnostik`)**:
   - Tombol **"Paksa sinkron jadwal & konten"** (`segarkan_snapshot`): meminta TV mengambil ulang `/api/tv` tanpa menunggu siklus 60 detik;
   - Tombol **"Muat ulang layar TV"** (`muat_ulang`): me-refresh WebView/halaman bila kajian YouTube macet;
   - Info kesehatan TV: versi APK & WebView, jumlah berkas MP3/poster tersimpan lokal, pemakaian ruang cache (MB) & sisa ruang internal perangkat, sumber snapshot (`kemenag` / `hitung`), serta tombol **"Cek pembaruan APK TV"**.

---

### 5.6 Arsitektur Komunikasi Remote ↔ TV & Analisis Kuota Vercel Hobby / Neon Free

PRD inti (§14) menekankan bahwa `/api/tv` di-cache oleh Vercel Edge CDN agar Neon Postgres bisa *auto-suspend* dan konsumsi Edge Requests tetap di bawah kuota gratis. Jika Remote langsung mengandalkan polling cepat ke database tanpa cache, Neon akan menyala terus 24/7 dan menghabiskan kuota ~100 CU-jam/bulan dalam hitungan hari.

Solusi yang dipilih: **Pola Sinyal Dua Tahap (*Two-Step CDN Signal*) + Adaptive Polling**:

1. **Tahap 1 — Polling Ringan ke Edge CDN (`GET /api/tv/sinyal?perangkat=<publicId>`)**
   - Header respons: `Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=60`, `Vercel-Cache-Tag: tv-sinyal,tv-sinyal-<publicId>`, dan `ETag`.
   - **Isi respons sangat kecil (±60 byte) dan bebas data sensitif / bebas PII**:
     ```json
     { "versi": 42, "sesiAktifSampai": 1797415200000 }
     ```
   - Selama tidak ada perintah baru dari Remote, Vercel Edge CDN melayani 100% permintaan TV **tanpa mengeksekusi Serverless Function dan tanpa menyentuh Neon Postgres** (0 CU-jam).
   - Begitu Remote mengirim perintah (`POST /api/remote/perintah`) atau membuka layar kontrol (`POST /api/remote/sesi`), backend menaikkan `tv_perangkat.versi_perintah` / `sesi_aktif_sampai` dan memanggil **`invalidateByTag('tv-sinyal-<publicId>')`** + `revalidateTag`.

2. **Tahap 2 — Penarikan Perintah Terotentikasi (`GET /api/tv/perintah?setelah=<seq>`)**
   - TV memanggil endpoint `no-store` ini **hanya** ketika nilai `versi` pada `/api/tv/sinyal` lebih besar daripada `versiTerakhir` yang sudah diproses TV.
   - Menggunakan `Authorization: Bearer <deviceToken>`. Memeriksa seluruh perintah berstatus `menunggu` dan belum melewati `kadaluwarsa_pada`.
   - **Time-to-Live (TTL) Perintah 60 detik**: perintah kendali media (`putar_jeda`, `berikutnya`, `sebelumnya`, `lompat_surat`, `bisu`, `atur_volume`) otomatis ditandai `kedaluwarsa` jika TV baru online > 60 detik setelah perintah dibuat — **mencegah murottal tiba-tiba berbunyi jam 2 pagi hanya karena pengurus menekan tombol putar siang tadi saat Wi-Fi mati**. Perintah `segarkan_snapshot` atau `cek_update` dapat memakai TTL lebih longgar (mis. 15 menit).
   - TV mengeksekusi perintah lewat bridge JS/Native dan segera melapor via `POST /api/tv/ack` (membawa `perintahId`, `hasil`, dan snapshot status TV terkini agar UI Remote selalu tersinkron).

3. **Interval Polling Adaptif**
   - **Mode Siaga (*Idle*)**: TV polling `/api/tv/sinyal` setiap **15 detik** (dapat dinaikkan ke 30 detik di pengaturan TV bila satu masjid punya > 5 TV).
   - **Mode Sesi Aktif (*Interactive*)**: ketika pengurus membuka aplikasi Remote dan memilih TV (`POST /api/remote/sesi`) atau mengirim perintah, `sesiAktifSampai` diset ke `now + 3 menit`. Selama `now < sesiAktifSampai`, TV otomatis menurunkan interval polling ke **2 detik** sehingga perintah berikutnya terasa nyaris instan (< 2–3 detik). Setelah 3 menit tanpa interaksi Remote, TV otomatis kembali ke **15 detik**.

4. **Kalkulasi Kuota Vercel Hobby & Neon Free (Bukti Kapasitas)**

| Beban | Asumsi Operasional | Pemakaian / Bulan (1 TV) | Batas Kuota Gratis |
|---|---|---|---|
| **Edge Requests CDN (`/api/tv/sinyal`)** | 15 dtk siaga = 4 req/menit × 60 × 24 × 30 | **172.800 req/bulan** | **1.000.000 req/bulan** (~17% untuk 1 TV; hingga 4–5 TV aman < 90%) |
| **Edge Requests (`/api/tv`)** | Tetap sama dengan v1 (60 dtk ETag) | **~43.200 req/bulan** | Termasuk di atas |
| **Function Invocations (Sesi Remote)** | 20× buka sesi remote/hari × 3 menit @ 2 dtk + cache miss + ack | **< 25.000 invocations/bulan** | **100.000–1.000.000** (Hobby) |
| **Neon Compute (CU-jam)** | Siaga = 0 query (CDN HIT). Aktif ≈ 10 menit/hari saat pengurus pakai Remote | **+1 s/d +3 CU-jam/bulan** (total tetap < 30 CU-jam bersama web) | **100 CU-jam/bulan** |

5. **Jalur Akselerasi Fase 2 — LAN Direct (Android Remote ↔ Android TV)**
   - Ketika **Remote Android APK** dan **Android TV APK** berada di jaringan Wi-Fi masjid yang sama:
     - `TvNativePlugin` menyiarkan layanan **mDNS / Android NSD** (`_simasjid-tv._tcp.local.`) pada port lokal (mis. HTTP/WebSocket port `48910` via `NanoHTTPD`/Java ServerSocket ringan).
     - Saat pairing/sinkron, server SiMasjid menerbitkan `lanSecret` bersama (simetris 256-bit per TV) kepada Android TV dan Remote terautentikasi.
     - Permintaan LAN Direct wajib menyertakan header tanda tangan **HMAC-SHA256** dengan `timestamp` & `nonce` (anti *replay attack* dalam Wi-Fi publik masjid!) sehingga orang luar di Wi-Fi jamaah tidak bisa mengendalikan TV.
     - **Manfaat**: latensi **< 100 ms**, **0 request ke Vercel/Neon**, dan kontrol darurat/murottal tetap berjalan walau koneksi internet masjid putus.
     - **Batasan yang diakui jujur**: **Web PWA HTTPS** pada Chrome/Safari memblokir panggilan ke alamat `http://192.168.x.x` (*Mixed Content* & *Private Network Access*). Oleh karena itu, PWA selalu menggunakan jalur **Cloud Two-Step Signal** yang andal, sedangkan **LAN Direct otomatis dipakai oleh Remote Android APK** sebagai jalur utama dengan fallback otomatis ke Cloud Relay.

---

#### Sinyal versi instan (`GET /api/tv/versi`)

Polling `/api/tv` tiap 60 detik tetap menjadi jaring pengaman, tetapi perubahan admin tampil jauh lebih cepat lewat sinyal versi:

1. Setiap mutasi memanggil `segarkanTv()`, yang juga menaikkan counter versi di memori proses (`src/lib/tv/versi.ts`, disimpan di `globalThis`).
2. `GET /api/tv/versi` (tanpa DB dan tanpa auth, `Cache-Control: no-store`) mengembalikan `{ aktif, v }`.
3. `useSnapshot(masjid, { hint: true })` di `/tv` memeriksa endpoint itu tiap 5 detik; pembacaan pertama hanya menjadi baseline, dan bila `v` berubah hook memanggil `muat()` segera (tanpa muat ulang halaman, murottal tidak terputus).
4. Di Vercel (`VERCEL` terset) `aktif` bernilai `false` karena counter per-instance serverless tidak bisa dipercaya; TV berhenti memakai sinyal dan kembali ke polling 60 detik.

Batasan: counter hanya andal untuk satu proses Node (VPS/Docker/PM2 mode fork/Desktop). Pada multi-proses atau serverless TV otomatis jatuh ke polling 60 detik tanpa regresi. Tombol admin (US-C7) melengkapinya dengan perintah `segarkan_snapshot` (muat ulang penuh) ke TV Android yang dipasangkan, dengan dedupe terhadap perintah yang masih menunggu; perintah ini sengaja tidak dikunci saat waktu salat.

### 5.7 Perubahan Backend SiMasjid (Model Data & Kontrak API)

Penambahan pada backend `simasjid` dirancang **additive-only** agar kompatibel penuh dengan database Neon yang sudah berjalan dan memenuhi aturan migrasi PRD inti §12.

#### A. Tabel Database Baru (`src/lib/db/schema.ts`)

1. **`tv_perangkat`**
   | Kolom | Tipe | Catatan |
   |---|---|---|
   | `id` | `uuid PK` | Identitas publik perangkat TV (dipakai di query `?perangkat=`) |
   | `nama` | `text not null` | Misal "TV Ruang Utama", "TV Serambi" |
   | `token_hash` | `text not null unique` | Hash SHA-256 dari `deviceToken` 256-bit (token asli tidak pernah disimpan plaintext) |
   | `lan_secret_enc` | `text` (nullable) | Kunci simetris terenkripsi untuk otentikasi LAN Direct Fase 2 |
   | `versi_perintah` | `bigint not null default 0` | Counter naik atomik tiap ada perintah baru |
   | `sesi_aktif_sampai` | `timestamptz` | Mengaktifkan polling 2 detik hingga waktu ini |
   | `versi_app` | `text` | Versi APK TV & Android SDK yang terakhir melapor |
   | `status_terakhir` | `jsonb not null default '{}'` | `{ modeLayar, statusMurottal, suratNomor, suratNama, indeksPlaylist, posisiDetik, volume, bisu, audioOfflineJumlah, audioOfflineMb, bebasDiskMb }` |
   | `terakhir_terlihat` | `timestamptz` | Waktu heartbeat/ack/fetch perintah terakhir |
   | `dibuat_oleh` | `text not null` | User ID pengurus yang memasangkan |
   | `dibuat_pada` | `timestamptz not null defaultNow()` | |
   | `dicabut_pada` | `timestamptz` | Soft-revoke perangkat; token langsung ditolak 401 saat terisi |

2. **`tv_pairing`**
   | Kolom | Tipe | Catatan |
   |---|---|---|
   | `kode` | `text PK` | 6 karakter alfanumerik aman (tanpa huruf ambigu `0/O/I/1`), berlaku 10 menit |
   | `secret_polling_hash` | `text not null` | Rahasia sementara milik TV pemohon agar pihak lain yang menebak `kode` tidak bisa mencuri token hasil konfirmasi |
   | `info_perangkat` | `jsonb` | Model Android TV/STB, versi OS, versi APK |
   | `kadaluwarsa_pada` | `timestamptz not null` | |
   | `dikonfirmasi_oleh` | `text` | User ID `admin`/`editor` yang menyetujui |
   | `perangkat_id` | `uuid` | Merujuk ke `tv_perangkat.id` setelah dikonfirmasi |
   | `token_siap_ambil_enc` | `text` | Token perangkat terenkripsi sementara untuk diambil TV tepat satu kali lalu langsung dikosongkan (`null`) |

3. **`tv_perintah`** (Audit Log & Antrean Perintah)
   | Kolom | Tipe | Catatan |
   |---|---|---|
   | `id` | `bigserial PK` | Urutan sekuensial perintah |
   | `perangkat_id` | `uuid not null FK -> tv_perangkat.id` | |
   | `jenis` | `text not null` | Check constraint: `putar_jeda`, `berikutnya`, `sebelumnya`, `lompat_surat`, `bisu`, `atur_volume`, `segarkan_snapshot`, `muat_ulang`, `cek_update` |
   | `payload` | `jsonb not null default '{}'` | Misal `{ "indeks": 2 }` atau `{ "volume": 65 }` atau `{ "bisu": true }` |
   | `dibuat_oleh` | `text not null` | User ID pengirim |
   | `dibuat_oleh_nama` | `text not null` | Nama pengirim (disimpan langsung seperti pola `kas_transaksi`) |
   | `dibuat_pada` | `timestamptz not null defaultNow()` | |
   | `kadaluwarsa_pada` | `timestamptz not null` | Default `+60 detik` untuk media/volume, `+15 menit` untuk sinkron/update |
   | `status` | `text not null default 'menunggu'` | Check constraint: `menunggu`, `dieksekusi`, `ditolak_salat`, `kedaluwarsa`, `gagal` |
   | `dieksekusi_pada` | `timestamptz` | |
   | `catatan` | `text` | Penjelasan bila gagal/ditolak |

#### B. Autentikasi Remote & Kontrak API

- **Autentikasi Remote (Better Auth `bearer()` + Cookie)**:
  - Saat ini `src/lib/auth/auth.ts` hanya memakai plugin `nextCookies()`. Untuk mendukung **Remote Android APK (Capacitor)** dan **Remote PWA pada subdomain/origin berbeda** tanpa bergantung pada cookie lintas-situs yang sering diblokir WebView/Safari, backend SiMasjid menambahkan plugin resmi **`bearer()`** dari Better Auth serta konfigurasi `trustedOrigins` (dari env `REMOTE_ALLOWED_ORIGINS`, tervalidasi).
  - Web PWA yang berjalan satu origin tetap bisa memakai session cookie httpOnly bawaan; Remote APK memakai session bearer token yang disimpan terenkripsi di penyimpanan native.
  - Seluruh endpoint `/api/remote/*` memverifikasi sesi aktif + `!user.nonaktifPada` + `punyaPeran(user, 'admin', 'editor')`.

- **Daftar Endpoint Baru**:
  1. `POST /api/tv/pairing/mulai` *(publik, rate-limit ketat per IP mis. 10/jam)* — TV mendaftar kode pairing sementara → `{ kode, secretPolling, kadaluwarsaPada }`.
  2. `GET /api/tv/pairing/status?kode=...` *(wajib header `X-Pairing-Secret`)* — TV mengecek status setiap 3 detik; begitu dikonfirmasi pengurus, mengembalikan `{ status: 'terhubung', deviceId, deviceToken, nama }` lalu menghapus `token_siap_ambil_enc`.
  3. `POST /api/remote/perangkat/pasangkan` *(auth `admin`/`editor`)* — body `{ kode, nama }` → mengonfirmasi pairing, membuat baris `tv_perangkat` dengan token 256-bit baru, dan mencatat pembuat.
  4. `GET /api/tv/sinyal?perangkat=<id>` *(publik CDN-cached, bebas PII)* — mengembalikan `{ versi, sesiAktifSampai }`.
  5. `GET /api/tv/perintah?setelah=<id>` *(Bearer `deviceToken`, `Cache-Control: no-store`)* — mengembalikan perintah `menunggu` yang masih berlaku, sekaligus memutakhirkan status perintah yang melewati `kadaluwarsa_pada` menjadi `kedaluwarsa`.
  6. `POST /api/tv/ack` *(Bearer `deviceToken`, `no-store`)* — TV mengirim hasil eksekusi perintah (`status`, `catatan`) + telemetry `statusTerakhir` + `versiApp`, lalu menginvalidasi tag status bila diperlukan.
  7. `GET /api/remote/perangkat` *(auth `admin`/`editor`)* — daftar TV beserta `status_terakhir` & `terakhir_terlihat`.
  8. `PATCH /api/remote/perangkat/:id` & `DELETE /api/remote/perangkat/:id` — ubah nama (`admin`/`editor`) atau cabut akses TV (`admin`).
  9. `POST /api/remote/sesi` *(auth `admin`/`editor`)* — memperpanjang `sesi_aktif_sampai = now + 3 menit` untuk `perangkatId` dan menginvalidasi tag `tv-sinyal-<id>` agar TV segera beralih ke polling 2 detik.
  10. `POST /api/remote/perintah` *(auth `admin`/`editor`, rate limit 30 req/menit/user)* — validasi Zod jenis & payload perintah, cek apakah jenis media terhalang jadwal salat (tolak lebih awal dengan pesan informatif bila masjid sedang `menjelang`/`iqamah`/`salat`/`jumat` di waktu server), tulis ke `tv_perintah` + naikkan `versi_perintah` dalam transaksi + panggil `invalidateByTag('tv-sinyal-<id>')`.
  11. `GET /api/remote/perintah/riwayat?perangkatId=...` *(auth `admin`/`editor`)* — menampilkan 50 catatan audit perintah terakhir.
  12. `POST /api/remote/darurat` & `POST /api/remote/darurat/hentikan` *(auth `admin`/`editor`)* — membungkus ulang fungsi domain `buatPengumumanDarurat` dan `hentikanPengumuman` di `src/lib/admin/aksi-m2.ts` sebagai endpoint REST JSON sehingga Remote APK/PWA dapat mengirim dan menghentikan pengumuman darurat secara seragam (otomatis memicu `segarkanTv()`).

---

## 6. Metrik Keberhasilan (*Success Metrics*)

| Metrik | Kondisi Awal (Web Browser `/tv`) | Target Rilis v1 (Android TV + Remote) | Metode Pengukuran |
|---|---|---|---|
| **Waktu *boot-to-display* Android TV** | Manual buka browser + klik bookmark (±1–3 menit) | **≤ 15 detik** setelah OS STB/TV siap ke layar TV penuh dengan jadwal dari SQLite | Pengukuran stopwatch pada boot ulang 2 perangkat Android TV/STB nyata |
| **Keberhasilan autoplay bersuara** | Bergantung pengaturan kiosk eksternal; sering terblokir hingga ditekan OK | **100%** langsung bersuara sejak boot tanpa gestur manusia | Pengujian di emulator Android TV & perangkat fisik dengan audio murottal + pengumuman suara |
| **Ketahanan offline Android TV + Murottal** | Jadwal 35 hari di `localStorage`; murottal gagal cache CORS `cdn.equran.id` | **≥ 7 hari** tetap tayang penuh beserta audio murottal playlist tercache lokal | Pengujian cabut internet 7 hari berturut-turut + reboot tanpa koneksi |
| **Latensi perintah Remote (Cloud Relay)** | Tidak tersedia | **p95 ≤ 3 detik** selama sesi remote aktif (≤ 17 dtk bila perintah pertama saat TV idle) | Log selisih `tv_perintah.dieksekusi_pada - dibuat_pada` pada `POST /api/tv/ack` |
| **Latensi perintah Remote (LAN Direct — Fase 2)** | Tidak tersedia | **p95 ≤ 300 ms** pada jaringan Wi-Fi lokal | Pengukuran klien pada Android Remote ↔ Android TV tanpa internet |
| **Waktu pairing TV baru oleh pengurus non-teknis** | Perlu mengetik URL panjang + setelan kiosk browser | **≤ 2 menit** (cukup kode/QR) | Uji keterpakaian (*usability test*) terhadap 2 pengurus non-IT |
| **Konsumsi kuota Vercel Hobby & Neon Free** | ~43k req/bln (/tv), Neon < 25 CU-jam/bln | Tambahan **≤ 200.000 Edge Requests/bln/TV** & **≤ 3 CU-jam/bln** di Neon | Pemantauan dashboard Vercel Usage & Neon Usage selama 14 hari berjalan |
| **Keamanan & integritas akses** | Belum ada endpoint remote | **0 perintah** diterima tanpa peran `admin`/`editor`, tanpa HMAC (LAN), atau dari token TV yang dicabut | Uji integrasi otomatis API + audit log |

---

## 7. User Stories & Kriteria Terima

### Epic A — Android TV Shell, Auto-Boot, Always-On & Offline Media

- **US-A1: Instalasi Universal Android TV Resmi & STB AOSP**
  Sebagai admin teknis masjid, saya ingin satu APK SiMasjid TV dapat dipasang di Google TV/Android TV resmi maupun STB Android AOSP biasa agar masjid tidak perlu memilih varian APK berbeda.
  - **Given** APK SiMasjid TV diinstal pada Android TV (Leanback launcher) dan pada STB Android AOSP (launcher standar),
  - **When** pengguna membuka daftar aplikasi pada kedua perangkat,
  - **Then** ikon dan banner 320×180 px SiMasjid TV tampil di kedua launcher, aplikasi terbuka dalam tampilan penuh landscape tanpa bilah sistem, dan seluruh kanvas 1920×1080 diskalakan proporsional tanpa elemen terpotong pada layar 720p, 1080p, maupun 4K.

- **US-A2: Auto-Boot & Layar Tetap Menyala**
  Sebagai pengurus masjid, saya ingin TV otomatis menampilkan SiMasjid TV kembali setelah listrik padam dan layar tidak pernah redup masuk screensaver OS selama 24/7.
  - **Given** TV sudah terhubung (paired) dan opsi *"Buka otomatis saat TV menyala"* aktif,
  - **When** perangkat dimatikan lalu dinyalakan kembali (*cold boot*),
  - **Then** dalam ≤ 15 detik setelah sistem siap, SiMasjid TV terbuka otomatis ke layar TV penuh dengan `FLAG_KEEP_SCREEN_ON` aktif sehingga sistem operasi tidak tidur atau memunculkan screensaver.

- **US-A3: Autoplay Audio & Suara Tanpa Sentuhan**
  Sebagai takmir masjid, saya ingin murottal terjadwal, bip pengingat, dan pengumuman suara langsung terdengar otomatis tanpa harus menekan OK di layar TV.
  - **Given** aplikasi Android TV menjalankan WebView dengan `setMediaPlaybackRequiresUserGesture(false)`,
  - **When** jendela siaran murottal dimulai atau waktu salat memasuki `menjelang`/`iqamah` (dengan suara aktif),
  - **Then** audio langsung diputar tanpa menampilkan tombol *"Tekan OK untuk mengaktifkan suara"*.

- **US-A4: Ketahanan Offline SQLite & Cache Audio Murottal 7 Hari (Bebas CORS)**
  Sebagai pengurus masjid di area internet tidak stabil, saya ingin snapshot 36 hari tersimpan aman di SQLite dan file audio murottal 7 hari ke depan terunduh lokal sehingga murottal tetap berputar walau Wi-Fi mati atau `cdn.equran.id` tidak mengirim header CORS.
  - **Given** TV online dan mendapat snapshot berisi siaran murottal untuk 7 hari ke depan,
  - **When** aplikasi menjalankan sinkronisasi media latar belakang,
  - **Then** `TvNativePlugin.unduhMedia` mengunduh seluruh berkas MP3 playlist (dan gambar poster/QRIS/foto) ke `files/media/<sha256 url>.<ext>` hingga batas kuota LRU (default 250 MB), memutar audio lewat `Capacitor.convertFileSrc()`, dan saat internet diputus serta perangkat di-reboot, jadwal dan murottal tetap berputar normal dari berkas lokal dengan penanda status `"Offline"`.

- **US-A5: Navigasi Remote Fisik D-Pad & Menu Pengurus Tersembunyi**
  Sebagai pengurus di masjid, saya ingin tetap bisa mengontrol murottal menggunakan remote bawaan TV dan membuka pengaturan teknis APK lewat kombinasi rahasia tanpa mengganggu tampilan jamaah.
  - **Given** murottal sedang diputar dan overlay kontrol tertutup,
  - **When** pengguna menekan `OK`/`DPAD_CENTER` atau tombol media (`Play/Pause`, `Next`, `Prev`, `Mute`) di remote TV,
  - **Then** overlay kontrol murottal (`kontrol-murottal.ts`) merespons sesuai aturan PRD inti §9.2d; **dan ketika** pengguna menekan tombol `MENU` atau menekan `OK` 5× dalam 3 detik saat bukan di overlay murottal, Menu Pengurus TV terbuka menampilkan info server, status SQLite, penggunaan cache disk, tombol paksa sinkron, cek update APK, dan keluar aplikasi.

### Epic B — Pairing Perangkat & Keamanan Akses

- **US-B1: Pairing TV Baru Tanpa Mengetik Email/Password di Remote TV**
  Sebagai pemasang TV, saya ingin menghubungkan TV baru menggunakan kode 6 karakter / QR Code dari HP Remote atau Admin Web.
  - **Given** aplikasi Android TV baru dibuka di perangkat yang belum terdaftar dan server SiMasjid sudah dikonfigurasi,
  - **When** TV memanggil `POST /api/tv/pairing/mulai` lalu menampilkan QR Code & kode 6 karakter (`A7K9M2`), dan pengurus berstatus `admin`/`editor` memindai QR tersebut dari Remote App serta memberi nama `"TV Ruang Utama"`,
  - **Then** TV memperoleh `deviceId` dan `deviceToken` sekali pakai secara otomatis dalam ≤ 5 detik, menyimpannya ke SQLite, dan langsung beralih ke layar siaran utama; percobaan kedua mengambil `token_siap_ambil_enc` pada kode yang sama ditolak.

- **US-B2: Pembatasan Peran di Remote**
  Sebagai admin masjid, saya ingin memastikan hanya `admin` dan `editor` yang dapat mengendalikan TV agar jamaah maupun pengguna kas (`bendahara` murni) tidak dapat memanipulasi layar TV.
  - **Given** pengguna masuk ke Remote (APK atau PWA) dengan akun ber-peran `["bendahara"]` saja (atau tanpa token sesi),
  - **When** pengguna membuka `/perangkat` atau memanggil `POST /api/remote/perintah`,
  - **Then** server mengembalikan `403 Forbidden` (atau `401 Unauthorized` bila belum masuk) dan aplikasi menampilkan pesan bahwa akses Remote khusus Admin/Editor.

- **US-B3: Multi-TV & Pencabutan Akses Perangkat (*Revoke*)**
  Sebagai admin, saya ingin mengelola beberapa TV (mis. Ruang Utama dan Serambi) dan mencabut akses TV lama yang rusak atau dipindahtangankan.
  - **Given** terdapat 2 TV aktif di halaman Perangkat Remote,
  - **When** admin mencabut perangkat `"TV Serambi"` (`DELETE /api/remote/perangkat/:id`),
  - **Then** `dicabut_pada` terisi di database, seluruh panggilan `GET /api/tv/perintah` dan `POST /api/tv/ack` berikutnya dari token TV tersebut ditolak `401 Unauthorized`, dan TV kembali ke layar pairing awal.

- **US-B4: Konfigurasi URL Server Open-Source**
  Sebagai pengurus masjid independen yang men-deploy SiMasjid di Vercel sendiri (`masjid-kami.vercel.app`), saya ingin APK rilis GitHub standar langsung bisa dipakai dengan instans server saya.
  - **Given** APK SiMasjid TV dan SiMasjid Remote diunduh langsung dari rilis open-source tanpa modifikasi kode,
  - **When** pengurus memasukkan atau memindai QR URL instans server masjidnya pada layar setup awal,
  - **Then** kedua aplikasi menyimpan URL server tersebut di penyimpanan lokal dan terhubung penuh tanpa perlu build ulang APK.

### Epic C — Remote Control (Android APK & Web PWA)

- **US-C1: Kendali Murottal dari HP (Putar, Jeda, Ganti Surat, Lompat Surat)**
  Sebagai muadzin/takmir, saya ingin mengendalikan pemutaran murottal di TV dari saf masjid melalui Remote Android atau PWA.
  - **Given** Remote terbuka dalam sesi aktif terhubung ke TV yang sedang dalam jendela murottal dan keadaan `normal`,
  - **When** pengguna menekan *Jeda*, *Berikutnya*, atau mengetuk salah satu surat pada antrean playlist,
  - **Then** server menerbitkan perintah, menaikkan `versi_perintah`, dan menginvalidasi tag `tv-sinyal`, lalu TV mengeksekusinya dalam ≤ 3 detik dan kartu status Remote menampilkan surat aktif & status terbaru (*Dijeda* / *Memutar*) beserta notifikasi *"Diterima TV"*.

- **US-C2: Kendali Volume Hardware & Bisu TV**
  Sebagai takmir, saya ingin menaikkan, menurunkan, atau membisukan suara TV secara langsung dari slider Remote.
  - **Given** TV Android sedang menampilkan murottal atau kajian YouTube dalam keadaan `normal`,
  - **When** pengguna menggeser slider volume ke `45%` atau menekan tombol *Bisukan TV*,
  - **Then** TV memanggil `TvNativePlugin.aturVolume(45)` atau `aturBisu(true)` melalui `AudioManager.STREAM_MUSIC`, tidak berbenturan dengan audio lain, dan melapor balik nilai volume teraktual via `POST /api/tv/ack`.

- **US-C3: Perlindungan Otomatis Waktu Ibadah**
  Sebagai takmir, saya ingin memastikan perintah Remote tidak pernah memutar musik/murottal atau mengganggu layar ketika salat berlangsung.
  - **Given** masjid sedang berada dalam keadaan `menjelang`, `iqamah`, `salat`, atau `jumat`,
  - **When** pengurus mencoba menekan Putar, Berikutnya, atau Lompat surat di Remote,
  - **Then** tombol perintah media dikunci di UI dengan keterangan *"Terkunci otomatis menjelang/selama waktu salat"*, dan apabila permintaan tetap dikirim lewat API sebelum jeda detik berubah, baik server maupun klien TV menolaknya dengan status `ditolak_salat`.

- **US-C4: Pengumuman Darurat Cepat & Penghentian Seketika**
  Sebagai takmir, saya ingin langsung menampilkan pengumuman darurat (mis. mobil menghalangi pintu keluar) dari HP saat khutbah Jumat baru selesai tanpa membuka laptop admin.
  - **Given** pengurus memilih TV masjid atau menu Darurat pada Remote, mengetik atau memilih preset isi pengumuman maksimal 200 karakter, dan memilih durasi (mis. 15 menit),
  - **When** pengguna menekan *"Kirim pengumuman darurat"*,
  - **Then** endpoint `POST /api/remote/darurat` menyimpan baris di tabel `pengumuman`, memicu `segarkanTv()`, dan jika sudah ada pengumuman darurat aktif, Remote meminta konfirmasi penggantian seperti aturan PRD inti §8.11; tombol *"Hentikan sekarang"* langsung menonaktifkannya.

- **US-C5: Paksa Sinkron Snapshot & Muat Ulang TV**
  Sebagai editor konten, saya ingin TV segera memuat agenda/poster baru atau menyegarkan pemutar YouTube yang macet lewat satu ketukan di Remote.
  - **Given** editor baru saja mengubah poster atau tayangan di panel admin web,
  - **When** editor menekan *"Sinkronkan sekarang"* (`segarkan_snapshot`) atau *"Muat ulang layar"* (`muat_ulang`) di Remote,
  - **Then** TV mengeksekusi fetch `/api/tv` tanpa `If-None-Match` (atau me-reload tampilan) dalam ≤ 3 detik saat sesi aktif dan mengonfirmasi ke Remote.

- **US-C7: Perbarui Layar TV dari Panel Admin Web**
  Sebagai editor konten, saya ingin satu tombol di panel admin web yang memastikan semua layar TV segera menampilkan perubahan terbaru tanpa harus membuka Remote di HP.
  - **Given** pengurus (Admin/Editor) baru saja menyimpan perubahan (tema, tayangan, pengumuman, jadwal) dan melihat kartu *"TV Siap Tayang"* di sidebar atau kartu *"Pratinjau layar TV"* di Beranda,
  - **When** pengurus menekan *"Perbarui layar TV sekarang"*,
  - **Then** server memanggil `segarkanTv()` (cache dibuang dan sinyal versi naik) sehingga TV di browser memuat `/api/tv` lagi dalam ±5 detik tanpa muat ulang halaman; setiap TV Android yang dipasangkan menerima satu perintah `segarkan_snapshot` (muat ulang penuh, berlaku 15 menit) kecuali perintah serupa masih menunggu; panel menampilkan ringkasan hasil (`role="status"`) dan pratinjau di Beranda dimuat ulang. Peran Bendahara tidak melihat tombol dan API menolaknya dengan 403.

- **US-C6: Pengalaman Web PWA Cross-Platform & Tema Gelap Zaitun**
  Sebagai pengurus pengguna iPhone/iPad atau pengurus yang tidak ingin memasang APK, saya ingin mengakses Remote lewat browser seluler dengan performa setara aplikasi.
  - **Given** pengguna membuka URL Remote PWA di Chrome Android atau Safari iOS,
  - **When** pengguna memilih *"Tambahkan ke Layar Utama"* dan membuka aplikasi dalam mode standalone dengan tema bawaan Gelap Zaitun,
  - **Then** Remote terbuka tanpa bilah alamat browser, aset statis termuat instan dari Workbox, seluruh permintaan perintah tetap `NetworkOnly` tanpa stale cache, dan saat offline Remote menampilkan banner status jaringan jelas serta menonaktifkan pengiriman perintah.

### Epic D — Pembaruan APK Mandiri, Diagnostik & CI/CD

- **US-D1: Cek & Pasang Pembaruan APK (`pasangApk`)**
  Sebagai admin teknis, saya ingin memeriksa versi terbaru SiMasjid TV dan SiMasjid Remote dari rilis GitHub Releases dan memicu pemasangan pembaruan APK langsung dari dalam aplikasi.
  - **Given** terdapat rilis GitHub baru (`release-tv-vX.Y.Z` atau `release-remote-vX.Y.Z`) dengan versi lebih tinggi dari APK terpasang,
  - **When** pengurus menekan *"Periksa & pasang pembaruan"* pada Menu Pengurus TV atau memicu perintah `cek_update` dari Remote,
  - **Then** aplikasi mengunduh APK rilis dengan indikator progres dan memanggil `FileProvider` untuk membuka pemasang sistem Android (bila `REQUEST_INSTALL_PACKAGES` diizinkan; jika OS TV membatasi installer paket, tampil tautan/instruksi pemasangan manual atau ADB).

- **US-D2: Diagnostik Kesehatan TV dari Remote**
  Sebagai admin teknis, saya ingin melihat kondisi penyimpanan, cache media offline, dan sinkron terakhir TV tanpa harus memanjat atau menempelkan keyboard ke TV.
  - **Given** TV terhubung dan mengirimkan `status_terakhir` tiap kali ack/boot/sinkron snapshot,
  - **When** admin membuka tab *Diagnostik* pada TV terpilih di Remote,
  - **Then** tampil versi APK TV, mode backend penyimpanan (`sqlite-android` atau cadangan `indexeddb`), jumlah file MP3 & total pemakaian cache media (MB), sisa ruang disk perangkat, dan waktu `terakhir_terlihat`.

- **US-D3: Pipeline CI/CD Otomatis & Saluran Staging (`erapor-cbt` Parity)**
  Sebagai pengembang/kontributor open-source, saya ingin pipeline GitHub Actions membangun APK TV, APK Remote, dan PWA secara terpisah antara saluran `production` dan `staging` seperti di `erapor-cbt`.
  - **Given** kode didorong ke `main` atau tag rilis `release-tv-*` / `release-remote-*` / `staging-*`,
  - **When** workflow GitHub Actions berjalan (`ci.yml`, `build-android-tv.yml`, `build-android-remote.yml`, `deploy-remote-pwa.yml`),
  - **Then** lint, typecheck, dan unit test berjalan di setiap PR; build rilis APK ditandatangani (signed) dengan pemisahan `applicationId` `.staging` untuk prarilis sehingga masjid uji coba bisa menguji versi staging berdampingan dengan versi produksi tanpa menimpa database SQLite lokal.

---

## 8. Di Luar Cakupan (*Out of Scope*)

Fitur-fitur berikut **secara eksplisit TIDAK dibangun** dalam PRD v1 ini untuk menjaga fokus dan ketepatan rilis:

1. **Aplikasi native Apple TV (tvOS), Samsung Tizen, dan LG webOS**: TV non-Android tetap membuka halaman web `/tv` langsung lewat browser bawaan sesuai PRD inti §9.2d.
2. **Publikasi wajib ke Google Play Store (Android TV Review) pada rilis pertama**: distribusi v1 melalui APK rilis GitHub + self-update (`pasangApk`) agar proyek open-source tidak terhambat biaya/tinjauan toko aplikasi Google Play TV yang ketat; paket `.aab` dan listing Play Store dapat ditambahkan belakangan oleh kontributor atau yayasan.
3. **Pengelolaan Kas, Petugas Jumat, Tayangan penuh, atau Pengaturan Jadwal Kompleks di Remote**: fungsi manajemen konten dan keuangan tetap berada di panel web `/admin` (responsif HP); aplikasi Remote difokuskan pada *operasi real-time* (media, volume, darurat, sinkron, perangkat).
4. **Streaming suara langsung dari mikrofon HP ke speaker TV (*Intercom/Walkie-Talkie*) atau kamera CCTV/RTSP**: memicu kerumitan WebRTC/latensi/izin audio yang di luar kebutuhan inti SiMasjid.
5. **Dukungan multi-masjid dalam satu instans server**: menunggu implementasi peran `owner` (maksimal 3 masjid) dan kolom `masjid_id` yang dijadwalkan pada fase lanjutan PRD inti §14; namun skema `tv_perangkat` dirancang bersih agar penambahan kolom `masjid_id` di masa depan bersifat trivial.
6. **Aplikasi iOS native (`Capacitor iOS`) untuk Remote pada v1**: pengguna iPhone/iPad menggunakan **Remote Web PWA** lewat Safari (*Tambahkan ke Layar Utama*), sama seperti dukungan PWA Safari iOS pada `erapor-cbt`.

---

## 9. Ketergantungan, Risiko & Mitigasi

| Risiko | Dampak | Kemungkinan | Mitigasi Teknis & Operasional |
|---|---|---|---|
| **Android System WebView terlalu tua di STB/TV Android lama (Android 7–9)** | CSS modern, font, atau skrip gagal berjalan → layar TV kosong | Sedang | Pertahankan target transpile **ES2019** (PRD inti §15), uji di emulator Android TV API 28 (`Android 9`) dan API 33, serta tampilkan deteksi versi WebView di layar Diagnostik dengan petunjuk update Android System WebView bila < Chrome 90. |
| **Pembatasan autostart / background activity launch di Android 10–14 (`BOOT_COMPLETED`)** | Setelah mati lampu, TV tidak otomatis membuka aplikasi ke depan | Tinggi | Deteksi izin `SYSTEM_ALERT_WINDOW` / pengoptimalan baterai saat pairing; sediakan tautan langsung ke panel pengaturan izin Android di Menu Pengurus TV + panduan menjadikan SiMasjid TV sebagai launcher alternatif/Projectivy/Button Mapper di README. |
| **Izin `REQUEST_INSTALL_PACKAGES` & UX D-Pad saat self-update APK** | Sebagian Android TV/Google TV membatasi installer APK dari aplikasi lain | Sedang | Jika `PackageManager.canRequestPackageInstalls()` ditolak atau intent installer gagal, aplikasi menangkap error dengan rapi (`PEMBARUAN_GAGAL`) dan menampilkan QR/tautan unduhan manual untuk pemasangan lewat ADB atau file manager USB. |
| **Mixed Content memblokir LAN Direct dari Web PWA HTTPS** | Pengguna PWA tidak bisa menjangkau IP lokal TV `192.168.x.x` | Pasti | Arsitektur memang membatasi **LAN Direct khusus untuk Remote Android APK** (dengan `network_security_config.xml` yang hanya mengizinkan cleartext lokal pada subnet privat RFC 1918), sementara Web PWA selalu memakai jalur **Cloud Two-Step Signal** via HTTPS. |
| **Pemakaian kuota Vercel Hobby melonjak jika satu masjid memasang > 5 TV** | Melewati 1 juta Edge Requests/bulan saat mode idle | Rendah | Interval polling idle dibuat dapat dikonfigurasi (default **15 detik**, opsi **30 detik** untuk masjid dengan banyak TV). Pada 30 detik, 10 TV tetap < 900k req/bulan. |
| **Iklan / error embed YouTube di Android TV WebView** | Kajian YouTube gagal putar, terhenti, atau memunculkan overlay YouTube Web | Sedang | Pertahankan aturan `LayarYoutube.tsx`: lewati item playlist yang error, tampilkan kartu penjelasan + coba ulang 5 menit tanpa menghentikan jam/jadwal salat, serta pertimbangkan konfigurasi `User-Agent` / `mediaPlaybackRequiresUserGesture(false)` di `MainActivity` agar transisi video berjalan mulus. |
| **CORS & cookie antar-domain saat Remote di-host terpisah dari backend SiMasjid** | Login gagal atau `401 Unauthorized` di APK/PWA lintas domain | Tinggi | Backend SiMasjid mengaktifkan plugin **`bearer()` Better Auth** + header CORS tervalidasi dari env `REMOTE_ALLOWED_ORIGINS`, sehingga APK Capacitor dan PWA tidak bergantung pada *third-party cookies*. |
| **Konflik kendali bersamaan (Remote fisik TV + 2 HP Pengurus sekaligus)** | Status audio di UI Remote tidak sinkron dengan yang benar-benar diputar TV | Sedang | Gunakan urutan sekuensial `tv_perintah.id` (*last-write-wins*), TTL 60 detik pada perintah media, dan jadikan laporan `POST /api/tv/ack` dari TV sebagai **sumber kebenaran tunggal (*source of truth*)** yang memperbarui UI Remote. |

---

## 10. Pertanyaan Terbuka & Rencana Rilis Bertahap

### 10.1 Ringkasan Asumsi (`🔶`) & Pertanyaan Terbuka (`🔵`) untuk Pemilik

| Kode | Kategori | Topik Keputusan | Pilihan / Rekomendasi Saat Ini | Status |
|---|---|---|---|---|
| **Q1** | `✅ Diputuskan` | **Struktur repositori** | Disimpan terisolasi di folder `clients/` dalam repositori `simasjid` (diabaikan oleh `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, dan build Vercel Next.js) agar satu repo open-source mencakup backend, Remote PWA bawaan, serta paket Capacitor Android TV & Remote. | Disetujui (16 Des 2026) |
| **Q2** | `✅ Diputuskan` | **Hosting Web PWA Remote** | Tersedia langsung di rute **`/remote`** pada deploy Vercel SiMasjid (zero-setup bagi masjid open-source), sekaligus tetap dapat di-build sebagai SPA/PWA mandiri & Android APK dari `clients/apps/remote`. | Disetujui (16 Des 2026) |
| **Q3** | `✅ Diputuskan` | **Cakupan kendali v1** | Fokus pada **murottal (putar/jeda/next/prev/lompat surat) + volume & bisu hardware + pengumuman darurat cepat + sinkron/muat ulang + cek update + diagnostik**. Ganti tema cepat & kontrol YouTube dijadwalkan untuk rilis minor berikutnya. | Disetujui (16 Des 2026) |
| **Q4** | `✅ Diputuskan` | **Kebutuhan LAN Direct** | **Cloud Two-Step Signal** menjadi jalur utama v1 (Fase TV-2 & TV-3); **LAN Direct (mDNS + HMAC)** disiapkan untuk Fase TV-4. | Disetujui (16 Des 2026) |
| **Q5** | `✅ Diputuskan` | **Identitas paket Android & onboarding URL** | ID paket open-source memakai `id.simasjid.tv` dan `id.simasjid.remote` (saluran staging memakai akhiran `.staging`); onboarding memakai input/preset URL server + scan QR/kode 6 huruf. | Disetujui (16 Des 2026) |
| **A1** | `🔶 Asumsi` | **Satu basis kode Remote (`apps/remote`) untuk Android APK + PWA** | Memakai Vite + React + TanStack Router/Query + Tailwind CSS (Pualam & Zaitun), konsisten penuh dengan `erapor-cbt`. | Asumsi kerja |
| **A2** | `🔶 Asumsi` | **Kebijakan cabut perangkat (`DELETE /api/remote/perangkat/:id`)** | Baik `admin` maupun `editor` boleh pairing TV baru dan mengirim perintah/darurat; hanya `admin` yang boleh mencabut akses perangkat TV permanen. | Asumsi kerja |
| **A3** | `🔶 Asumsi` | **PIN opsional pada Menu Pengurus Android TV** | Kombinasi remote (`Menu` atau `OK` 5× dalam 3 detik) cukup untuk mencegah sentuhan tak sengaja; kunci PIN tambahan dibuat opsional di pengaturan TV. | Asumsi kerja |

---

### 10.2 Rencana Rilis Bertahap

| Fase | Ruang Lingkup Utama | Kriteria Selesai (*Definition of Done*) |
|---|---|---|
| **Fase TV-1: Fondasi Android TV Kiosk & Offline Media** | Setup monorepo klien + skrip sinkron `tv-core`/`tv-renderer`; proyek Capacitor 7 `apps/tv`; `TvNativePlugin` (`simasjid_tv.db` SQLite WAL, `unduhMedia`/`hapusMedia` MP3 7 hari bebas CORS, `setMediaPlaybackRequiresUserGesture(false)`, `FLAG_KEEP_SCREEN_ON`, `BootReceiver`, D-Pad mapping, `AudioManager`); CI/CD build APK TV. | APK Android TV menyala otomatis setelah boot, audio murottal & pengumuman suara bunyi tanpa gestur OK, murottal 7 hari tetap berputar saat internet dicabut, lulus uji emulator Android TV API 28 & 33 serta 1 TV nyata. |
| **Fase TV-2: Backend SiMasjid — Pairing & Cloud Two-Step Signal** | Migrasi Drizzle (`tv_perangkat`, `tv_pairing`, `tv_perintah`); aktivasi plugin `bearer()` Better Auth & konfigurasi CORS terpercaya; endpoint pairing QR, `GET /api/tv/sinyal` (CDN-cached + tag invalidasi), `GET /api/tv/perintah` (`no-store`, TTL 60 detik), `POST /api/tv/ack`, endpoint `/api/remote/*` + audit log + rate limit. | Seluruh kontrak API teruji via unit/integration test Vitest (termasuk penolakan peran `bendahara`, perangkat yang dicabut, TTL kedaluwarsa, dan penghitungan cache hit `/api/tv/sinyal`). |
| **Fase TV-3: Aplikasi Remote (`apps/remote` — Android APK & Web PWA)** | UI Pualam & Zaitun (gelap Zaitun bawaan), login Better Auth, pairing TV via scan QR/kode, kontrol murottal & volume hardware TV, penguncian otomatis saat ibadah, kirim/hentikan pengumuman darurat cepat, aksi sinkron & layar diagnostik TV, konfigurasi PWA Workbox & build APK Android Remote. | Pengurus dapat memasang TV baru ≤ 2 menit, mengendalikan murottal & volume dengan latensi Cloud p95 ≤ 3 detik di sesi aktif, menguji Web PWA di Android Chrome & iOS Safari tanpa stale cache, serta uji aksesibilitas & kegunaan di 1 masjid. |
| **Fase TV-4: Ketahanan Lapangan, Self-Update & Akselerasi LAN Direct** | Aktivasi `pasangApk` self-update GitHub Releases untuk Android TV & Android Remote; implementasi jalur LAN Direct (mDNS/NSD `_simasjid-tv._tcp` + HMAC-SHA256) antara Android Remote & Android TV; pemantauan kuota Edge Requests & Neon CU-jam selama 7×24 jam pada 2 perangkat TV masjid nyata. | Pembaruan APK dari dalam aplikasi berhasil, perintah LAN Direct dieksekusi ≤ 300 ms saat internet putus, dan konsumsi bulanan terproyeksi tetap ≤ 200k Edge Requests/TV serta aman di batas gratis Vercel Hobby & Neon Free. |
