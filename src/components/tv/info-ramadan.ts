import type { JadwalHari } from '#/lib/jadwal/types'
import { formatHitungMundur } from '#/lib/tv/progres'
import { keEpoch, type ZonaWaktu } from '#/lib/waktu/zona'

export type InfoRamadanTv = {
  jenis: 'buka' | 'imsak'
  label: string
  jam: string
  sisa: string
}

/**
 * Menghitung target hitung mundur Ramadan yang paling relevan pada saat ini:
 * - Sebelum Imsak hari ini -> Menuju Imsak
 * - Antara Imsak s.d. Maghrib hari ini -> Menuju Berbuka (Maghrib)
 * - Sesudah Maghrib hari ini -> Imsak Besok
 */
export function hitungInfoRamadanTv(
  hariIni: JadwalHari,
  besok: JadwalHari,
  nowMs: number,
  zona: ZonaWaktu,
): InfoRamadanTv {
  const imsakMs = keEpoch(hariIni.tanggal, hariIni.imsak, zona)
  const maghribMs = keEpoch(hariIni.tanggal, hariIni.maghrib, zona)

  if (nowMs < imsakMs) {
    return {
      jenis: 'imsak',
      label: 'Menuju Imsak',
      jam: hariIni.imsak,
      sisa: formatHitungMundur(imsakMs - nowMs),
    }
  }
  if (nowMs < maghribMs) {
    return {
      jenis: 'buka',
      label: 'Menuju Berbuka',
      jam: hariIni.maghrib,
      sisa: formatHitungMundur(maghribMs - nowMs),
    }
  }
  const imsakBesokMs = keEpoch(besok.tanggal, besok.imsak, zona)
  return {
    jenis: 'imsak',
    label: 'Imsak Besok',
    jam: besok.imsak,
    sisa: formatHitungMundur(imsakBesokMs - nowMs),
  }
}
