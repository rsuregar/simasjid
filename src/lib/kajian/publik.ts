import { and, asc, desc, eq, gte, ne } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { acaraDaftar, acaraPeserta, kajianArsip } from '#/lib/db/schema'
import type { KategoriKajian, StatusAcara } from './skema'

export type KajianPublikItem = {
  id: number
  judul: string
  pemateri: string
  kategori: KategoriKajian
  tanggal: string
  ringkasan: string | null
  youtubeUrl: string | null
  videoId: string | null
  materiUrl: string | null
}

/** Agregat pendaftaran acara untuk TV & portal publik (ZERO PII: tanpa nama/kontak peserta). */
export type TvAcaraDaftar = {
  id: number
  slug: string
  judul: string
  deskripsi: string | null
  tanggal: string
  waktuTeks: string
  lokasi: string
  kuota: number | null
  terdaftar: number
  sisaKuota: number | null
  status: StatusAcara
}

export async function daftarKajianPublik(
  db: Db,
  masjidId: number = 1,
  limit?: number,
): Promise<KajianPublikItem[]> {
  const q = db
    .select()
    .from(kajianArsip)
    .where(
      and(
        eq(kajianArsip.masjidId, masjidId),
        eq(kajianArsip.tampilPublik, true),
      ),
    )
    .orderBy(desc(kajianArsip.tanggal), desc(kajianArsip.id))

  const rows = limit ? await q.limit(limit) : await q
  return rows.map((r) => ({
    id: r.id,
    judul: r.judul,
    pemateri: r.pemateri,
    kategori: r.kategori as KategoriKajian,
    tanggal: r.tanggal,
    ringkasan: r.ringkasan,
    youtubeUrl: r.youtubeUrl,
    videoId: r.videoId,
    materiUrl: r.materiUrl,
  }))
}

async function muatAcaraTerhitung(
  db: Db,
  masjidId: number,
  hariIni: string,
  hanyaTv: boolean,
): Promise<{ items: TvAcaraDaftar[]; terakhirDiubah: Date | null }> {
  const acaraRows = await db
    .select()
    .from(acaraDaftar)
    .where(
      hanyaTv
        ? and(
            eq(acaraDaftar.masjidId, masjidId),
            eq(acaraDaftar.status, 'buka'),
            eq(acaraDaftar.tampilDiTv, true),
            gte(acaraDaftar.tanggal, hariIni),
          )
        : and(
            eq(acaraDaftar.masjidId, masjidId),
            ne(acaraDaftar.status, 'arsip'),
            gte(acaraDaftar.tanggal, hariIni),
          ),
    )
    .orderBy(asc(acaraDaftar.tanggal), asc(acaraDaftar.id))

  if (acaraRows.length === 0) {
    return { items: [], terakhirDiubah: null }
  }

  const pesertaRows = await db
    .select({
      acaraId: acaraPeserta.acaraId,
      jumlahOrang: acaraPeserta.jumlahOrang,
      status: acaraPeserta.status,
      didaftarPada: acaraPeserta.didaftarPada,
    })
    .from(acaraPeserta)
    .where(
      and(
        eq(acaraPeserta.masjidId, masjidId),
        ne(acaraPeserta.status, 'batal'),
      ),
    )

  const terisiMap = new Map<number, number>()
  const waktuMs: number[] = acaraRows.map((a) => a.dibuatPada.getTime())
  for (const p of pesertaRows) {
    terisiMap.set(p.acaraId, (terisiMap.get(p.acaraId) ?? 0) + p.jumlahOrang)
    waktuMs.push(p.didaftarPada.getTime())
  }

  const items: TvAcaraDaftar[] = acaraRows.map((a) => {
    const terdaftar = terisiMap.get(a.id) ?? 0
    const sisaKuota =
      a.kuota !== null ? Math.max(0, a.kuota - terdaftar) : null
    return {
      id: a.id,
      slug: a.slug,
      judul: a.judul,
      deskripsi: a.deskripsi,
      tanggal: a.tanggal,
      waktuTeks: a.waktuTeks,
      lokasi: a.lokasi,
      kuota: a.kuota,
      terdaftar,
      sisaKuota,
      status: a.status as StatusAcara,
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

export async function ringkasanAcaraTv(
  db: Db,
  masjidId: number,
  hariIni: string,
): Promise<{ acaraDaftar: TvAcaraDaftar[]; terakhirDiubah: Date | null }> {
  const { items, terakhirDiubah } = await muatAcaraTerhitung(
    db,
    masjidId,
    hariIni,
    true,
  )
  return { acaraDaftar: items, terakhirDiubah }
}

export async function daftarAcaraPublik(
  db: Db,
  masjidId: number,
  hariIni: string,
): Promise<TvAcaraDaftar[]> {
  const { items } = await muatAcaraTerhitung(db, masjidId, hariIni, false)
  return items
}
