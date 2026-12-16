import { alias } from 'drizzle-orm/pg-core'
import { and, asc, desc, eq, gte, lte, min, or } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { auditKasPos, kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import type { KasKategori, KasPos } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import {
  akhirBulan,
  awalBulan,
  bulanDari,
  daftarBulan,
  dicatatTerlambat,
  ringkasanBulan,
} from './hitung'
import type {
  JenisTransaksi,
  KategoriHitung,
  RingkasanBulan,
  TransaksiHitung,
} from './hitung'

export type TransaksiAdmin = {
  id: string
  tanggal: string
  jenis: JenisTransaksi
  jumlah: number
  posId: number
  posNama: string
  posTujuanId: number | null
  posTujuanNama: string | null
  kategoriId: number | null
  kategoriNama: string | null
  keterangan: string | null
  dibuatOlehNama: string
  dibuatPadaIso: string
  terlambat: boolean
  dibatalkan: null | { olehNama: string; padaIso: string; alasan: string }
}

export type DataHalamanKas = {
  zona: ZonaWaktu
  hariIni: string
  bulan: string
  bulanTersedia: string[]
  pos: KasPos[]
  kategori: KasKategori[]
  ringkasan: RingkasanBulan
  transaksi: TransaksiAdmin[]
  tampilkanKasPublik: boolean
  tampilkanKasSorotan: boolean
  auditSaldoAwal: Array<{
    posNama: string
    saldoAwalLama: number | null
    saldoAwalBaru: number
    olehNama: string | null
    waktuIso: string
  }>
}

const REGEX_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/

export function bulanValid(bulan: string): boolean {
  return REGEX_BULAN.test(bulan)
}

function idPositif(n: number | undefined): number | undefined {
  return n !== undefined && Number.isInteger(n) && n > 0 ? n : undefined
}

export async function muatPos(
  db: Db,
  masjidId: number = 1,
): Promise<KasPos[]> {
  return db
    .select()
    .from(kasPos)
    .where(eq(kasPos.masjidId, masjidId))
    .orderBy(asc(kasPos.urutan), asc(kasPos.id))
}

export async function muatKategori(
  db: Db,
  masjidId: number = 1,
): Promise<KasKategori[]> {
  return db
    .select()
    .from(kasKategori)
    .where(eq(kasKategori.masjidId, masjidId))
    .orderBy(asc(kasKategori.jenis), asc(kasKategori.id))
}

export function kategoriHitung(baris: KasKategori[]): KategoriHitung[] {
  return baris.map((k) => ({
    id: k.id,
    nama: k.nama,
    jenis: k.jenis as 'masuk' | 'keluar',
    kode: k.kode,
  }))
}

/** Kolom yang aman untuk perhitungan; tidak pernah memuat keterangan atau nama pencatat. */
export async function muatTransaksiHitung(
  db: Db,
  filter?: SQL,
  masjidId: number = 1,
): Promise<TransaksiHitung[]> {
  const baris = await db
    .select({
      id: kasTransaksi.id,
      tanggal: kasTransaksi.tanggal,
      jenis: kasTransaksi.jenis,
      jumlah: kasTransaksi.jumlah,
      posId: kasTransaksi.posId,
      posTujuanId: kasTransaksi.posTujuanId,
      kategoriId: kasTransaksi.kategoriId,
      dibatalkanPada: kasTransaksi.dibatalkanPada,
    })
    .from(kasTransaksi)
    .where(and(eq(kasTransaksi.masjidId, masjidId), filter))
  return baris.map(({ dibatalkanPada, jenis, ...sisa }) => ({
    ...sisa,
    jenis: jenis as JenisTransaksi,
    dibatalkan: dibatalkanPada !== null,
  }))
}

/**
 * Bulan yang bisa dipilih: dari tanggal transaksi paling awal (yang dibatalkan
 * ikut dihitung) sampai bulan berjalan; hanya bulan berjalan bila belum ada.
 */
export async function muatBulanTersedia(
  db: Db,
  bulanIni: string,
  masjidId: number = 1,
): Promise<string[]> {
  const [{ pertama }] = await db
    .select({ pertama: min(kasTransaksi.tanggal) })
    .from(kasTransaksi)
    .where(eq(kasTransaksi.masjidId, masjidId))
  const dari = pertama !== null ? bulanDari(pertama) : bulanIni
  return daftarBulan(dari < bulanIni ? dari : bulanIni, bulanIni)
}

/** Bulan yang tidak valid atau tidak tersedia diganti bulan berjalan. */
export function pilihBulan(
  bulan: string | undefined,
  tersedia: string[],
  bulanIni: string,
): string {
  return bulan !== undefined && bulanValid(bulan) && tersedia.includes(bulan)
    ? bulan
    : bulanIni
}

export async function muatHalamanKas(
  db: Db,
  pengguna: PenggunaSesi | null,
  query: { bulan?: string; posId?: number; kategoriId?: number },
  nowMs: number,
): Promise<DataHalamanKas> {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = pengguna?.masjidId ?? 1
  const masjid = await bacaMasjid(db, masjidId)
  if (!masjid) throw new Error('Masjid belum diatur')
  const zona = masjid.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const bulanIni = bulanDari(hariIni)

  const bulanTersedia = await muatBulanTersedia(db, bulanIni, masjidId)
  const bulan = pilihBulan(query.bulan, bulanTersedia, bulanIni)
  const posId = idPositif(query.posId)
  const kategoriId = idPositif(query.kategoriId)

  const pos = await muatPos(db, masjidId)
  const kategori = await muatKategori(db, masjidId)
  const sampaiAkhir = await muatTransaksiHitung(
    db,
    lte(kasTransaksi.tanggal, akhirBulan(bulan)),
    masjidId,
  )
  const ringkasan = ringkasanBulan(pos, sampaiAkhir, bulan)

  const posTujuan = alias(kasPos, 'pos_tujuan')
  const baris = await db
    .select({
      id: kasTransaksi.id,
      tanggal: kasTransaksi.tanggal,
      jenis: kasTransaksi.jenis,
      jumlah: kasTransaksi.jumlah,
      posId: kasTransaksi.posId,
      posNama: kasPos.nama,
      posTujuanId: kasTransaksi.posTujuanId,
      posTujuanNama: posTujuan.nama,
      kategoriId: kasTransaksi.kategoriId,
      kategoriNama: kasKategori.nama,
      keterangan: kasTransaksi.keterangan,
      dibuatOlehNama: kasTransaksi.dibuatOlehNama,
      dibuatPada: kasTransaksi.dibuatPada,
      dibatalkanPada: kasTransaksi.dibatalkanPada,
      dibatalkanOlehNama: kasTransaksi.dibatalkanOlehNama,
      alasanBatal: kasTransaksi.alasanBatal,
    })
    .from(kasTransaksi)
    .innerJoin(kasPos, eq(kasPos.id, kasTransaksi.posId))
    .leftJoin(posTujuan, eq(posTujuan.id, kasTransaksi.posTujuanId))
    .leftJoin(kasKategori, eq(kasKategori.id, kasTransaksi.kategoriId))
    .where(
      and(
        eq(kasTransaksi.masjidId, masjidId),
        gte(kasTransaksi.tanggal, awalBulan(bulan)),
        lte(kasTransaksi.tanggal, akhirBulan(bulan)),
        posId !== undefined
          ? or(
              eq(kasTransaksi.posId, posId),
              eq(kasTransaksi.posTujuanId, posId),
            )
          : undefined,
        kategoriId !== undefined
          ? eq(kasTransaksi.kategoriId, kategoriId)
          : undefined,
      ),
    )
    .orderBy(desc(kasTransaksi.tanggal), desc(kasTransaksi.dibuatPada))

  const transaksi: TransaksiAdmin[] = baris.map((b) => ({
    id: b.id,
    tanggal: b.tanggal,
    jenis: b.jenis as JenisTransaksi,
    jumlah: b.jumlah,
    posId: b.posId,
    posNama: b.posNama,
    posTujuanId: b.posTujuanId,
    posTujuanNama: b.posTujuanNama,
    kategoriId: b.kategoriId,
    kategoriNama: b.kategoriNama,
    keterangan: b.keterangan,
    dibuatOlehNama: b.dibuatOlehNama,
    dibuatPadaIso: b.dibuatPada.toISOString(),
    terlambat: dicatatTerlambat(b.tanggal, b.dibuatPada, zona),
    dibatalkan: b.dibatalkanPada
      ? {
          olehNama: b.dibatalkanOlehNama ?? '',
          padaIso: b.dibatalkanPada.toISOString(),
          alasan: b.alasanBatal ?? '',
        }
      : null,
  }))

  const audit = await db
    .select({
      posNama: kasPos.nama,
      saldoAwalLama: auditKasPos.saldoAwalLama,
      saldoAwalBaru: auditKasPos.saldoAwalBaru,
      olehNama: auditKasPos.olehNama,
      waktu: auditKasPos.waktu,
    })
    .from(auditKasPos)
    .innerJoin(kasPos, eq(kasPos.id, auditKasPos.posId))
    .where(eq(auditKasPos.masjidId, masjidId))
    .orderBy(desc(auditKasPos.waktu), desc(auditKasPos.id))
    .limit(50)

  return {
    zona,
    hariIni,
    bulan,
    bulanTersedia,
    pos,
    kategori,
    ringkasan,
    transaksi,
    tampilkanKasPublik: masjid.tampilkanKasPublik,
    tampilkanKasSorotan: masjid.tampilkanKasSorotan,
    auditSaldoAwal: audit.map(({ waktu, ...a }) => ({
      ...a,
      waktuIso: waktu.toISOString(),
    })),
  }
}
