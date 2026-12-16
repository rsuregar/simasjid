# SiMasjid Klien — Android TV & Remote (Android APK + Web PWA)

Workspace ini memuat aplikasi klien resmi pendamping backend **SiMasjid** dengan arsitektur dan pipeline build yang selaras dengan **`erapor-cbt`**:
- **React + TypeScript + Vite + Capacitor 7** (Android SDK 23–35)
- **SQLite Native (`SQLiteOpenHelper` WAL + `CursorWindow` 32 MB)** di Android, **IndexedDB** di browser/PWA (`@simasjid/klien-core`)
- **`vite-plugin-pwa`** (Workbox) untuk Web PWA, dan `swPembersihNative()` saat `VITE_TARGET_NATIVE=1`
- **Unduh media native** (`TvNativePlugin.unduhMedia`) ke `files/media/<sha256>.<ext>` agar audio murottal 7 hari bebas dari pembatasan CORS `cdn.equran.id`

## Struktur

- [`packages/klien-core`](packages/klien-core) — kontrak penyimpanan terpadu (`PenyimpananApp`), sinyal adaptif 2-tahap (15 dtk siaga / 2 dtk sesi aktif), ekstraktor URL media 7 hari, dan klien API SiMasjid.
- [`apps/tv`](apps/tv) — **SiMasjid TV** (`id.simasjid.tv` / `.staging`): Android TV Leanback + AOSP STB, `BootReceiver`, `FLAG_KEEP_SCREEN_ON`, `setMediaPlaybackRequiresUserGesture(false)`, `AudioManager` volume hardware, D-Pad & menu pengurus tersembunyi (`MENU` atau `OK` 5× dalam 3 detik), self-update APK.
- [`apps/remote`](apps/remote) — **SiMasjid Remote** (`id.simasjid.remote` / `.staging`): satu kode sumber untuk **Android APK** dan **Web PWA** mandiri (Web PWA bawaan juga tersedia langsung di rute `/remote` pada deploy Vercel SiMasjid).

## Menjalankan & Membuild Lokal

Prasyarat: **Node.js >= 22**, **OpenJDK 21** & **Android SDK** (hanya untuk kompilasi APK).

```sh
cd clients
npm ci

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

## Workflow GitHub Actions (Selaras `erapor-cbt`)

| Workflow | Pemicu | Keluaran |
|---|---|---|
| [`build-android-tv.yml`](../.github/workflows/build-android-tv.yml) | Tag `release-tv-*` / `release-android-tv-*` atau `workflow_dispatch` | `simasjid-tv-android[-staging]-v<versi>-b<build>-<release\|debug>.apk` + `.sha256` (+ GitHub Release pada tag) |
| [`staging-android-tv.yml`](../.github/workflows/staging-android-tv.yml) | `workflow_dispatch` 1-klik | Build staging `id.simasjid.tv.staging` + pra-rilis `staging-tv-<versi>-b<build>` |
| [`build-android-remote.yml`](../.github/workflows/build-android-remote.yml) | Tag `release-remote-*` / `release-android-remote-*` atau `workflow_dispatch` | `simasjid-remote-android[-staging]-v<versi>-b<build>-<release\|debug>.apk` + `.sha256` |
| [`release-clients.yml`](../.github/workflows/release-clients.yml) | Tag `release-all-*` / `release-clients-*` atau `workflow_dispatch` | Quality gate + build kedua APK TV & Remote secara paralel |

### Secrets & Variables GitHub (untuk APK Release Bertanda Tangan)

| Nama | Jenis | Keterangan |
|---|---|---|
| `ANDROID_KEYSTORE_BASE64` | Secret | Isi file `.keystore` / `.jks` di-encode base64 (`base64 -i release.keystore \| tr -d '\n'`) |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | Sandi keystore |
| `ANDROID_KEY_ALIAS` | Secret | Alias kunci signing |
| `ANDROID_KEY_PASSWORD` | Secret | Sandi alias kunci |
| `RELEASE_TOKEN` | Secret *(opsional)* | PAT `Contents: write` bila menerbitkan ke repo rilis publik terpisah; tanpa ini memakai `GITHUB_TOKEN` repo saat ini |
| `RELEASE_REPO` | Variable *(opsional)* | `owner/repo` tujuan rilis; default repo saat ini |
| `VITE_API_URL` | Variable *(opsional)* | URL server SiMasjid bawaan; kosongkan untuk APK open-source universal |

> Tanpa `ANDROID_KEYSTORE_BASE64`, pemicu manual `workflow_dispatch` otomatis fallback ke APK `debug` dengan peringatan, sedangkan tag `release-*` menolak build tanpa keystore agar pembaruan *in-app* (`pasangApk`) tetap konsisten tanda tangannya.
