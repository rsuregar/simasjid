import { and, asc, desc, eq, gt, isNull, lt, ne, or } from 'drizzle-orm'
import { z } from 'zod'
import { pastikanPeran, type PenggunaSesi } from '#/lib/admin/aksi'
import { agenda, ruanganBooking, ruanganMasjid } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'

export const STATUS_BOOKING = [
  'diajukan',
  'disetujui',
  'ditolak',
  'batal',
] as const

export type StatusBooking = (typeof STATUS_BOOKING)[number]

export const LABEL_STATUS_BOOKING: Record<StatusBooking, string> = {
  diajukan: 'Menunggu Persetujuan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  batal: 'Dibatalkan',
}

export const SkemaRuangan = z.object({
  id: z.number().int().positive().optional(),
  nama: z.string().trim().min(2, 'Nama ruangan minimal 2 karakter').max(100),
  kapasitas: z.coerce.number().int().min(1).max(10_000).default(50),
  fasilitas: z
    .string()
    .trim()
    .max(300)
    .nullable()
    .optional()
    .transform((v) => v || null),
  aktif: z.boolean().default(true),
})

export const SkemaBookingRuangan = z
  .object({
    id: z.number().int().positive().optional(),
    ruanganId: z.coerce
      .number()
      .int()
      .positive('Pilih ruangan terlebih dahulu'),
    judulAcara: z
      .string()
      .trim()
      .min(2, 'Judul acara minimal 2 karakter')
      .max(150),
    penanggungJawab: z
      .string()
      .trim()
      .min(2, 'Nama penanggung jawab minimal 2 karakter')
      .max(120),
    kontak: z
      .string()
      .trim()
      .max(60)
      .nullable()
      .optional()
      .transform((v) => v || null),
    mulaiIso: z.string().min(1, 'Waktu mulai wajib diisi'),
    selesaiIso: z.string().min(1, 'Waktu selesai wajib diisi'),
    status: z.enum(STATUS_BOOKING).default('disetujui'),
    catatan: z
      .string()
      .trim()
      .max(300)
      .nullable()
      .optional()
      .transform((v) => v || null),
  })
  .refine(
    (d) => {
      const m = Date.parse(d.mulaiIso)
      const s = Date.parse(d.selesaiIso)
      return Number.isFinite(m) && Number.isFinite(s) && s > m
    },
    { message: 'Waktu selesai harus lebih lambat dari waktu mulai' },
  )

export function waktuBeririsan(
  mulaiA: number,
  selesaiA: number,
  mulaiB: number,
  selesaiB: number,
): boolean {
  return mulaiA < selesaiB && selesaiA > mulaiB
}

export type DataHalamanRuangan = {
  ruangan: Array<{
    id: number
    nama: string
    kapasitas: number
    fasilitas: string | null
    aktif: boolean
  }>
  booking: Array<{
    id: number
    ruanganId: number
    ruanganNama: string
    judulAcara: string
    penanggungJawab: string
    kontak: string | null
    mulaiIso: string
    selesaiIso: string
    status: StatusBooking
    catatan: string | null
  }>
}

export async function muatHalamanRuangan(
  db: Db,
  masjidId: number,
): Promise<DataHalamanRuangan> {
  const [ruanganRows, bookingRows] = await Promise.all([
    db
      .select()
      .from(ruanganMasjid)
      .where(eq(ruanganMasjid.masjidId, masjidId))
      .orderBy(desc(ruanganMasjid.aktif), asc(ruanganMasjid.nama)),
    db
      .select()
      .from(ruanganBooking)
      .where(eq(ruanganBooking.masjidId, masjidId))
      .orderBy(desc(ruanganBooking.mulai)),
  ])

  const namaRuangan = new Map(ruanganRows.map((r) => [r.id, r.nama]))

  return {
    ruangan: ruanganRows.map((r) => ({
      id: r.id,
      nama: r.nama,
      kapasitas: r.kapasitas,
      fasilitas: r.fasilitas,
      aktif: r.aktif,
    })),
    booking: bookingRows.map((b) => ({
      id: b.id,
      ruanganId: b.ruanganId,
      ruanganNama: namaRuangan.get(b.ruanganId) ?? 'Ruangan',
      judulAcara: b.judulAcara,
      penanggungJawab: b.penanggungJawab,
      kontak: b.kontak,
      mulaiIso: b.mulai.toISOString(),
      selesaiIso: b.selesai.toISOString(),
      status: b.status as StatusBooking,
      catatan: b.catatan,
    })),
  }
}

export async function jalankanSimpanRuangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const data = SkemaRuangan.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(ruanganMasjid)
      .set({
        nama: data.nama,
        kapasitas: data.kapasitas,
        fasilitas: data.fasilitas,
        aktif: data.aktif,
      })
      .where(
        and(
          eq(ruanganMasjid.id, data.id),
          eq(ruanganMasjid.masjidId, masjidId),
        ),
      )
      .returning()
    if (!diperbarui) throw new Error('Ruangan tidak ditemukan')
    return diperbarui
  }

  const [baru] = await db
    .insert(ruanganMasjid)
    .values({
      masjidId,
      nama: data.nama,
      kapasitas: data.kapasitas,
      fasilitas: data.fasilitas,
      aktif: data.aktif,
    })
    .returning()
  return baru
}

