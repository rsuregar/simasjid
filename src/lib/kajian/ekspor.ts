import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import { buatCsv } from '#/lib/kas/csv'
import { muatHalamanKajianAdmin } from './baca'

export async function buatBerkasCsvPesertaAcara(
  db: Db,
  pengguna: PenggunaSesi | null,
  acaraId?: number,
  nowMs: number = Date.now(),
): Promise<{ namaBerkas: string; isi: string }> {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = await muatHalamanKajianAdmin(db, masjidId, nowMs)
  const daftar = acaraId
    ? data.peserta.filter((p) => p.acaraId === acaraId)
    : data.peserta

  const header = [
    'Kode',
    'Acara',
    'Nama Peserta',
    'Kontak',
    'Jumlah Orang',
    'Status',
    'Catatan',
  ]
  const rows = daftar.map((p) => [
    p.kodeDaftar,
    p.acaraJudul,
    p.nama,
    p.kontak ?? '',
    String(p.jumlahOrang),
    p.status,
    p.catatan ?? '',
  ])

  return {
    namaBerkas: `peserta-acara-${data.hariIni}.csv`,
    isi: buatCsv([header, ...rows]),
  }
}
