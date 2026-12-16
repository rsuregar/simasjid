import { eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { auditKasPos, kasTransaksi } from '#/lib/db/schema'
import type { KasPos } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import {
  kategoriHitung,
  muatBulanTersedia,
  muatKategori,
  muatPos,
  muatTransaksiHitung,
  pilihBulan,
} from './baca'
import {
  bulanDari,
  diperbaruiPada,
  infaqJumat,
  laporanKategori,
  ringkasanBulan,
  saldoSemuaPos,
} from './hitung'
import type {
  KategoriHitung,
  LaporanPos,
  PeristiwaKas,
  RingkasanBulan,
  TransaksiHitung,
} from './hitung'

export type TvKasPos = {
  nama: string
  saldo: number
}

export type TvKas = {
  saldo: number
  infaqJumat: { tanggal: string; jumlah: number }
  /** Tampilkan laporan kas sebagai sorotan layar penuh bergantian di TV. */
  sorot?: boolean
  bulan?: string
  masukBulanIni?: number
  keluarBulanIni?: number
  perPos?: TvKasPos[]
}
export type KasBeranda = {
  bulan: string
  saldo: number
  masuk: number
  keluar: number
  infaqJumat: { tanggal: string; jumlah: number }
}
export type LaporanKasPublik = {
  bulan: string
  bulanTersedia: string[]
  ringkasan: RingkasanBulan
  kategoriPerPos: LaporanPos[]
  diperbaruiPada: string | null
}

type DasarKas = {
  zona: ZonaWaktu
  hariIni: string
  tampilkanKasSorotan: boolean
  pos: KasPos[]
  kategori: KategoriHitung[]
  transaksi: TransaksiHitung[]
}

/** `null` bila masjid belum diatur atau kas tidak dipublikasikan. */
async function muatDasar(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<DasarKas | null> {
  const masjid = await bacaMasjid(db, masjidId)
  if (!masjid || !masjid.tampilkanKasPublik) return null
  const zona = masjid.zonaWaktu as ZonaWaktu
  return {
    zona,
    hariIni: tanggalDiZona(nowMs, zona),
    tampilkanKasSorotan: masjid.tampilkanKasSorotan,
    pos: await muatPos(db, masjidId),
    kategori: kategoriHitung(await muatKategori(db, masjidId)),
    transaksi: await muatTransaksiHitung(db, undefined, masjidId),
  }
}

/** Hanya stempel waktu dan tanggal; tidak ada keterangan atau nama siapa pun. */
async function muatPeristiwa(
  db: Db,
  masjidId: number = 1,
): Promise<PeristiwaKas[]> {
  const transaksi = await db
    .select({
      tanggal: kasTransaksi.tanggal,
      dibuatPada: kasTransaksi.dibuatPada,
      dibatalkanPada: kasTransaksi.dibatalkanPada,
    })
    .from(kasTransaksi)
    .where(eq(kasTransaksi.masjidId, masjidId))
  const audit = await db
    .select({
      tanggalLama: auditKasPos.tanggalLama,
      tanggalBaru: auditKasPos.tanggalBaru,
      waktu: auditKasPos.waktu,
    })
    .from(auditKasPos)
    .where(eq(auditKasPos.masjidId, masjidId))

  const peristiwa: PeristiwaKas[] = []
  for (const t of transaksi) {
    peristiwa.push({ sampaiTanggal: t.tanggal, waktu: t.dibuatPada })
    if (t.dibatalkanPada) {
      peristiwa.push({ sampaiTanggal: t.tanggal, waktu: t.dibatalkanPada })
    }
  }
  for (const a of audit) {
    // Perubahan saldo awal menggeser saldo semua bulan sejak tanggal yang lebih awal.
    const sampaiTanggal =
      a.tanggalLama === null || a.tanggalBaru === null
        ? null
        : a.tanggalLama < a.tanggalBaru
          ? a.tanggalLama
          : a.tanggalBaru
    peristiwa.push({ sampaiTanggal, waktu: a.waktu })
  }
  return peristiwa
}

export async function ringkasanKasTv(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<{ kas: TvKas | null; terakhirDiubah: Date | null }> {
  const dasar = await muatDasar(db, nowMs, masjidId)
  if (!dasar) return { kas: null, terakhirDiubah: null }

  const bulan = bulanDari(dasar.hariIni)
  const ringkasan = ringkasanBulan(dasar.pos, dasar.transaksi, bulan)
  const waktu = [
    ...(await muatPeristiwa(db, masjidId)).map((p) => p.waktu.getTime()),
    ...dasar.pos.map((p) => p.dibuatPada.getTime()),
  ]
  return {
    kas: {
      saldo: saldoSemuaPos(dasar.pos, dasar.transaksi),
      infaqJumat: infaqJumat(dasar.kategori, dasar.transaksi, dasar.hariIni),
      sorot: dasar.tampilkanKasSorotan,
      bulan,
      masukBulanIni: ringkasan.total.masuk,
      keluarBulanIni: ringkasan.total.keluar,
      perPos: ringkasan.pos.map((p) => ({
        nama: p.nama,
        saldo: p.saldoAkhir,
      })),
    },
    // reduce, bukan Math.max(...waktu): jumlah baris tidak dibatasi.
    terakhirDiubah:
      waktu.length > 0
        ? new Date(waktu.reduce((a, b) => (b > a ? b : a)))
        : null,
  }
}

export async function muatKasBeranda(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<KasBeranda | null> {
  const dasar = await muatDasar(db, nowMs, masjidId)
  if (!dasar) return null
  const bulan = bulanDari(dasar.hariIni)
  const { total } = ringkasanBulan(dasar.pos, dasar.transaksi, bulan)
  return {
    bulan,
    saldo: saldoSemuaPos(dasar.pos, dasar.transaksi),
    masuk: total.masuk,
    keluar: total.keluar,
    infaqJumat: infaqJumat(dasar.kategori, dasar.transaksi, dasar.hariIni),
  }
}

export async function muatLaporanKasPublik(
  db: Db,
  bulanDiminta: string | undefined,
  nowMs: number,
  masjidId: number = 1,
): Promise<LaporanKasPublik | null> {
  const dasar = await muatDasar(db, nowMs, masjidId)
  if (!dasar) return null
  const bulanIni = bulanDari(dasar.hariIni)
  const bulanTersedia = await muatBulanTersedia(db, bulanIni, masjidId)
  const bulan = pilihBulan(bulanDiminta, bulanTersedia, bulanIni)
  return {
    bulan,
    bulanTersedia,
    ringkasan: ringkasanBulan(dasar.pos, dasar.transaksi, bulan),
    kategoriPerPos: laporanKategori(
      dasar.pos,
      dasar.kategori,
      dasar.transaksi,
      bulan,
    ),
    diperbaruiPada: diperbaruiPada(
      bulan,
      await muatPeristiwa(db, masjidId),
      dasar.zona,
    ),
  }
}
