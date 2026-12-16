import { and, asc, desc, eq, gte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  pengurusDkm,
  petugasHarianKhusus,
  petugasHarianPola,
  piketLog,
  piketMarbot,
} from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import type { WaktuHarian } from './skema'

export type DataHalamanDkm = {
  hariIni: string
  tampilkanPetugasHarianTv: boolean
  pola: Array<{
    id: number
    hari: number
    waktu: WaktuHarian
    imam: string | null
    muadzin: string | null
  }>
  khusus: Array<{
    id: number
    tanggal: string
    waktu: WaktuHarian
    imam: string | null
    muadzin: string | null
    catatan: string | null
  }>
  piket: Array<{
    id: number
    namaPetugas: string
    hari: number | null
    shift: string
    area: string
    catatan: string | null
    aktif: boolean
    selesaiHariIni: boolean
    catatanLogHariIni: string | null
  }>
  pengurus: Array<{
    id: number
    nama: string
    jabatan: string
    bidang: string | null
    periode: string | null
    fotoUrl: string | null
    urutan: number
    tampilPublik: boolean
  }>
}

export async function muatHalamanDkm(
  db: Db,
  masjidId: number,
  nowMs: number = Date.now(),
): Promise<DataHalamanDkm> {
  const m = await bacaMasjid(db, masjidId)
  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)

  const [polaRows, khususRows, piketRows, logRows, pengurusRows] =
    await Promise.all([
      db
        .select()
        .from(petugasHarianPola)
        .where(eq(petugasHarianPola.masjidId, masjidId))
        .orderBy(asc(petugasHarianPola.hari), asc(petugasHarianPola.id)),
      db
        .select()
        .from(petugasHarianKhusus)
        .where(
          and(
            eq(petugasHarianKhusus.masjidId, masjidId),
            gte(petugasHarianKhusus.tanggal, hariIni),
          ),
        )
        .orderBy(asc(petugasHarianKhusus.tanggal), asc(petugasHarianKhusus.id)),
      db
        .select()
        .from(piketMarbot)
        .where(eq(piketMarbot.masjidId, masjidId))
        .orderBy(desc(piketMarbot.aktif), asc(piketMarbot.id)),
      db
        .select()
        .from(piketLog)
        .where(
          and(eq(piketLog.masjidId, masjidId), eq(piketLog.tanggal, hariIni)),
        ),
      db
        .select()
        .from(pengurusDkm)
        .where(eq(pengurusDkm.masjidId, masjidId))
        .orderBy(asc(pengurusDkm.urutan), asc(pengurusDkm.id)),
    ])

  const logByPiketId = new Map(logRows.map((l) => [l.piketId, l]))

  return {
    hariIni,
    tampilkanPetugasHarianTv: Boolean(m?.tampilkanPetugasHarianTv),
    pola: polaRows.map((r) => ({
      id: r.id,
      hari: r.hari,
      waktu: r.waktu as WaktuHarian,
      imam: r.imam,
      muadzin: r.muadzin,
    })),
    khusus: khususRows.map((r) => ({
      id: r.id,
      tanggal: r.tanggal,
      waktu: r.waktu as WaktuHarian,
      imam: r.imam,
      muadzin: r.muadzin,
      catatan: r.catatan,
    })),
    piket: piketRows.map((p) => {
      const log = logByPiketId.get(p.id)
      return {
        id: p.id,
        namaPetugas: p.namaPetugas,
        hari: p.hari,
        shift: p.shift,
        area: p.area,
        catatan: p.catatan,
        aktif: p.aktif,
        selesaiHariIni: Boolean(log?.selesai),
        catatanLogHariIni: log?.catatan ?? null,
      }
    }),
    pengurus: pengurusRows.map((d) => ({
      id: d.id,
      nama: d.nama,
      jabatan: d.jabatan,
      bidang: d.bidang,
      periode: d.periode,
      fotoUrl: d.fotoUrl,
      urutan: d.urutan,
      tampilPublik: d.tampilPublik,
    })),
  }
}
