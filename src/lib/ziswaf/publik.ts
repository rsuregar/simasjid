import { and, desc, eq, isNull, ne } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  kurbanDistribusi,
  kurbanHewan,
  kurbanPeriode,
  kurbanPeserta,
  zakatPeriode,
  zakatSalur,
  zakatTerima,
} from '#/lib/db/schema'

export type TvRingkasanZakat = {
  periodeNama: string
  totalJiwa: number
  totalBerasGram: number
  totalUangRp: number
  tersalurkanBerasGram: number
  tersalurkanUangRp: number
  jumlahMustahik: number
}

export type TvRingkasanKurban = {
  periodeNama: string
  jumlahSapiKerbau: number
  jumlahKambingDomba: number
  slotTersedia: number
  totalPaketDistribusi: number
}

export type TvZiswaf = {
  zakat: TvRingkasanZakat | null
  kurban: TvRingkasanKurban | null
}

/**
 * Mengembalikan agregat ZISWAF & Kurban untuk layar TV (ZERO PII: tanpa nama
 * muzakki, mustahik, maupun shohibul qurban). Hanya mengembalikan periode yang
 * aktif DAN `tampilDiTv = true`.
 */
export async function ringkasanZiswafTv(
  db: Db,
  masjidId: number = 1,
): Promise<{ ziswaf: TvZiswaf | null; terakhirDiubah: Date | null }> {
  const [periodeZakatRow, periodeKurbanRow] = await Promise.all([
    db
      .select()
      .from(zakatPeriode)
      .where(
        and(
          eq(zakatPeriode.masjidId, masjidId),
          eq(zakatPeriode.aktif, true),
          eq(zakatPeriode.tampilDiTv, true),
        ),
      )
      .orderBy(desc(zakatPeriode.id))
      .limit(1)
      .then((r) => r.at(0) ?? null),
    db
      .select()
      .from(kurbanPeriode)
      .where(
        and(
          eq(kurbanPeriode.masjidId, masjidId),
          eq(kurbanPeriode.aktif, true),
          eq(kurbanPeriode.tampilDiTv, true),
        ),
      )
      .orderBy(desc(kurbanPeriode.id))
      .limit(1)
      .then((r) => r.at(0) ?? null),
  ])

  if (!periodeZakatRow && !periodeKurbanRow) {
    return { ziswaf: null, terakhirDiubah: null }
  }

  const waktu: number[] = []
  let zakat: TvRingkasanZakat | null = null
  let kurban: TvRingkasanKurban | null = null

  if (periodeZakatRow) {
    waktu.push(periodeZakatRow.dibuatPada.getTime())
    const [terimaRows, salurRows] = await Promise.all([
      db
        .select({
          jumlahJiwa: zakatTerima.jumlahJiwa,
          beratBerasGram: zakatTerima.beratBerasGram,
          nominalRp: zakatTerima.nominalRp,
          dibuatPada: zakatTerima.dibuatPada,
          dibatalkanPada: zakatTerima.dibatalkanPada,
        })
        .from(zakatTerima)
        .where(
          and(
            eq(zakatTerima.masjidId, masjidId),
            eq(zakatTerima.periodeId, periodeZakatRow.id),
          ),
        ),
      db
        .select({
          beratBerasGram: zakatSalur.beratBerasGram,
          nominalRp: zakatSalur.nominalRp,
          status: zakatSalur.status,
          dibuatPada: zakatSalur.dibuatPada,
          dibatalkanPada: zakatSalur.dibatalkanPada,
        })
        .from(zakatSalur)
        .where(
          and(
            eq(zakatSalur.masjidId, masjidId),
            eq(zakatSalur.periodeId, periodeZakatRow.id),
          ),
        ),
    ])

    let totalJiwa = 0
    let totalBerasGram = 0
    let totalUangRp = 0
    for (const t of terimaRows) {
      waktu.push(t.dibuatPada.getTime())
      if (t.dibatalkanPada) {
        waktu.push(t.dibatalkanPada.getTime())
        continue
      }
      totalJiwa += t.jumlahJiwa
      totalBerasGram += t.beratBerasGram
      totalUangRp += t.nominalRp
    }

    let tersalurkanBerasGram = 0
    let tersalurkanUangRp = 0
    let jumlahMustahik = 0
    for (const s of salurRows) {
      waktu.push(s.dibuatPada.getTime())
      if (s.dibatalkanPada || s.status === 'batal') {
        if (s.dibatalkanPada) waktu.push(s.dibatalkanPada.getTime())
        continue
      }
      if (s.status === 'tersalurkan') {
        tersalurkanBerasGram += s.beratBerasGram
        tersalurkanUangRp += s.nominalRp
        jumlahMustahik += 1
      }
    }

    zakat = {
      periodeNama: periodeZakatRow.nama,
      totalJiwa,
      totalBerasGram,
      totalUangRp,
      tersalurkanBerasGram,
      tersalurkanUangRp,
      jumlahMustahik,
    }
  }

  if (periodeKurbanRow) {
    waktu.push(periodeKurbanRow.dibuatPada.getTime())
    const [hewanRows, pesertaRows, distRows] = await Promise.all([
      db
        .select({
          id: kurbanHewan.id,
          jenis: kurbanHewan.jenis,
          kapasitasPeserta: kurbanHewan.kapasitasPeserta,
          status: kurbanHewan.status,
          dibuatPada: kurbanHewan.dibuatPada,
        })
        .from(kurbanHewan)
        .where(
          and(
            eq(kurbanHewan.masjidId, masjidId),
            eq(kurbanHewan.periodeId, periodeKurbanRow.id),
          ),
        ),
      db
        .select({
          hewanId: kurbanPeserta.hewanId,
          statusBayar: kurbanPeserta.statusBayar,
          dibuatPada: kurbanPeserta.dibuatPada,
          dibatalkanPada: kurbanPeserta.dibatalkanPada,
        })
        .from(kurbanPeserta)
        .where(
          and(
            eq(kurbanPeserta.masjidId, masjidId),
            eq(kurbanPeserta.periodeId, periodeKurbanRow.id),
            isNull(kurbanPeserta.dibatalkanPada),
            ne(kurbanPeserta.statusBayar, 'batal'),
          ),
        ),
      db
        .select({
          jumlahPaket: kurbanDistribusi.jumlahPaket,
          dibuatPada: kurbanDistribusi.dibuatPada,
        })
        .from(kurbanDistribusi)
        .where(
          and(
            eq(kurbanDistribusi.masjidId, masjidId),
            eq(kurbanDistribusi.periodeId, periodeKurbanRow.id),
          ),
        ),
    ])

    const terisiPerHewan = new Map<number, number>()
    for (const p of pesertaRows) {
      waktu.push(p.dibuatPada.getTime())
      terisiPerHewan.set(p.hewanId, (terisiPerHewan.get(p.hewanId) ?? 0) + 1)
    }

    let jumlahSapiKerbau = 0
    let jumlahKambingDomba = 0
    let slotTersedia = 0
    for (const h of hewanRows) {
      waktu.push(h.dibuatPada.getTime())
      if (h.jenis === 'sapi' || h.jenis === 'kerbau') jumlahSapiKerbau += 1
      else jumlahKambingDomba += 1
      if (h.status === 'terbuka') {
        slotTersedia += Math.max(
          0,
          h.kapasitasPeserta - (terisiPerHewan.get(h.id) ?? 0),
        )
      }
    }

    let totalPaketDistribusi = 0
    for (const d of distRows) {
      waktu.push(d.dibuatPada.getTime())
      totalPaketDistribusi += d.jumlahPaket
    }

    kurban = {
      periodeNama: periodeKurbanRow.nama,
      jumlahSapiKerbau,
      jumlahKambingDomba,
      slotTersedia,
      totalPaketDistribusi,
    }
  }

  return {
    ziswaf: { zakat, kurban },
    terakhirDiubah:
      waktu.length > 0
        ? new Date(waktu.reduce((a, b) => (b > a ? b : a)))
        : null,
  }
}
