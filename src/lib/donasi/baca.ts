import { asc, eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { kasPos, kasTransaksi, programDonasi } from '#/lib/db/schema'
import type { JenisTransaksi, PosHitung, TransaksiHitung } from '#/lib/kas/hitung'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import { hitungTerkumpulProgram } from './publik'
import {
  hitungPersenDonasi,
  type ModeHitungDonasi,
  type StatusDonasi,
} from './skema'

export type ProgramDonasiAdminView = {
  id: number
  slug: string
  judul: string
  deskripsi: string | null
  targetRp: number
  danaAwalRp: number
  terkumpulRp: number
  persenAktual: number
  persenBar: number
  kasPosId: number | null
  kasPosNama: string | null
  modeHitung: ModeHitungDonasi
  qrisUrl: string | null
  qrisPenerima: string | null
  qrisAjakan: string | null
  mulaiTanggal: string
  targetTanggal: string | null
  status: StatusDonasi
  tampilDiTv: boolean
  sorotTv: boolean
  urutan: number
}

export type DataHalamanDonasi = {
  hariIni: string
  punyaQrisMasjid: boolean
  daftarPos: Array<{ id: number; nama: string; aktif: boolean }>
  program: ProgramDonasiAdminView[]
}

export async function muatHalamanDonasi(
  db: Db,
  masjidId: number,
  nowMs: number = Date.now(),
): Promise<DataHalamanDonasi> {
  const [m, posRows, txRows, programRows] = await Promise.all([
    bacaMasjid(db, masjidId),
    db
      .select()
      .from(kasPos)
      .where(eq(kasPos.masjidId, masjidId))
      .orderBy(asc(kasPos.urutan), asc(kasPos.id)),
    db.select().from(kasTransaksi).where(eq(kasTransaksi.masjidId, masjidId)),
    db
      .select()
      .from(programDonasi)
      .where(eq(programDonasi.masjidId, masjidId))
      .orderBy(asc(programDonasi.urutan), asc(programDonasi.id)),
  ])

  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)

  const posById = new Map<number, PosHitung>(
    posRows.map((p) => [
      p.id,
      {
        id: p.id,
        nama: p.nama,
        saldoAwal: p.saldoAwal,
        saldoAwalTanggal: p.saldoAwalTanggal,
        aktif: p.aktif,
        urutan: p.urutan,
      },
    ]),
  )

  const transaksi: TransaksiHitung[] = txRows.map((t) => ({
    id: t.id,
    tanggal: t.tanggal,
    jenis: t.jenis as JenisTransaksi,
    jumlah: t.jumlah,
    posId: t.posId,
    posTujuanId: t.posTujuanId,
    kategoriId: t.kategoriId,
    dibatalkan: t.dibatalkanPada !== null,
  }))

  return {
    hariIni,
    punyaQrisMasjid: Boolean(m?.qrisTampil && m?.qrisUrl && m?.qrisPenerima),
    daftarPos: posRows.map((p) => ({
      id: p.id,
      nama: p.nama,
      aktif: p.aktif,
    })),
    program: programRows.map((r) => {
      const terkumpulRp = hitungTerkumpulProgram(
        {
          danaAwalRp: r.danaAwalRp,
          kasPosId: r.kasPosId,
          modeHitung: r.modeHitung as ModeHitungDonasi,
          mulaiTanggal: r.mulaiTanggal,
        },
        posById,
        transaksi,
      )
      const { persenAktual, persenBar } = hitungPersenDonasi(
        terkumpulRp,
        r.targetRp,
      )
      return {
        id: r.id,
        slug: r.slug,
        judul: r.judul,
        deskripsi: r.deskripsi,
        targetRp: r.targetRp,
        danaAwalRp: r.danaAwalRp,
        terkumpulRp,
        persenAktual,
        persenBar,
        kasPosId: r.kasPosId,
        kasPosNama: r.kasPosId ? (posById.get(r.kasPosId)?.nama ?? null) : null,
        modeHitung: r.modeHitung as ModeHitungDonasi,
        qrisUrl: r.qrisUrl,
        qrisPenerima: r.qrisPenerima,
        qrisAjakan: r.qrisAjakan,
        mulaiTanggal: r.mulaiTanggal,
        targetTanggal: r.targetTanggal,
        status: r.status as StatusDonasi,
        tampilDiTv: r.tampilDiTv,
        sorotTv: r.sorotTv,
        urutan: r.urutan,
      }
    }),
  }
}
