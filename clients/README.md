# SiMasjid Klien — Android TV & Remote (Android APK + Web PWA)

Workspace ini memuat aplikasi klien resmi pendamping backend **SiMasjid** dengan arsitektur dan stack yang sama seperti `erapor-cbt`:
- **React + TypeScript + Vite + Capacitor 7** (Android SDK 23–35)
- **SQLite Native (`SQLiteOpenHelper` WAL + `CursorWindow` 32 MB)** di Android, **IndexedDB** di browser/PWA (`@simasjid/klien-core`)
- **`vite-plugin-pwa`** (Workbox) untuk Web PWA, dan `swPembersihNative()` saat `VITE_TARGET_NATIVE=1`
- **Unduh media native** (`TvNativePlugin.unduhMedia`) ke `files/media/<sha256>.<ext>` agar audio murottal 7 hari bebas dari pembatasan CORS `cdn.equran.id`

## Struktur

- [`packages/klien-core`](packages/klien-core) — kontrak penyimpanan terpadu (`PenyimpananApp`), sinyal adaptif 2-tahap (15 dtk siaga / 2 dtk sesi aktif), ekstraktor URL media 7 hari, dan klien API SiMasjid.
- [`apps/tv`](apps/tv) — **SiMasjid TV** (`id.simasjid.tv`): Android TV Leanback + AOSP STB, `BootReceiver`, `FLAG_KEEP_SCREEN_ON`, `setMediaPlaybackRequiresUserGesture(false)`, `AudioManager` volume hardware, D-Pad & menu pengurus tersembunyi (`MENU` atau `OK` 5× dalam 3 detik), self-update APK.
- [`apps/remote`](apps/remote) — **SiMasjid Remote** (`id.simasjid.remote`): satu kode sumber untuk **Android APK** dan **Web PWA** mandiri (catatan: Web PWA bawaan juga tersedia langsung di rute `/remote` pada deploy Vercel SiMasjid).

## Menjalankan & Membuild Lokal

Prasyarat: **Node.js >= 22**, **OpenJDK 21** & **Android SDK** (hanya untuk kompilasi APK).

```sh
cd clients
npm install

# Uji unit & pemeriksaan tipe
npm test
npm run typecheck

# Build web/PWA
npm run build

# Build APK Android TV
VITE_TARGET_NATIVE=1 npm run build -w @simasjid/tv
cd apps/tv
npx cap add android            # sekali saja saat pertama
node ../../scripts/terapkan-native.mjs tv
npx cap sync android
cd android && ./gradlew assembleDebug

# Build APK Android Remote
cd ../../..
VITE_TARGET_NATIVE=1 npm run build -w @simasjid/remote
cd apps/remote
npx cap add android            # sekali saja saat pertama
node ../../scripts/terapkan-native.mjs remote
npx cap sync android
cd android && ./gradlew assembleDebug
```

Build APK otomatis juga tersedia via GitHub Actions di [`.github/workflows/build-android-clients.yml`](../.github/workflows/build-android-clients.yml).
