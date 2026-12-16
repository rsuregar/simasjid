import { alias } from 'drizzle-orm/pg-core'
import { and, asc, eq, gte, lte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import { bulanValid } from './baca'
import { buatCsv } from './csv'
import { akhirBulan, awalBulan } from './hitung'

const HEADER = [
  'Tanggal',
  'Jenis',
  'Pos',
  'Pos tujuan',
  'Kategori',
  'Jumlah',
  'Keterangan',
  'Dicatat oleh',
  'Dicatat pada',
  'Status',
  'Dibatalkan oleh',
  'Dibatalkan pada',
  'Alasan batal',
]

const TEKS_JENIS: Record<string, string> = {
  masuk: 'Masuk',
  keluar: 'Keluar',
  pindah: 'Pindah pos',
}

export async function buatBerkasCsvKas(
  db: Db,
  pengguna: PenggunaSesi | null,
  bulan: string,
): Promise<{ namaBerkas: string; isi: string }> {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  if (!bulanValid(bulan)) throw new Error('Bulan tidak valid')
  const masjidId = pengguna?.masjidId ?? 1

  const posTujuan = alias(kasPos, 'pos_tujuan')
  const baris = await db
    .select({
      tanggal: kasTransaksi.tanggal,
      jenis: kasTransaksi.jenis,
      posNama: kasPos.nama,
      posTujuanNama: posTujuan.nama,
      kategoriNama: kasKategori.nama,
      jumlah: kasTransaksi.jumlah,
      keterangan: kasTransaksi.keterangan,
      dibuatOlehNama: kasTransaksi.dibuatOlehNama,
      dibuatPada: kasTransaksi.dibuatPada,
      dibatalkanPada: kasTransaksi.dibatalkanPada,
      dibatalkanOlehNama: kasTransaksi.dibatalkanOlehNama,
      alasanBatal: kasTransaksi.alasanBatal,
    })
    .from(kasTransaksi)
    .innerJoin(kasPos, eq(kasPos.id, kasTransaksi.posId))
    .leftJoin(posTujuan, eq(posTujuan.id, kasTransaksi.posTujuanId))
    .leftJoin(kasKategori, eq(kasKategori.id, kasTransaksi.kategoriId))
    .where(
      and(
        eq(kasTransaksi.masjidId, masjidId),
        gte(kasTransaksi.tanggal, awalBulan(bulan)),
        lte(kasTransaksi.tanggal, akhirBulan(bulan)),
      ),
    )
    .orderBy(asc(kasTransaksi.tanggal), asc(kasTransaksi.dibuatPada))

  const isi = buatCsv([
    HEADER,
    ...baris.map((b) => [
      b.tanggal,
      TEKS_JENIS[b.jenis] ?? b.jenis,
      b.posNama,
      b.posTujuanNama ?? '',
      b.kategoriNama ?? '',
      String(b.jumlah),
      b.keterangan ?? '',
      b.dibuatOlehNama,
      b.dibuatPada.toISOString(),
      b.dibatalkanPada ? 'Dibatalkan' : 'Aktif',
      b.dibatalkanOlehNama ?? '',
      b.dibatalkanPada?.toISOString() ?? '',
      b.alasanBatal ?? '',
    ]),
  ])
  return { namaBerkas: `kas-${bulan}.csv`, isi }
}
