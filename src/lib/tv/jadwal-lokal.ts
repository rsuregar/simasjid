import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { tambahHari } from '#/lib/waktu/zona'

export type JadwalTiga = {
  kemarin: JadwalHari
  hariIni: JadwalHari
  besok: JadwalHari
  /** true bila hari ini atau besok dihitung di perangkat (cache habis). */
  perkiraanLokal: boolean
}

/**
 * Jadwal kemarin/hari ini/besok dari snapshot. Hari yang tidak ada di cache
 * (TV lama tak tersambung) dihitung lokal dengan parameter Kemenag plus koreksi
 * admin bila tersimpan; tidak pernah memakai jadwal hari lain.
 */
export function jadwalDenganPerkiraan(
  snapshot: TvSnapshot,
  hariIniTanggal: string,
): JadwalTiga {
  const { lat, lng, zonaWaktu, koreksiMenit } = snapshot.masjid
  const cari = (tanggal: string) =>
    snapshot.jadwal.find((j) => j.tanggal === tanggal)
  const hitung = (tanggal: string) =>
    terapkanKoreksi(
      hitungJadwal(tanggal, lat, lng, zonaWaktu),
      koreksiMenit ?? {},
    )

  const hariIniAda = cari(hariIniTanggal)
  const besokAda = cari(tambahHari(hariIniTanggal, 1))
  const kemarinTanggal = tambahHari(hariIniTanggal, -1)
  return {
    kemarin: cari(kemarinTanggal) ?? hitung(kemarinTanggal),
    hariIni: hariIniAda ?? hitung(hariIniTanggal),
    besok: besokAda ?? hitung(tambahHari(hariIniTanggal, 1)),
    perkiraanLokal: !hariIniAda || !besokAda,
  }
}
