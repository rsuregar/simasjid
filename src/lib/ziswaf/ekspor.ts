import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import { buatCsv } from '#/lib/kas/csv'
import { muatHalamanZiswaf } from './baca'
import {
  LABEL_JENIS_HEWAN,
  LABEL_JENIS_ZAKAT,
  LABEL_STATUS_BAYAR_KURBAN,
  formatKgDariGram,
} from './skema'

export async function buatBerkasCsvZiswaf(
  db: Db,
  pengguna: PenggunaSesi | null,
  bagian: 'zakat' | 'kurban',
  nowMs: number = Date.now(),
): Promise<{ namaBerkas: string; isi: string }> {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = pengguna?.masjidId ?? 1
  const data = await muatHalamanZiswaf(db, masjidId, nowMs)

  if (bagian === 'zakat') {
    const header = [
      'Tanggal',
      'Jenis',
      'Bentuk',
      'Nama Muzakki',
      'Jiwa',
      'Beras',
      'Nominal (Rp)',
      'Status',
      'Alasan Batal',
      'Catatan',
    ]
    const isi = buatCsv([
      header,
      ...data.zakat.terima.map((t) => [
        t.tanggal,
        LABEL_JENIS_ZAKAT[t.jenis] ?? t.jenis,
        t.bentuk,
        t.namaMuzakki,
        String(t.jumlahJiwa),
        t.beratBerasGram > 0 ? formatKgDariGram(t.beratBerasGram) : '',
        t.nominalRp > 0 ? String(t.nominalRp) : '',
        t.dibatalkan ? 'Dibatalkan' : 'Aktif',
        t.alasanBatal ?? '',
        t.catatan ?? '',
      ]),
    ])
    return { namaBerkas: `zakat-${data.hariIni}.csv`, isi }
  }

  const header = [
    'Tanggal Daftar',
    'Kode Hewan',
    'Jenis Hewan',
    'Nama Peserta',
    'Atas Nama',
    'Kontak',
    'Nominal (Rp)',
    'Status Bayar',
    'Alasan Batal',
    'Catatan',
  ]
  const isi = buatCsv([
    header,
    ...data.kurban.peserta.map((p) => [
      p.tanggalDaftar,
      p.hewanKode,
      LABEL_JENIS_HEWAN[p.hewanJenis] ?? p.hewanJenis,
      p.namaPeserta,
      p.atasNama ?? '',
      p.kontak ?? '',
      String(p.nominalRp),
      LABEL_STATUS_BAYAR_KURBAN[p.statusBayar] ?? p.statusBayar,
      p.alasanBatal ?? '',
      p.catatan ?? '',
    ]),
  ])
  return { namaBerkas: `kurban-${data.hariIni}.csv`, isi }
}
