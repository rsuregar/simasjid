import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  inventarisBarang,
  inventarisPeminjaman,
  inventarisPerawatan,
} from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import type {
  KategoriInventaris,
  KondisiInventaris,
  StatusPinjam,
  SumberInventaris,
} from './skema'

export type BarangInventarisView = {
  id: number
  kode: string
  nama: string
  kategori: KategoriInventaris
  jumlah: number
  satuan: string
  kondisi: KondisiInventaris
  lokasi: string
  sumber: SumberInventaris
  tanggalPerolehan: string | null
  nilaiEstimasi: number | null
  fotoUrl: string | null
  catatan: string | null
  sedangDipinjam: number
  tersedia: number
  servisTerakhir: string | null
  servisBerikutnya: string | null
  servisJatuhTempo: boolean
}

export type PeminjamanInventarisView = {
  id: number
  barangId: number
  barangKode: string
  barangNama: string
  barangSatuan: string
  peminjamNama: string
  peminjamKontak: string | null
  jumlah: number
  tanggalPinjam: string
  jatuhTempoKembali: string | null
  keperluan: string | null
  status: StatusPinjam
  terlambat: boolean
  dikembalikanPada: string | null
  kondisiKembali: KondisiInventaris | null
  catatanKembali: string | null
  dicatatOlehNama: string
}

export type PerawatanInventarisView = {
  id: number
  barangId: number
  barangKode: string
  barangNama: string
  judul: string
  tanggalServis: string
  jadwalBerikutnya: string | null
  biaya: number | null
  pelaksana: string | null
  catatan: string | null
  dicatatOlehNama: string
  jatuhTempo: boolean
}

export type RingkasanInventaris = {
  totalJenis: number
  totalUnit: number
  unitBaik: number
  unitPerluPerhatian: number
  sedangDipinjam: number
  pinjamanAktif: number
  pinjamanTerlambat: number
  servisJatuhTempo: number
  totalNilaiEstimasi: number
}

export type DataHalamanInventaris = {
  hariIni: string
  tampilkanWakafPublik: boolean
  ringkasan: RingkasanInventaris
  barang: BarangInventarisView[]
  peminjaman: PeminjamanInventarisView[]
  perawatan: PerawatanInventarisView[]
}

/**
 * Ringkasan publik aset wakaf masjid (strictly zero-PII & tanpa nilai/catatan).
 */
export type WakafPublikItem = {
  id: number
  kode: string
  nama: string
  kategori: KategoriInventaris
  jumlah: number
  satuan: string
  kondisi: KondisiInventaris
  lokasi: string
}

export async function daftarWakafPublik(
  db: Db,
  masjidId: number,
): Promise<WakafPublikItem[]> {
  const m = await bacaMasjid(db, masjidId)
  if (!m?.tampilkanWakafPublik) return []

  const rows = await db
    .select({
      id: inventarisBarang.id,
      kode: inventarisBarang.kode,
      nama: inventarisBarang.nama,
      kategori: inventarisBarang.kategori,
      jumlah: inventarisBarang.jumlah,
      satuan: inventarisBarang.satuan,
      kondisi: inventarisBarang.kondisi,
      lokasi: inventarisBarang.lokasi,
    })
    .from(inventarisBarang)
    .where(
      and(
        eq(inventarisBarang.masjidId, masjidId),
        eq(inventarisBarang.sumber, 'wakaf'),
        isNull(inventarisBarang.diarsipkanPada),
      ),
    )
    .orderBy(asc(inventarisBarang.kode), asc(inventarisBarang.nama))

  return rows.map((r) => ({
    id: r.id,
    kode: r.kode,
    nama: r.nama,
    kategori: r.kategori as KategoriInventaris,
    jumlah: r.jumlah,
    satuan: r.satuan,
    kondisi: r.kondisi as KondisiInventaris,
    lokasi: r.lokasi,
  }))
}

export const JENDELA_PENGINGAT_SERVIS_HARI = 7

/**
 * Menentukan jadwal servis berikutnya yang masih aktif untuk setiap barang:
 * hanya memperhitungkan log servis terbaru per barang agar pengingat otomatis
 * selesai begitu servis baru sudah dicatat.
 */
export function hitungServisAktifPerBarang(
  perawatan: Array<{
    barangId: number
    tanggalServis: string
    jadwalBerikutnya: string | null
  }>,
): Map<number, { servisTerakhir: string; servisBerikutnya: string | null }> {
  const hasil = new Map<
    number,
    { servisTerakhir: string; servisBerikutnya: string | null }
  >()
  for (const p of perawatan) {
    const lama = hasil.get(p.barangId)
    if (!lama || p.tanggalServis > lama.servisTerakhir) {
      hasil.set(p.barangId, {
        servisTerakhir: p.tanggalServis,
        servisBerikutnya: p.jadwalBerikutnya,
      })
    }
  }
  return hasil
}

