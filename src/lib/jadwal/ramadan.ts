import { tambahHari } from '#/lib/waktu/zona'

/** Periode Ramadan: tanggal 'YYYY-MM-DD' di zona waktu masjid. */
export type PeriodeRamadan = { mulai: string; selesai: string }

/**
 * Geser awal dan akhir Ramadan sebanyak `selisihHari` (negatif = lebih awal).
 * Keduanya bergeser sama banyak sehingga panjang Ramadan tetap.
 */
export function geserPeriodeRamadan<T extends PeriodeRamadan>(
  periode: T,
  selisihHari: number,
): T {
  if (selisihHari === 0) return periode
  return {
    ...periode,
    mulai: tambahHari(periode.mulai, selisihHari),
    selesai: tambahHari(periode.selesai, selisihHari),
  }
}

/** True bila `tanggal` berada dalam periode (batas awal dan akhir termasuk). */
export function apakahRamadan(
  tanggal: string,
  periode: PeriodeRamadan | null | undefined,
): boolean {
  return !!periode && tanggal >= periode.mulai && tanggal <= periode.selesai
}

const MS_HARI = 86_400_000

function epochUtc(tanggal: string): number {
  const [y, m, d] = tanggal.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** Jumlah hari dari `dari` ke `ke` (string 'YYYY-MM-DD'); negatif bila `ke` lebih awal. */
export function hariAntara(dari: string, ke: string): number {
  return Math.round((epochUtc(ke) - epochUtc(dari)) / MS_HARI)
}
