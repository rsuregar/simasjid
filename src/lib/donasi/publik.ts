import { and, asc, eq, ne } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { kasPos, kasTransaksi, programDonasi } from '#/lib/db/schema'
import {
  saldoPos,
  type JenisTransaksi,
  type PosHitung,
  type TransaksiHitung,
} from '#/lib/kas/hitung'
import { bacaMasjid } from '#/lib/masjid/repo'
import { hitungPersenDonasi, type ModeHitungDonasi, type StatusDonasi } from './skema'

export type TvProgramDonasi = {
  id: number
  slug: string
  judul: string
  deskripsi: string | null
  targetRp: number
  terkumpulRp: number
  persenAktual: number
  persenBar: number
  status: StatusDonasi
  mulaiTanggal: string
  targetTanggal: string | null
  sorot: boolean
  qris: {
    url: string
    penerima: string
    ajakan: string | null
  } | null
}

export function hitungTerkumpulProgram(
  program: {
    danaAwalRp: number
    kasPosId: number | null
    modeHitung: ModeHitungDonasi
    mulaiTanggal: string
  },
  posById: Map<number, PosHitung>,
  transaksi: TransaksiHitung[],
): number {
  if (!program.kasPosId) return program.danaAwalRp
  const pos = posById.get(program.kasPosId)
  if (!pos) return program.danaAwalRp

  if (program.modeHitung === 'saldo_pos') {
    return Math.max(0, program.danaAwalRp + saldoPos(pos, transaksi))
  }

  // mode 'total_masuk': jumlah transaksi masuk aktif pada pos ini sejak mulaiTanggal
  let masuk = 0
  for (const t of transaksi) {
    if (
      !t.dibatalkan &&
      t.jenis === 'masuk' &&
      t.posId === pos.id &&
      t.tanggal >= program.mulaiTanggal
    ) {
      masuk += t.jumlah
    }
  }
  return program.danaAwalRp + masuk
}

async function muatProgramTerhitung(
  db: Db,
  masjidId: number,
  hanyaTv: boolean,
): Promise<{
  items: TvProgramDonasi[]
  terakhirDiubah: Date | null
}> {
  const [m, rows] = await Promise.all([
    bacaMasjid(db, masjidId),
    db
      .select()
      .from(programDonasi)
      .where(
        hanyaTv
          ? and(
              eq(programDonasi.masjidId, masjidId),
              ne(programDonasi.status, 'arsip'),
              eq(programDonasi.tampilDiTv, true),
            )
          : and(
              eq(programDonasi.masjidId, masjidId),
              ne(programDonasi.status, 'arsip'),
            ),
      )
      .orderBy(asc(programDonasi.urutan), asc(programDonasi.id)),
  ])

  if (rows.length === 0) {
    return { items: [], terakhirDiubah: null }
  }

  const butuhKas = rows.some((r) => r.kasPosId !== null)
  const [posRows, txRows] = butuhKas
    ? await Promise.all([
        db.select().from(kasPos).where(eq(kasPos.masjidId, masjidId)),
        db
          .select()
          .from(kasTransaksi)
          .where(eq(kasTransaksi.masjidId, masjidId)),
      ])
    : [[], []]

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

  const qrisFallback =
    m && m.qrisTampil && m.qrisUrl && m.qrisPenerima
      ? {
          url: m.qrisUrl,
          penerima: m.qrisPenerima,
          ajakan: m.qrisAjakan ?? null,
        }
      : null

  const waktuMs: number[] = []
  for (const r of rows) waktuMs.push(r.diperbaruiPada.getTime())
  for (const t of txRows) {
    waktuMs.push(t.dibuatPada.getTime())
    if (t.dibatalkanPada) waktuMs.push(t.dibatalkanPada.getTime())
  }

  const items: TvProgramDonasi[] = rows.map((r) => {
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
    const qris = r.qrisUrl
      ? {
          url: r.qrisUrl,
          penerima: r.qrisPenerima || m?.nama || 'Masjid',
          ajakan: r.qrisAjakan ?? null,
        }
      : qrisFallback

    return {
      id: r.id,
      slug: r.slug,
      judul: r.judul,
      deskripsi: r.deskripsi,
      targetRp: r.targetRp,
      terkumpulRp,
      persenAktual,
      persenBar,
      status: r.status as StatusDonasi,
      mulaiTanggal: r.mulaiTanggal,
      targetTanggal: r.targetTanggal,
      sorot: r.sorotTv,
      qris,
    }
  })

  return {
    items,
    terakhirDiubah:
      waktuMs.length > 0
        ? new Date(waktuMs.reduce((a, b) => (b > a ? b : a)))
        : null,
  }
}

export async function ringkasanDonasiTv(
  db: Db,
  masjidId: number = 1,
): Promise<{
  programDonasi: TvProgramDonasi[]
  terakhirDiubah: Date | null
}> {
  const { items, terakhirDiubah } = await muatProgramTerhitung(db, masjidId, true)
  return { programDonasi: items, terakhirDiubah }
}

export async function daftarDonasiPublik(
  db: Db,
  masjidId: number = 1,
): Promise<TvProgramDonasi[]> {
  const { items } = await muatProgramTerhitung(db, masjidId, false)
  return items
}
