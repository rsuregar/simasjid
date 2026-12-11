import type { JadwalHari, KoreksiMenit, NamaWaktu } from './types'

const MENIT_HARI = 1440

/** Geser "HH:mm" sebanyak `menit`; hasil dijepit agar tetap di hari yang sama. */
export function geserJam(jam: string, menit: number): string {
  const [h = 0, m = 0] = jam.split(':').map(Number)
  const total = Math.min(MENIT_HARI - 1, Math.max(0, h * 60 + m + menit))
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

/**
 * `dhuha` ikut koreksi `terbit`; `imsak` ikut `subuh` kecuali dikoreksi sendiri.
 * Koreksi imsak 0 dianggap tidak dikoreksi, karena form menyimpan semua isian.
 */
export function terapkanKoreksi(
  hari: JadwalHari,
  koreksi: KoreksiMenit,
): JadwalHari {
  const hasil: JadwalHari = { ...hari }
  const geser = (nama: NamaWaktu, sumber: NamaWaktu) => {
    const menit = koreksi[sumber] ?? 0
    if (menit) hasil[nama] = geserJam(hari[nama], menit)
  }
  geser('subuh', 'subuh')
  geser('terbit', 'terbit')
  geser('dhuha', 'terbit')
  geser('dzuhur', 'dzuhur')
  geser('ashar', 'ashar')
  geser('maghrib', 'maghrib')
  geser('isya', 'isya')
  geser('imsak', koreksi.imsak ? 'imsak' : 'subuh')
  return hasil
}
