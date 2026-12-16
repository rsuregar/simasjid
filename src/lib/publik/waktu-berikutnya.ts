import type { JadwalHari } from '#/lib/jadwal/types'
import { keEpoch, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export type WaktuPublik =
  'subuh' | 'terbit' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya'

export const URUTAN_WAKTU_PUBLIK: readonly WaktuPublik[] = [
  'subuh',
  'terbit',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

/**
 * Mencari waktu berikutnya pada jadwal hari ini di zona masjid.
 * Waktu yang tepat pada detik pergantian dihitung sudah terlewati.
 * Setelah Isya mengembalikan Subuh besok (`besok: true`).
 */
export function cariWaktuBerikutnya(
  jadwal: JadwalHari[],
  nowMs: number,
  zona: ZonaWaktu,
): { waktu: WaktuPublik; besok: boolean } {
  const hariIni = tanggalDiZona(nowMs, zona)
  const jadwalHariIni = jadwal.find((j) => j.tanggal === hariIni) ?? jadwal[0]
  if (!jadwalHariIni) {
    return { waktu: 'subuh', besok: false }
  }

  for (const waktu of URUTAN_WAKTU_PUBLIK) {
    const epoch = keEpoch(jadwalHariIni.tanggal, jadwalHariIni[waktu], zona)
    if (epoch > nowMs) {
      return { waktu, besok: false }
    }
  }

  return { waktu: 'subuh', besok: true }
}