export async function jalankanHapusRuangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const [dihapus] = await db
    .delete(ruanganMasjid)
    .where(and(eq(ruanganMasjid.id, id), eq(ruanganMasjid.masjidId, masjidId)))
    .returning({ id: ruanganMasjid.id })
  if (!dihapus) throw new Error('Ruangan tidak ditemukan')
  return dihapus
}

async function cekBentrokBooking(
  db: Db,
  masjidId: number,
  ruanganId: number,
  mulai: Date,
  selesai: Date,
  kecualiId?: number,
): Promise<{
  bentrokBooking: string | null
  peringatanAgenda: string | null
}> {
  const syarat = [
    eq(ruanganBooking.masjidId, masjidId),
    eq(ruanganBooking.ruanganId, ruanganId),
    or(
      eq(ruanganBooking.status, 'diajukan'),
      eq(ruanganBooking.status, 'disetujui'),
    ),
    lt(ruanganBooking.mulai, selesai),
    gt(ruanganBooking.selesai, mulai),
  ]
  if (kecualiId !== undefined) {
    syarat.push(ne(ruanganBooking.id, kecualiId))
  }

  const [bentrok] = await db
    .select({ judulAcara: ruanganBooking.judulAcara })
    .from(ruanganBooking)
    .where(and(...syarat))
    .limit(1)

  if (bentrok) {
    return {
      bentrokBooking: `Jadwal bentrok dengan booking "${bentrok.judulAcara}" di ruangan yang sama.`,
      peringatanAgenda: null,
    }
  }

  // Cek irisan dengan agenda masjid yang sedang terjadwal (peringatan non-blokir)
  const agendaAktif = await db
    .select({
      judul: agenda.judul,
      mulai: agenda.mulai,
      selesai: agenda.selesai,
    })
    .from(agenda)
    .where(and(eq(agenda.masjidId, masjidId), isNull(agenda.dihapusPada)))

  const mulaiMs = mulai.getTime()
  const selesaiMs = selesai.getTime()
  const agendaBentrok = agendaAktif.find((a) => {
    const aMulai = a.mulai.getTime()
    const aSelesai = a.selesai ? a.selesai.getTime() : aMulai + 90 * 60 * 1000 // asumsi durasi 90 menit bila selesai kosong
    return waktuBeririsan(mulaiMs, selesaiMs, aMulai, aSelesai)
  })

  return {
    bentrokBooking: null,
    peringatanAgenda: agendaBentrok
      ? `Catatan: beririsan dengan agenda masjid "${agendaBentrok.judul}".`
      : null,
  }
}

export async function jalankanSimpanBooking(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const data = SkemaBookingRuangan.parse(input)

  const [ruang] = await db
    .select({ id: ruanganMasjid.id })
    .from(ruanganMasjid)
    .where(
      and(
        eq(ruanganMasjid.id, data.ruanganId),
        eq(ruanganMasjid.masjidId, masjidId),
      ),
    )
    .limit(1)
  if (!ruang) throw new Error('Ruangan tidak ditemukan')

  const mulai = new Date(data.mulaiIso)
  const selesai = new Date(data.selesaiIso)

  let peringatanAgenda: string | null = null
  if (data.status === 'diajukan' || data.status === 'disetujui') {
    const cek = await cekBentrokBooking(
      db,
      masjidId,
      data.ruanganId,
      mulai,
      selesai,
      data.id,
    )
    if (cek.bentrokBooking) {
      throw new Error(cek.bentrokBooking)
    }
    peringatanAgenda = cek.peringatanAgenda
  }

  if (data.id) {
    const [diperbarui] = await db
      .update(ruanganBooking)
      .set({
        ruanganId: data.ruanganId,
        judulAcara: data.judulAcara,
        penanggungJawab: data.penanggungJawab,
        kontak: data.kontak,
        mulai,
        selesai,
        status: data.status,
        catatan: data.catatan,
      })
      .where(
        and(
          eq(ruanganBooking.id, data.id),
          eq(ruanganBooking.masjidId, masjidId),
        ),
      )
      .returning()
    if (!diperbarui) throw new Error('Data booking tidak ditemukan')
    return { booking: diperbarui, peringatanAgenda }
  }

  const [baru] = await db
    .insert(ruanganBooking)
    .values({
      masjidId,
      ruanganId: data.ruanganId,
      judulAcara: data.judulAcara,
      penanggungJawab: data.penanggungJawab,
      kontak: data.kontak,
      mulai,
      selesai,
      status: data.status,
      catatan: data.catatan,
    })
    .returning()
  return { booking: baru, peringatanAgenda }
}

export async function jalankanUbahStatusBooking(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  statusBaru: StatusBooking,
  masjidId: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const [ada] = await db
    .select()
    .from(ruanganBooking)
    .where(
      and(eq(ruanganBooking.id, id), eq(ruanganBooking.masjidId, masjidId)),
    )
    .limit(1)
  if (!ada) throw new Error('Data booking tidak ditemukan')

  if (statusBaru === 'disetujui' || statusBaru === 'diajukan') {
    const cek = await cekBentrokBooking(
      db,
      masjidId,
      ada.ruanganId,
      ada.mulai,
      ada.selesai,
      ada.id,
    )
    if (cek.bentrokBooking) {
      throw new Error(cek.bentrokBooking)
    }
  }

  const [diperbarui] = await db
    .update(ruanganBooking)
    .set({ status: statusBaru })
    .where(
      and(eq(ruanganBooking.id, id), eq(ruanganBooking.masjidId, masjidId)),
    )
    .returning()
  return diperbarui
}
