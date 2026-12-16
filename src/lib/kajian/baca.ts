import { desc, eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { acaraDaftar, acaraPeserta, kajianArsip } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import type {
  KategoriKajian,
  StatusAcara,
  StatusPesertaAcara,
} from './skema'

export type DataHalamanKajianAdmin = {
  hariIni: string
  masjidSlug: string
  kajian: Array<{
    id: number
    judul: string
    pemateri: string
    kategori: KategoriKajian
    tanggal: string
    ringkasan: string | null
    youtubeUrl: string | null
    videoId: string | null
    materiUrl: string | null
    tampilPublik: boolean
  }>
  acara: Array<{
    id: number
    slug: string
    judul: string
    deskripsi: string | null
    tanggal: string
    waktuTeks: string
    lokasi: string
    kuota: number | null
    terdaftar: number
    hadir: number
    status: StatusAcara
    tampilDiTv: boolean
  }>
  peserta: Array<{
    id: number
    acaraId: number
    acaraJudul: string
    kodeDaftar: string
    nama: string
    kontak: string | null
    jumlahOrang: number
    catatan: string | null
    status: StatusPesertaAcara
  }>
}

export async function muatHalamanKajianAdmin(
  db: Db,
  masjidId: number,
  nowMs: number = Date.now(),
): Promise<DataHalamanKajianAdmin> {
  const [m, kajianRows, acaraRows, pesertaRows] = await Promise.all([
    bacaMasjid(db, masjidId),
    db
      .select()
      .from(kajianArsip)
      .where(eq(kajianArsip.masjidId, masjidId))
      .orderBy(desc(kajianArsip.tanggal), desc(kajianArsip.id)),
    db
      .select()
      .from(acaraDaftar)
      .where(eq(acaraDaftar.masjidId, masjidId))
      .orderBy(desc(acaraDaftar.tanggal), desc(acaraDaftar.id)),
    db
      .select()
      .from(acaraPeserta)
      .where(eq(acaraPeserta.masjidId, masjidId))
      .orderBy(desc(acaraPeserta.didaftarPada), desc(acaraPeserta.id)),
  ])

  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)

  const acaraById = new Map(acaraRows.map((a) => [a.id, a]))
  const terdaftarPerAcara = new Map<number, number>()
  const hadirPerAcara = new Map<number, number>()
  for (const p of pesertaRows) {
    if (p.status === 'batal') continue
    terdaftarPerAcara.set(
      p.acaraId,
      (terdaftarPerAcara.get(p.acaraId) ?? 0) + p.jumlahOrang,
    )
    if (p.status === 'hadir') {
      hadirPerAcara.set(
        p.acaraId,
        (hadirPerAcara.get(p.acaraId) ?? 0) + p.jumlahOrang,
      )
    }
  }

  return {
    hariIni,
    masjidSlug: m?.slug ?? 'masjid-utama',
    kajian: kajianRows.map((k) => ({
      id: k.id,
      judul: k.judul,
      pemateri: k.pemateri,
      kategori: k.kategori as KategoriKajian,
      tanggal: k.tanggal,
      ringkasan: k.ringkasan,
      youtubeUrl: k.youtubeUrl,
      videoId: k.videoId,
      materiUrl: k.materiUrl,
      tampilPublik: k.tampilPublik,
    })),
    acara: acaraRows.map((a) => ({
      id: a.id,
      slug: a.slug,
      judul: a.judul,
      deskripsi: a.deskripsi,
      tanggal: a.tanggal,
      waktuTeks: a.waktuTeks,
      lokasi: a.lokasi,
      kuota: a.kuota,
      terdaftar: terdaftarPerAcara.get(a.id) ?? 0,
      hadir: hadirPerAcara.get(a.id) ?? 0,
      status: a.status as StatusAcara,
      tampilDiTv: a.tampilDiTv,
    })),
    peserta: pesertaRows.map((p) => ({
      id: p.id,
      acaraId: p.acaraId,
      acaraJudul: acaraById.get(p.acaraId)?.judul ?? `#${p.acaraId}`,
      kodeDaftar: p.kodeDaftar,
      nama: p.nama,
      kontak: p.kontak,
      jumlahOrang: p.jumlahOrang,
      catatan: p.catatan,
      status: p.status as StatusPesertaAcara,
    })),
  }
}
