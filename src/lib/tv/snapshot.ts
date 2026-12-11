import { and, asc, gte, lte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { jadwalSalat, ramadan } from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { IqamahMenit, JadwalHari } from '#/lib/jadwal/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export const NAMA_TEMA = [
  'zaitun',
  'kobalt',
  'pualam',
  'bata',
  'arang',
] as const
export type NamaTema = (typeof NAMA_TEMA)[number]

/** Hari ini + 35 hari. */
export const HARI_SNAPSHOT = 36

export type TvSnapshot = {
  versi: 1
  generatedAt: string
  masjid: {
    nama: string
    alamat: string
    lat: number
    lng: number
    zonaWaktu: ZonaWaktu
    koreksiHijriah: number
    tema: NamaTema
  }
  pengaturan: {
    iqamahMenit: IqamahMenit
    durasiSalatMenit: number
    durasiJumatMenit: number
    runningText: string
  }
  jadwal: JadwalHari[]
  ramadan: { mulai: string; selesai: string; perkiraan: boolean } | null
}

const jadiTema = (v: string): NamaTema =>
  (NAMA_TEMA as readonly string[]).includes(v) ? (v as NamaTema) : 'zaitun'

/**
 * Tidak menulis ke DB. `generatedAt` deterministik (waktu data terbaru), bukan
 * jam sekarang, supaya ETag stabil selama data tidak berubah.
 */
export async function buatSnapshot(
  db: Db,
  nowMs: number,
): Promise<TvSnapshot | null> {
  const m = await bacaMasjid(db)
  if (!m) return null
  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const akhir = tambahHari(hariIni, HARI_SNAPSHOT - 1)

  const baris = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(gte(jadwalSalat.tanggal, hariIni), lte(jadwalSalat.tanggal, akhir)),
    )
  const ada = new Map(baris.map((b) => [b.tanggal, b]))

  const jadwal: JadwalHari[] = Array.from({ length: HARI_SNAPSHOT }, (_, i) => {
    const tanggal = tambahHari(hariIni, i)
    const b = ada.get(tanggal)
    const mentah: JadwalHari = b
      ? {
          tanggal,
          imsak: b.imsak,
          subuh: b.subuh,
          terbit: b.terbit,
          dhuha: b.dhuha,
          dzuhur: b.dzuhur,
          ashar: b.ashar,
          maghrib: b.maghrib,
          isya: b.isya,
          sumber: b.sumber as JadwalHari['sumber'],
        }
      : hitungJadwal(tanggal, m.lat, m.lng, zona)
    return terapkanKoreksi(mentah, m.koreksiMenit)
  })

  const periode = await db
    .select()
    .from(ramadan)
    .where(and(gte(ramadan.selesai, hariIni), lte(ramadan.mulai, akhir)))
    .orderBy(asc(ramadan.mulai))
    .limit(1)
  const r = periode.at(0)

  const waktuData = [
    m.dibuatPada,
    m.sinkronBerhasilPada,
    r?.diambilPada,
    ...baris.map((b) => b.diambilPada),
  ].flatMap((d) => (d ? [d.getTime()] : []))

  return {
    versi: 1,
    generatedAt: new Date(Math.max(...waktuData)).toISOString(),
    masjid: {
      nama: m.nama,
      alamat: m.alamat,
      lat: m.lat,
      lng: m.lng,
      zonaWaktu: zona,
      koreksiHijriah: m.koreksiHijriah,
      tema: jadiTema(m.tema),
    },
    pengaturan: {
      iqamahMenit: m.iqamahMenit,
      durasiSalatMenit: m.durasiSalatMenit,
      durasiJumatMenit: m.durasiJumatMenit,
      runningText: m.runningText,
    },
    jadwal,
    ramadan: r
      ? { mulai: r.mulai, selesai: r.selesai, perkiraan: r.perkiraan }
      : null,
  }
}
