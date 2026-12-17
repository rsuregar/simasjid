import { and, asc, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { pastikanPeran, type PenggunaSesi } from '#/lib/admin/aksi'
import { donaturTetap, mustahikDirektori } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'

export const DAFTAR_ASNAF = [
  'fakir',
  'miskin',
  'amil',
  'muallaf',
  'riqab',
  'gharim',
  'fisabilillah',
  'ibnu_sabil',
] as const

export type JenisAsnaf = (typeof DAFTAR_ASNAF)[number]

export const LABEL_ASNAF: Record<JenisAsnaf, string> = {
  fakir: 'Fakir',
  miskin: 'Miskin',
  amil: 'Amil',
  muallaf: 'Muallaf',
  riqab: 'Riqab',
  gharim: 'Gharim',
  fisabilillah: 'Fisabilillah',
  ibnu_sabil: 'Ibnu Sabil',
}

export const SkemaMustahik = z.object({
  id: z.number().int().positive().optional(),
  nama: z.string().trim().min(2, 'Nama mustahik minimal 2 karakter').max(120),
  asnaf: z.enum(DAFTAR_ASNAF, { error: 'Kategori asnaf tidak valid' }),
  alamat: z
    .string()
    .trim()
    .max(240)
    .nullable()
    .optional()
    .transform((v) => v || null),
  kontak: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .optional()
    .transform((v) => v || null),
  jumlahTanggungan: z.coerce.number().int().min(1).max(30).default(1),
  catatan: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .transform((v) => v || null),
  aktif: z.boolean().default(true),
})

export const SkemaDonaturTetap = z.object({
  id: z.number().int().positive().optional(),
  nama: z.string().trim().min(2, 'Nama donatur minimal 2 karakter').max(120),
  kontak: z
    .string()
    .trim()
    .max(60)
    .nullable()
    .optional()
    .transform((v) => v || null),
  nominalBulananRp: z.coerce
    .number()
    .int()
    .min(0)
    .max(1_000_000_000)
    .default(0),
  posTujuan: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .optional()
    .transform((v) => v || null),
  tanggalJatuhTempo: z.coerce.number().int().min(1).max(28).default(5),
  catatan: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .transform((v) => v || null),
  aktif: z.boolean().default(true),
})

export type DataHalamanJamaah = {
  mustahik: Array<{
    id: number
    nama: string
    asnaf: JenisAsnaf
    alamat: string | null
    kontak: string | null
    jumlahTanggungan: number
    catatan: string | null
    aktif: boolean
  }>
  donatur: Array<{
    id: number
    nama: string
    kontak: string | null
    nominalBulananRp: number
    posTujuan: string | null
    tanggalJatuhTempo: number
    catatan: string | null
    aktif: boolean
  }>
  ringkasan: {
    mustahikAktif: number
    totalJiwaMustahik: number
    donaturAktif: number
    komitmenBulananRp: number
  }
}

export async function muatHalamanJamaah(
  db: Db,
  masjidId: number,
): Promise<DataHalamanJamaah> {
  const [mustahikRows, donaturRows] = await Promise.all([
    db
      .select()
      .from(mustahikDirektori)
      .where(eq(mustahikDirektori.masjidId, masjidId))
      .orderBy(desc(mustahikDirektori.aktif), asc(mustahikDirektori.nama)),
    db
      .select()
      .from(donaturTetap)
      .where(eq(donaturTetap.masjidId, masjidId))
      .orderBy(desc(donaturTetap.aktif), asc(donaturTetap.nama)),
  ])

  const mustahikAktifRows = mustahikRows.filter((m) => m.aktif)
  const donaturAktifRows = donaturRows.filter((d) => d.aktif)

  return {
    mustahik: mustahikRows.map((m) => ({
      id: m.id,
      nama: m.nama,
      asnaf: m.asnaf as JenisAsnaf,
      alamat: m.alamat,
      kontak: m.kontak,
      jumlahTanggungan: m.jumlahTanggungan,
      catatan: m.catatan,
      aktif: m.aktif,
    })),
    donatur: donaturRows.map((d) => ({
      id: d.id,
      nama: d.nama,
      kontak: d.kontak,
      nominalBulananRp: d.nominalBulananRp,
      posTujuan: d.posTujuan,
      tanggalJatuhTempo: d.tanggalJatuhTempo,
      catatan: d.catatan,
      aktif: d.aktif,
    })),
    ringkasan: {
      mustahikAktif: mustahikAktifRows.length,
      totalJiwaMustahik: mustahikAktifRows.reduce(
        (acc, m) => acc + m.jumlahTanggungan,
        0,
      ),
      donaturAktif: donaturAktifRows.length,
      komitmenBulananRp: donaturAktifRows.reduce(
        (acc, d) => acc + d.nominalBulananRp,
        0,
      ),
    },
  }
}

export async function jalankanSimpanMustahik(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const data = SkemaMustahik.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(mustahikDirektori)
      .set({
        nama: data.nama,
        asnaf: data.asnaf,
        alamat: data.alamat,
        kontak: data.kontak,
        jumlahTanggungan: data.jumlahTanggungan,
        catatan: data.catatan,
        aktif: data.aktif,
      })
      .where(
        and(
          eq(mustahikDirektori.id, data.id),
          eq(mustahikDirektori.masjidId, masjidId),
        ),
      )
      .returning()
    if (!diperbarui) throw new Error('Data mustahik tidak ditemukan')
    return diperbarui
  }

  const [baru] = await db
    .insert(mustahikDirektori)
    .values({
      masjidId,
      nama: data.nama,
      asnaf: data.asnaf,
      alamat: data.alamat,
      kontak: data.kontak,
      jumlahTanggungan: data.jumlahTanggungan,
      catatan: data.catatan,
      aktif: data.aktif,
    })
    .returning()
  return baru
}

export async function jalankanHapusMustahik(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const [dihapus] = await db
    .delete(mustahikDirektori)
    .where(
      and(
        eq(mustahikDirektori.id, id),
        eq(mustahikDirektori.masjidId, masjidId),
      ),
    )
    .returning({ id: mustahikDirektori.id })
  if (!dihapus) throw new Error('Data mustahik tidak ditemukan')
  return dihapus
}

export async function jalankanSimpanDonaturTetap(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const data = SkemaDonaturTetap.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(donaturTetap)
      .set({
        nama: data.nama,
        kontak: data.kontak,
        nominalBulananRp: data.nominalBulananRp,
        posTujuan: data.posTujuan,
        tanggalJatuhTempo: data.tanggalJatuhTempo,
        catatan: data.catatan,
        aktif: data.aktif,
      })
      .where(
        and(eq(donaturTetap.id, data.id), eq(donaturTetap.masjidId, masjidId)),
      )
      .returning()
    if (!diperbarui) throw new Error('Data donatur tetap tidak ditemukan')
    return diperbarui
  }

  const [baru] = await db
    .insert(donaturTetap)
    .values({
      masjidId,
      nama: data.nama,
      kontak: data.kontak,
      nominalBulananRp: data.nominalBulananRp,
      posTujuan: data.posTujuan,
      tanggalJatuhTempo: data.tanggalJatuhTempo,
      catatan: data.catatan,
      aktif: data.aktif,
    })
    .returning()
  return baru
}

export async function jalankanHapusDonaturTetap(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const [dihapus] = await db
    .delete(donaturTetap)
    .where(and(eq(donaturTetap.id, id), eq(donaturTetap.masjidId, masjidId)))
    .returning({ id: donaturTetap.id })
  if (!dihapus) throw new Error('Data donatur tetap tidak ditemukan')
  return dihapus
}