export async function muatHalamanInventaris(
  db: Db,
  masjidId: number,
  nowMs: number = Date.now(),
): Promise<DataHalamanInventaris> {
  const m = await bacaMasjid(db, masjidId)
  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const batasServis = tambahHari(hariIni, JENDELA_PENGINGAT_SERVIS_HARI)

  const [barangRows, pinjamRows, rawatRows] = await Promise.all([
    db
      .select()
      .from(inventarisBarang)
      .where(
        and(
          eq(inventarisBarang.masjidId, masjidId),
          isNull(inventarisBarang.diarsipkanPada),
        ),
      )
      .orderBy(asc(inventarisBarang.kode), asc(inventarisBarang.nama)),
    db
      .select()
      .from(inventarisPeminjaman)
      .where(eq(inventarisPeminjaman.masjidId, masjidId))
      .orderBy(
        desc(inventarisPeminjaman.dibuatPada),
        desc(inventarisPeminjaman.id),
      ),
    db
      .select()
      .from(inventarisPerawatan)
      .where(eq(inventarisPerawatan.masjidId, masjidId))
      .orderBy(
        desc(inventarisPerawatan.tanggalServis),
        desc(inventarisPerawatan.id),
      ),
  ])

  const barangById = new Map(barangRows.map((b) => [b.id, b]))
  const pinjamAktifPerBarang = new Map<number, number>()
  for (const p of pinjamRows) {
    if (p.status === 'dipinjam') {
      pinjamAktifPerBarang.set(
        p.barangId,
        (pinjamAktifPerBarang.get(p.barangId) ?? 0) + p.jumlah,
      )
    }
  }

  const servisTerbaruMap = hitungServisAktifPerBarang(rawatRows)

  const barang: BarangInventarisView[] = barangRows.map((b) => {
    const sedangDipinjam = pinjamAktifPerBarang.get(b.id) ?? 0
    const servisInfo = servisTerbaruMap.get(b.id)
    const servisBerikutnya = servisInfo?.servisBerikutnya ?? null
    const servisJatuhTempo =
      servisBerikutnya !== null && servisBerikutnya <= batasServis
    return {
      id: b.id,
      kode: b.kode,
      nama: b.nama,
      kategori: b.kategori as KategoriInventaris,
      jumlah: b.jumlah,
      satuan: b.satuan,
      kondisi: b.kondisi as KondisiInventaris,
      lokasi: b.lokasi,
      sumber: b.sumber as SumberInventaris,
      tanggalPerolehan: b.tanggalPerolehan,
      nilaiEstimasi: b.nilaiEstimasi,
      fotoUrl: b.fotoUrl,
      catatan: b.catatan,
      sedangDipinjam,
      tersedia: Math.max(0, b.jumlah - sedangDipinjam),
      servisTerakhir: servisInfo?.servisTerakhir ?? null,
      servisBerikutnya,
      servisJatuhTempo,
    }
  })

  // Muat nama barang yang mungkin sudah diarsipkan untuk histori pinjam/servis
  const peminjaman: PeminjamanInventarisView[] = pinjamRows.map((p) => {
    const b = barangById.get(p.barangId)
    const terlambat =
      p.status === 'dipinjam' &&
      p.jatuhTempoKembali !== null &&
      p.jatuhTempoKembali < hariIni
    return {
      id: p.id,
      barangId: p.barangId,
      barangKode: b?.kode ?? `#${p.barangId}`,
      barangNama: b?.nama ?? 'Barang diarsipkan',
      barangSatuan: b?.satuan ?? 'unit',
      peminjamNama: p.peminjamNama,
      peminjamKontak: p.peminjamKontak,
      jumlah: p.jumlah,
      tanggalPinjam: p.tanggalPinjam,
      jatuhTempoKembali: p.jatuhTempoKembali,
      keperluan: p.keperluan,
      status: p.status as StatusPinjam,
      terlambat,
      dikembalikanPada: p.dikembalikanPada?.toISOString() ?? null,
      kondisiKembali: (p.kondisiKembali as KondisiInventaris | null) ?? null,
      catatanKembali: p.catatanKembali,
      dicatatOlehNama: p.dicatatOlehNama,
    }
  })

  const perawatan: PerawatanInventarisView[] = rawatRows.map((r) => {
    const b = barangById.get(r.barangId)
    const terbaru = servisTerbaruMap.get(r.barangId)
    const adalahTerbaru = terbaru?.servisTerakhir === r.tanggalServis
    const jatuhTempo =
      adalahTerbaru &&
      r.jadwalBerikutnya !== null &&
      r.jadwalBerikutnya <= batasServis
    return {
      id: r.id,
      barangId: r.barangId,
      barangKode: b?.kode ?? `#${r.barangId}`,
      barangNama: b?.nama ?? 'Barang diarsipkan',
      judul: r.judul,
      tanggalServis: r.tanggalServis,
      jadwalBerikutnya: r.jadwalBerikutnya,
      biaya: r.biaya,
      pelaksana: r.pelaksana,
      catatan: r.catatan,
      dicatatOlehNama: r.dicatatOlehNama,
      jatuhTempo,
    }
  })

  const ringkasan: RingkasanInventaris = {
    totalJenis: barang.length,
    totalUnit: barang.reduce((s, b) => s + b.jumlah, 0),
    unitBaik: barang
      .filter((b) => b.kondisi === 'baik')
      .reduce((s, b) => s + b.jumlah, 0),
    unitPerluPerhatian: barang
      .filter((b) => b.kondisi !== 'baik')
      .reduce((s, b) => s + b.jumlah, 0),
    sedangDipinjam: barang.reduce((s, b) => s + b.sedangDipinjam, 0),
    pinjamanAktif: peminjaman.filter((p) => p.status === 'dipinjam').length,
    pinjamanTerlambat: peminjaman.filter((p) => p.terlambat).length,
    servisJatuhTempo: barang.filter((b) => b.servisJatuhTempo).length,
    totalNilaiEstimasi: barang.reduce(
      (s, b) => s + (b.nilaiEstimasi ?? 0),
      0,
    ),
  }

  return {
    hariIni,
    tampilkanWakafPublik: Boolean(m?.tampilkanWakafPublik),
    ringkasan,
    barang,
    peminjaman,
    perawatan,
  }
}
