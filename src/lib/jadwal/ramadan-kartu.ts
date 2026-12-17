import { bacaJadwalRentang } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { hariAntara } from './ramadan'
import { bacaRamadanTerdekat } from './ramadan-db'

export type BarisImsakiyah = { hariKe: number; jadwal: JadwalHari }

/** Data kartu "Perkiraan Ramadan" di /admin/jadwal. Semua tanggal 'YYYY-MM-DD' zona masjid. */
export type DataKartuRamadan = {
  perkiraan: boolean
  selisihHari: number
  /** Awal Ramadan menurut eQuran/Kemenag (belum digeser). */
  mulaiAsli: string
  /** Awal dan akhir yang dipakai TV (sudah digeser). */
  mulai: string
  selesai: string
  /** Hari menuju awal Ramadan; null bila sudah berjalan. */
  hariLagi: number | null
  /** Hari ke-n Ramadan; null bila belum mulai. */
  hariKe: number | null
  imsakiyah: BarisImsakiyah[]
}

export async function bacaKartuRamadan(
  db: Db,
  nowMs: number,
  masjidId: number,
): Promise<DataKartuRamadan | null> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) return null
  const hariIni = tanggalDiZona(nowMs, m.zonaWaktu as ZonaWaktu)
  const r = await bacaRamadanTerdekat(db, hariIni, m.ramadanSelisihHari)
  if (!r) return null

  const panjang = hariAntara(r.mulai, r.selesai) + 1
  const jadwal = await bacaJadwalRentang(db, r.mulai, panjang, masjidId)
  const sebelum = hariAntara(hariIni, r.mulai)

  return {
    perkiraan: r.perkiraan,
    selisihHari: m.ramadanSelisihHari,
    mulaiAsli: r.mulaiAsli,
    mulai: r.mulai,
    selesai: r.selesai,
    hariLagi: sebelum > 0 ? sebelum : null,
    hariKe: sebelum > 0 ? null : -sebelum + 1,
    imsakiyah: jadwal.map((j, i) => ({ hariKe: i + 1, jadwal: j })),
  }
}
