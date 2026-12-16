import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import { buatCsv } from '#/lib/kas/csv'
import { muatHalamanInventaris } from './baca'
import {
  LABEL_KATEGORI_INVENTARIS,
  LABEL_KONDISI_INVENTARIS,
  LABEL_SUMBER_INVENTARIS,
} from './skema'

const HEADER = [
  'Kode',
  'Nama Barang',
  'Kategori',
  'Jumlah',
  'Satuan',
  'Tersedia',
  'Sedang Dipinjam',
  'Kondisi',
  'Lokasi',
  'Sumber Perolehan',
  'Tanggal Perolehan',
  'Estimasi Nilai (Rp)',
  'Servis Terakhir',
  'Jadwal Servis Berikutnya',
  'Catatan',
]

export async function buatBerkasCsvInventaris(
  db: Db,
  pengguna: PenggunaSesi | null,
  nowMs: number = Date.now(),
): Promise<{ namaBerkas: string; isi: string }> {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = await muatHalamanInventaris(db, masjidId, nowMs)

  const isi = buatCsv([
    HEADER,
    ...data.barang.map((b) => [
      b.kode,
      b.nama,
      LABEL_KATEGORI_INVENTARIS[b.kategori] ?? b.kategori,
      String(b.jumlah),
      b.satuan,
      String(b.tersedia),
      String(b.sedangDipinjam),
      LABEL_KONDISI_INVENTARIS[b.kondisi] ?? b.kondisi,
      b.lokasi,
      LABEL_SUMBER_INVENTARIS[b.sumber] ?? b.sumber,
      b.tanggalPerolehan ?? '',
      b.nilaiEstimasi !== null ? String(b.nilaiEstimasi) : '',
      b.servisTerakhir ?? '',
      b.servisBerikutnya ?? '',
      b.catatan ?? '',
    ]),
  ])

  return {
    namaBerkas: `inventaris-masjid-${data.hariIni}.csv`,
    isi,
  }
}
