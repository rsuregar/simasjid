# Laporan Akurasi Jadwal Salat Lokal vs Kemenag (`equran.id`) — Fase 0b

Pengujian membandingkan keluaran `hitungJadwal` (`src/lib/jadwal/hitung.ts`) dan `hitungJadwalKemenagLokal` (`clients/packages/klien-core/src/jadwal.ts`) terhadap data acuan Kemenag dari `equran.id/api/v2/shalat` sepanjang **1 tahun penuh (2026, 365 hari)** di **8 kota** perwakilan WIB, WITA, dan WIT (total **2.920 hari / 23.360 waktu salat**).

- **Fixture acuan:** `tests/fixtures/equran/kemenag-8-kota-2026.json`
- **Tes otomatis:** `tests/unit/jadwal/akurasi-kemenag.test.ts`

## Penyesuaian Parameter Hisab (Fase 0b)

Pada pengukuran awal sebelum penyelarasan:
- `imsak`, `subuh`, `terbit`, `ashar`, dan `isya` sudah berselisih `≤ 1 menit` di seluruh 8 kota.
- `dhuha` (sebelumnya `terbit + 25 menit` tetap) berselisih hingga `2 menit` pada 9–76 hari/tahun karena perubahan sudut matahari musiman.
- `dzuhur` (sebelumnya ihtiyat `+2 menit`) berselisih hingga `2 menit` pada 6–54 hari/tahun.
- `maghrib` (sebelumnya ihtiyat `+2 menit` tanpa dip ufuk) berselisih `2 menit` pada 1 hari/tahun di Jakarta, Surabaya, dan Kupang.

Penyesuaian yang diterapkan di `src/lib/jadwal/hitung.ts` dan `clients/packages/klien-core/src/jadwal.ts`:
1. **Dhuha:** dihitung pada ketinggian matahari **4,5°** setelah terbit (`−0,8333°`) + ihtiyat **+2 menit**, dibulatkan ke atas.
2. **Dzuhur:** ihtiyat **+3 menit** (pengaman kulminasi + ihtiyat 2 menit).
3. **Terbit & Maghrib:** koreksi dip ufuk rata-rata kota (~0,5–0,67 menit) sehingga terbit `−2,5 menit` (floor) dan maghrib `+2,67 menit` (ceil).

## Hasil Selisih per Kota (Tahun 2026, 365 Hari)

Format setiap sel: `maksimum selisih (% tepat 0 menit)`.

| Kota | Zona | Hari | Imsak | Subuh | Terbit | Dhuha | Dzuhur | Ashar | Maghrib | Isya | Maks |
| --- | --- | ---: | --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| Banda Aceh | `Asia/Jakarta` | 365 | 1m (96.7%) | 1m (96.7%) | 1m (78.1%) | 1m (97.5%) | 1m (98.4%) | 1m (95.6%) | 1m (95.1%) | 1m (97.8%) | **1m** |
| Medan | `Asia/Jakarta` | 365 | 1m (92.1%) | 1m (92.1%) | 1m (74.8%) | 1m (92.1%) | 1m (93.7%) | 1m (92.3%) | 1m (94.8%) | 1m (91.8%) | **1m** |
| Jakarta | `Asia/Jakarta` | 365 | 1m (94%) | 1m (94%) | 1m (86%) | 1m (93.2%) | 1m (92.9%) | 1m (94%) | 1m (91.8%) | 1m (94%) | **1m** |
| Surabaya | `Asia/Jakarta` | 365 | 1m (87.4%) | 1m (87.4%) | 1m (92.6%) | 1m (85.2%) | 1m (86%) | 1m (83%) | 1m (86.6%) | 1m (84.4%) | **1m** |
| Makassar | `Asia/Makassar` | 365 | 1m (94.8%) | 1m (94.8%) | 1m (78.9%) | 1m (97%) | 1m (95.1%) | 1m (94.5%) | 1m (92.6%) | 1m (92.1%) | **1m** |
| Kupang | `Asia/Makassar` | 365 | 1m (90.7%) | 1m (90.7%) | 1m (88.8%) | 1m (90.7%) | 1m (85.2%) | 1m (87.9%) | 1m (86%) | 1m (90.4%) | **1m** |
| Pontianak | `Asia/Jakarta` | 365 | 1m (92.3%) | 1m (92.3%) | 1m (80.5%) | 1m (89.3%) | 1m (96.2%) | 1m (95.1%) | 1m (92.6%) | 1m (92.3%) | **1m** |
| Jayapura | `Asia/Jayapura` | 365 | 1m (91.2%) | 1m (91.2%) | 1m (84.9%) | 1m (94.5%) | 1m (89.9%) | 1m (92.1%) | 1m (92.1%) | 1m (93.7%) | **1m** |

**Kesimpulan:** Seluruh 8 kota × 365 hari × 8 waktu salat (**0 hari** melebihi 1 menit) memenuhi syarat toleransi **≤ 1 menit** untuk lanjut ke **Fase 1** (*Paket `layar-tv` + layar mandiri di APK*).
