import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import type { TvSiaranItem, TvSnapshot } from '#/lib/tv/snapshot'
import { formatHijriah } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { bangunDaftarJadwal, type ItemJadwal } from './BarisJadwal'

export type InfoWaktuYoutube = {
  jam: string
  detik: string
  hijri: string
  labelTarget: string
  hitungMundur: string
  progres: number
  daftarJadwal: ItemJadwal[]
  /** Jam selesai siaran (`HH:MM`), kosong bila tanggalnya tak terbaca. */
  selesaiJam: string
}

/** Data jam, hitung mundur, dan jadwal yang dibagi kedua tata letak YouTube. */
export function hitungInfoWaktuYoutube({
  snapshot,
  siaran,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
}: {
  snapshot: TvSnapshot
  siaran: Pick<TvSiaranItem, 'selesai'>
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
}): InfoWaktuYoutube {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const labelTarget =
    keadaan.jenis === 'menjelang'
      ? `Adzan ${namaTarget} dalam`
      : ramadan && !isBesok && keadaan.berikutnya.waktu === 'maghrib'
        ? 'Menuju berbuka'
        : `Menuju ${namaTarget}`

  const selesaiMs = Date.parse(siaran.selesai)

  return {
    jam: jamPenuh.slice(0, 5),
    detik: jamPenuh.slice(6, 8),
    hijri: formatHijriah(hariIni.tanggal, snapshot.masjid.koreksiHijriah),
    labelTarget,
    hitungMundur: formatHitungMundur(keadaan.berikutnya.ms - nowMs),
    progres: hitungProgres(keadaan.sebelumnyaMs, keadaan.berikutnya.ms, nowMs),
    daftarJadwal: bangunDaftarJadwal({
      hariIni,
      besok,
      berikutnyaWaktu: keadaan.berikutnya.waktu,
      isBesok,
      isJumat,
      ramadan,
      iqamahMenit: snapshot.pengaturan.iqamahMenit,
    }),
    selesaiJam: Number.isNaN(selesaiMs)
      ? ''
      : jamDiZona(selesaiMs, zona).slice(0, 5),
  }
}
