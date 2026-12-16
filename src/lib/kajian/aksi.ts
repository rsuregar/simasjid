import { and, eq, ne, sql } from 'drizzle-orm'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { DepsAksi, PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import { acaraDaftar, acaraPeserta, kajianArsip } from '#/lib/db/schema'
import {
  buatKodeDaftarAcara,
  buatSlugAcara,
  ekstrakYoutubeVideoId,
  SkemaDaftarPesertaAcara,
  SkemaSimpanAcaraDaftar,
  SkemaSimpanKajianArsip,
  type StatusPesertaAcara,
} from './skema'

export class KajianError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'KajianError'
  }
}

async function segarkanDefault(deps: DepsAksi | undefined, masjidId: number) {
  if (deps?.segarkanTv) {
    await deps.segarkanTv()
    return
  }
  const { segarkanTv } = await import('#/lib/tv/segarkan')
  await segarkanTv(masjidId)
}

function kunciAcara(masjidId: number, acaraId: number): number {
  return 940_000 + masjidId * 1000 + (acaraId % 1000)
}

export async function jalankanSimpanKajianArsip(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanKajianArsip.parse(input)
  const videoId = ekstrakYoutubeVideoId(data.youtubeUrl)

  if (data.id) {
    const [diperbarui] = await db
      .update(kajianArsip)
      .set({
        judul: data.judul,
        pemateri: data.pemateri,
        kategori: data.kategori,
        tanggal: data.tanggal,
        ringkasan: data.ringkasan,
        youtubeUrl: data.youtubeUrl,
        videoId,
        materiUrl: data.materiUrl,
        tampilPublik: data.tampilPublik,
      })
      .where(
        and(eq(kajianArsip.id, data.id), eq(kajianArsip.masjidId, masjidId)),
      )
      .returning()
    if (!diperbarui) throw new KajianError('Arsip kajian tidak ditemukan')
    await segarkanDefault(deps, masjidId)
    return { ok: true as const, kajian: diperbarui }
  }

  const [baru] = await db
    .insert(kajianArsip)
    .values({
      masjidId,
      judul: data.judul,
      pemateri: data.pemateri,
      kategori: data.kategori,
      tanggal: data.tanggal,
      ringkasan: data.ringkasan,
      youtubeUrl: data.youtubeUrl,
      videoId,
      materiUrl: data.materiUrl,
      tampilPublik: data.tampilPublik,
    })
    .returning()
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, kajian: baru }
}

export async function jalankanHapusKajianArsip(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [hapus] = await db
    .delete(kajianArsip)
    .where(and(eq(kajianArsip.id, id), eq(kajianArsip.masjidId, masjidId)))
    .returning()
  if (!hapus) throw new KajianError('Arsip kajian tidak ditemukan')
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanSimpanAcaraDaftar(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanAcaraDaftar.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(acaraDaftar)
      .set({
        judul: data.judul,
        deskripsi: data.deskripsi,
        tanggal: data.tanggal,
        waktuTeks: data.waktuTeks,
        lokasi: data.lokasi,
        kuota: data.kuota ?? null,
        status: data.status,
        tampilDiTv: data.tampilDiTv,
      })
      .where(
        and(eq(acaraDaftar.id, data.id), eq(acaraDaftar.masjidId, masjidId)),
      )
      .returning()
    if (!diperbarui) throw new KajianError('Acara tidak ditemukan')
    await segarkanDefault(deps, masjidId)
    return { ok: true as const, acara: diperbarui }
  }

  const existing = await db
    .select({ slug: acaraDaftar.slug })
    .from(acaraDaftar)
    .where(eq(acaraDaftar.masjidId, masjidId))
  const terpakai = new Set(existing.map((e) => e.slug))
  const dasar = buatSlugAcara(data.judul)
  let slug = dasar
  let n = 2
  while (terpakai.has(slug)) slug = `${dasar}-${n++}`

  const [baru] = await db
    .insert(acaraDaftar)
    .values({
      masjidId,
      slug,
      judul: data.judul,
      deskripsi: data.deskripsi,
      tanggal: data.tanggal,
      waktuTeks: data.waktuTeks,
      lokasi: data.lokasi,
      kuota: data.kuota ?? null,
      status: data.status,
      tampilDiTv: data.tampilDiTv,
    })
    .returning()
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, acara: baru }
}

/**
 * Pendaftaran peserta publik (tanpa login) dengan advisory lock anti-overbooking.
 */
export async function jalankanDaftarPesertaPublik(
  db: Db,
  masjidId: number,
  input: unknown,
  deps?: DepsAksi,
) {
  const data = SkemaDaftarPesertaAcara.parse(input)

  const peserta = await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${kunciAcara(masjidId, data.acaraId)})`,
    )

    const [acara] = await tx
      .select()
      .from(acaraDaftar)
      .where(
        and(
          eq(acaraDaftar.id, data.acaraId),
          eq(acaraDaftar.masjidId, masjidId),
        ),
      )
      .limit(1)
    if (!acara) throw new KajianError('Acara tidak ditemukan')
    if (acara.status !== 'buka') {
      throw new KajianError('Pendaftaran untuk acara ini sudah ditutup')
    }

    if (acara.kuota !== null) {
      const [hitung] = await tx
        .select({
          total: sql<number>`coalesce(sum(${acaraPeserta.jumlahOrang}), 0)::int`,
        })
        .from(acaraPeserta)
        .where(
          and(
            eq(acaraPeserta.masjidId, masjidId),
            eq(acaraPeserta.acaraId, acara.id),
            ne(acaraPeserta.status, 'batal'),
          ),
        )
      const terisi = hitung?.total ?? 0
      if (terisi + data.jumlahOrang > acara.kuota) {
        const sisa = Math.max(0, acara.kuota - terisi)
        throw new KajianError(
          sisa > 0
            ? `Sisa kuota hanya ${sisa} orang`
            : 'Mohon maaf, kuota acara sudah penuh',
        )
      }
    }

    const [baru] = await tx
      .insert(acaraPeserta)
      .values({
        masjidId,
        acaraId: acara.id,
        kodeDaftar: buatKodeDaftarAcara(),
        nama: data.nama,
        kontak: data.kontak,
        jumlahOrang: data.jumlahOrang,
        catatan: data.catatan,
        status: 'terdaftar',
      })
      .returning()

    return baru
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, peserta }
}

export async function jalankanUbahStatusPesertaAcara(
  db: Db,
  pengguna: PenggunaSesi | null,
  pesertaId: number,
  status: StatusPesertaAcara,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [diperbarui] = await db
    .update(acaraPeserta)
    .set({ status })
    .where(
      and(
        eq(acaraPeserta.id, pesertaId),
        eq(acaraPeserta.masjidId, masjidId),
      ),
    )
    .returning()
  if (!diperbarui) throw new KajianError('Data peserta tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}
