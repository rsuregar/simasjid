import { and, eq } from 'drizzle-orm'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { DepsAksi, PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import { kasPos, programDonasi } from '#/lib/db/schema'
import {
  buatSlugDonasi,
  SkemaAturTampilDonasi,
  SkemaSimpanProgramDonasi,
} from './skema'

export class DonasiError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'DonasiError'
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

export async function jalankanSimpanProgramDonasi(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanProgramDonasi.parse(input)

  if (data.kasPosId) {
    const [pos] = await db
      .select({ id: kasPos.id })
      .from(kasPos)
      .where(and(eq(kasPos.id, data.kasPosId), eq(kasPos.masjidId, masjidId)))
      .limit(1)
    if (!pos) {
      throw new DonasiError('Pos kas tertaut tidak ditemukan pada masjid ini')
    }
  }

  const slugDasar = buatSlugDonasi(data.slug || data.judul)

  if (data.id) {
    const [diperbarui] = await db
      .update(programDonasi)
      .set({
        slug: slugDasar,
        judul: data.judul,
        deskripsi: data.deskripsi,
        targetRp: data.targetRp,
        danaAwalRp: data.danaAwalRp,
        kasPosId: data.kasPosId ?? null,
        modeHitung: data.modeHitung,
        qrisUrl: data.qrisUrl,
        qrisPenerima: data.qrisPenerima,
        qrisAjakan: data.qrisAjakan,
        mulaiTanggal: data.mulaiTanggal,
        targetTanggal: data.targetTanggal ?? null,
        status: data.status,
        tampilDiTv: data.tampilDiTv,
        sorotTv: data.sorotTv,
        urutan: data.urutan,
        diperbaruiPada: new Date(),
      })
      .where(
        and(
          eq(programDonasi.id, data.id),
          eq(programDonasi.masjidId, masjidId),
        ),
      )
      .returning()
    if (!diperbarui) throw new DonasiError('Program donasi tidak ditemukan')

    await segarkanDefault(deps, masjidId)
    return { ok: true as const, program: diperbarui }
  }

  // Pastikan slug unik per masjid
  const existing = await db
    .select({ slug: programDonasi.slug })
    .from(programDonasi)
    .where(eq(programDonasi.masjidId, masjidId))
  const terpakai = new Set(existing.map((e) => e.slug))
  let slug = slugDasar
  let n = 2
  while (terpakai.has(slug)) {
    slug = `${slugDasar}-${n++}`
  }

  const [baru] = await db
    .insert(programDonasi)
    .values({
      masjidId,
      slug,
      judul: data.judul,
      deskripsi: data.deskripsi,
      targetRp: data.targetRp,
      danaAwalRp: data.danaAwalRp,
      kasPosId: data.kasPosId ?? null,
      modeHitung: data.modeHitung,
      qrisUrl: data.qrisUrl,
      qrisPenerima: data.qrisPenerima,
      qrisAjakan: data.qrisAjakan,
      mulaiTanggal: data.mulaiTanggal,
      targetTanggal: data.targetTanggal ?? null,
      status: data.status,
      tampilDiTv: data.tampilDiTv,
      sorotTv: data.sorotTv,
      urutan: data.urutan,
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, program: baru }
}

/**
 * Mengatur visibilitas TV (`tampilDiTv`, `sorotTv`) dan urutan tampil.
 * Diizinkan juga bagi `editor` konten agar bisa mengatur penayangan TV tanpa
 * mengubah nominal target maupun tautan pos kas.
 */
export async function jalankanAturTampilDonasi(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaAturTampilDonasi.parse(input)

  const patch: Partial<typeof programDonasi.$inferInsert> = {
    diperbaruiPada: new Date(),
  }
  if (typeof data.tampilDiTv === 'boolean') patch.tampilDiTv = data.tampilDiTv
  if (typeof data.sorotTv === 'boolean') patch.sorotTv = data.sorotTv
  if (typeof data.urutan === 'number') patch.urutan = data.urutan

  const [diperbarui] = await db
    .update(programDonasi)
    .set(patch)
    .where(
      and(eq(programDonasi.id, data.id), eq(programDonasi.masjidId, masjidId)),
    )
    .returning()
  if (!diperbarui) throw new DonasiError('Program donasi tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, program: diperbarui }
}

export async function jalankanArsipkanProgramDonasi(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [diperbarui] = await db
    .update(programDonasi)
    .set({
      status: 'arsip',
      tampilDiTv: false,
      sorotTv: false,
      diperbaruiPada: new Date(),
    })
    .where(and(eq(programDonasi.id, id), eq(programDonasi.masjidId, masjidId)))
    .returning()
  if (!diperbarui) throw new DonasiError('Program donasi tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}
