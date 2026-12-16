import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { auditKasPos, kasPos, masjid } from '#/lib/db/schema'
import { simpanPosKas, batalkanTransaksi, catatTransaksi } from '#/lib/kas/aksi'
import { muatTransaksiHitung } from '#/lib/kas/baca'
import { ringkasanBulan } from '#/lib/kas/hitung'
import {
  muatKasBeranda,
  muatLaporanKasPublik,
  ringkasanKasTv,
} from '#/lib/kas/publik'
import { simpanMasjid } from '#/lib/masjid/repo'
import { keEpoch } from '#/lib/waktu/zona'
import {
  ADMIN,
  HARI_INI,
  NOW,
  WAKTU_SEED,
  buatDbKas,
  buatPos,
  idKategori,
  sisipTransaksi,
} from './helper'
import type { DbKas } from './helper'

const ZONA = 'Asia/Makassar'

let uji: DbKas
let infaq: number
let kotakAmal: number
let listrik: number

beforeEach(async () => {
  uji = await buatDbKas()
  infaq = await idKategori(uji.db, 'Infaq Jumat', 'masuk')
  kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
  listrik = await idKategori(uji.db, 'Listrik & air', 'keluar')
})
afterEach(() => uji.tutup())

function transaksi(
  tanggal: string,
  jenis: 'masuk' | 'keluar',
  jumlah: number,
  kategoriId: number,
  lebih: Record<string, unknown> = {},
) {
  return sisipTransaksi(uji.db, {
    tanggal,
    jenis,
    jumlah,
    posId: uji.umumId,
    kategoriId,
    ...lebih,
  })
}

const BATAL = {
  dibatalkanPada: new Date(NOW),
  dibatalkanOleh: 'u-admin',
  dibatalkanOlehNama: 'Admin Masjid',
  alasanBatal: 'Salah catat rahasia',
}

describe('privasi (Review Focus 1)', () => {
  it('keterangan, nama pencatat, dan alasan batal tidak ada di keluaran publik', async () => {
    await transaksi('2026-12-11', 'masuk', 750_000, infaq, {
      keterangan: 'Hamba Allah — Bpk. Fulan',
      dibuatOlehNama: 'Bendahara Rahasia',
    })
    await transaksi('2026-12-10', 'masuk', 5000, kotakAmal, {
      keterangan: 'Titipan Ibu Fulanah',
      ...BATAL,
    })
    await transaksi('2026-11-10', 'keluar', 1000, listrik, {
      keterangan: 'Bayar PLN Pak Fulan',
    })
    const keluaran = JSON.stringify([
      await ringkasanKasTv(uji.db, NOW),
      await muatKasBeranda(uji.db, NOW),
      await muatLaporanKasPublik(uji.db, undefined, NOW),
      await muatLaporanKasPublik(uji.db, '2026-11', NOW),
    ])
    for (const rahasia of [
      'Hamba Allah',
      'Fulan',
      'Bendahara Rahasia',
      'Salah catat rahasia',
      'Admin Masjid',
      'keterangan',
    ]) {
      expect(keluaran, rahasia).not.toContain(rahasia)
    }
    // sanity: keluaran memang berisi angka-angkanya
    expect(keluaran).toContain('750000')
  })
})

describe('sakelar kas publik (Review Focus 5)', () => {
  it('mati: semua pembaca mengembalikan null', async () => {
    await transaksi('2026-12-11', 'masuk', 1000, infaq)
    await simpanMasjid(uji.db, { tampilkanKasPublik: false })
    expect(await ringkasanKasTv(uji.db, NOW)).toEqual({
      kas: null,
      terakhirDiubah: null,
    })
    expect(await muatKasBeranda(uji.db, NOW)).toBeNull()
    expect(await muatLaporanKasPublik(uji.db, undefined, NOW)).toBeNull()
  })

  it('masjid belum diatur: dianggap mati', async () => {
    await uji.db.delete(masjid)
    expect(await ringkasanKasTv(uji.db, NOW)).toEqual({
      kas: null,
      terakhirDiubah: null,
    })
    expect(await muatKasBeranda(uji.db, NOW)).toBeNull()
    expect(await muatLaporanKasPublik(uji.db, '2026-12', NOW)).toBeNull()
  })
})

describe('ringkasanKasTv: saldo dan infaq Jumat (R11)', () => {
  it('saldo dari semua pos; infaq = transaksi aktif kategori infaq-jumat pada Jumat terakhir', async () => {
    await uji.db.update(kasPos).set({ saldoAwal: 100_000 })
    await transaksi('2026-12-11', 'masuk', 750_000, infaq)
    await transaksi('2026-12-11', 'masuk', 250_000, infaq)
    await transaksi('2026-12-11', 'masuk', 9_999, infaq, BATAL) // batal: tidak dihitung
    await transaksi('2026-12-11', 'masuk', 40_000, kotakAmal) // kategori lain
    await transaksi('2026-12-10', 'masuk', 8_000, infaq) // bukan Jumat
    await transaksi('2026-12-11', 'keluar', 300_000, listrik)
    const { kas } = await ringkasanKasTv(uji.db, NOW)
    // 100.000 + 750.000 + 250.000 + 8.000 + 40.000 - 300.000 (yang batal diabaikan)
    expect(kas).toEqual({
      saldo: 848_000,
      infaqJumat: { tanggal: '2026-12-11', jumlah: 1_000_000 },
      sorot: false,
      bulan: '2026-12',
      masukBulanIni: 1_048_000,
      keluarBulanIni: 300_000,
      perPos: [{ nama: 'Kas umum', saldo: 848_000 }],
    })
  })

  it('hari bukan Jumat memakai Jumat sebelumnya', async () => {
    await transaksi('2026-12-04', 'masuk', 600_000, infaq)
    await transaksi('2026-12-11', 'masuk', 700_000, infaq)
    const kamis = keEpoch('2026-12-10', '12:00', ZONA)
    const sabtu = keEpoch('2026-12-12', '12:00', ZONA)
    expect((await ringkasanKasTv(uji.db, kamis)).kas?.infaqJumat).toEqual({
      tanggal: '2026-12-04',
      jumlah: 600_000,
    })
    expect((await ringkasanKasTv(uji.db, sabtu)).kas?.infaqJumat).toEqual({
      tanggal: '2026-12-11',
      jumlah: 700_000,
    })
  })

  it('hari ditentukan di zona masjid: Jumat 00:30 WITA masih Kamis di UTC', async () => {
    await transaksi('2026-12-18', 'masuk', 123_000, infaq)
    const lewatTengahMalam = keEpoch('2026-12-18', '00:30', ZONA) // 2026-12-17T16:30Z
    expect(new Date(lewatTengahMalam).toISOString()).toBe(
      '2026-12-17T16:30:00.000Z',
    )
    const { kas } = await ringkasanKasTv(uji.db, lewatTengahMalam)
    expect(kas?.infaqJumat).toEqual({ tanggal: '2026-12-18', jumlah: 123_000 })
  })

  it('pindah antar-pos tidak mengubah saldo gabungan', async () => {
    const bank = await buatPos(uji.db, {
      nama: 'Bank',
      urutan: 1,
      saldoAwal: 2_000_000,
    })
    await transaksi('2026-12-05', 'masuk', 1_000_000, kotakAmal)
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-06',
      jenis: 'pindah',
      jumlah: 400_000,
      posId: uji.umumId,
      posTujuanId: bank,
    })
    const { kas } = await ringkasanKasTv(uji.db, NOW)
    expect(kas?.saldo).toBe(3_000_000)
  })
})

describe('ringkasanKasTv: terakhirDiubah (C9)', () => {
  it('hanya pos seed: waktu dibuat pos; tanpa pos sama sekali: null', async () => {
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toEqual(
      WAKTU_SEED,
    )
    await uji.db.delete(kasPos)
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toBeNull()
  })

  it('bergerak karena transaksi baru, pembatalan, perubahan saldo awal, dan pos baru', async () => {
    const deps = (nowMs: number) => ({
      segarkanTv: vi.fn(async () => {}),
      nowMs,
    })
    const t1 = NOW
    const id = randomUUID()
    await catatTransaksi(
      uji.db,
      ADMIN,
      {
        id,
        tanggal: HARI_INI,
        jenis: 'masuk',
        jumlah: 1000,
        posId: uji.umumId,
        kategoriId: kotakAmal,
      },
      deps(t1),
    )
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toEqual(
      new Date(t1),
    )

    const t2 = t1 + 60_000
    await batalkanTransaksi(
      uji.db,
      ADMIN,
      { id, alasan: 'Salah input' },
      deps(t2),
    )
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toEqual(
      new Date(t2),
    )

    const t3 = t2 + 60_000
    await simpanPosKas(
      uji.db,
      ADMIN,
      { id: uji.umumId, nama: 'Kas umum', saldoAwal: 5000, aktif: true },
      deps(t3),
    )
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toEqual(
      new Date(t3),
    )

    const t4 = t3 + 60_000
    await simpanPosKas(
      uji.db,
      ADMIN,
      { nama: 'Bank', saldoAwal: 0, aktif: true },
      deps(t4),
    )
    expect((await ringkasanKasTv(uji.db, NOW)).terakhirDiubah).toEqual(
      new Date(t4),
    )
  })
})

describe('muatKasBeranda', () => {
  it('bulan berjalan, masuk/keluar bulan ini, saldo semua pos, infaq Jumat', async () => {
    await uji.db.update(kasPos).set({ saldoAwal: 1_000_000 })
    await transaksi('2026-11-20', 'masuk', 400_000, kotakAmal) // bulan lalu: bukan masuk bulan ini
    await transaksi('2026-12-11', 'masuk', 300_000, infaq)
    await transaksi('2026-12-02', 'masuk', 100_000, kotakAmal)
    await transaksi('2026-12-03', 'keluar', 150_000, listrik)
    await transaksi('2026-12-03', 'keluar', 777, listrik, BATAL)
    expect(await muatKasBeranda(uji.db, NOW)).toEqual({
      bulan: '2026-12',
      saldo: 1_650_000,
      masuk: 400_000,
      keluar: 150_000,
      infaqJumat: { tanggal: '2026-12-11', jumlah: 300_000 },
    })
  })

  it('saldo sama dengan saldo akhir total ringkasan bulan ini: dua pos dengan pindah, satu pos nonaktif bersaldo 0 (C13)', async () => {
    const bank = await buatPos(uji.db, {
      nama: 'Bank',
      urutan: 1,
      saldoAwal: 2_000_000,
      saldoAwalTanggal: '2026-12-01',
    })
    const tutup = await buatPos(uji.db, {
      nama: 'Dana lama',
      urutan: 2,
      saldoAwal: 0,
      aktif: false,
    })
    await transaksi('2026-12-02', 'masuk', 900_000, kotakAmal)
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-04',
      jenis: 'pindah',
      jumlah: 400_000,
      posId: uji.umumId,
      posTujuanId: bank,
    })
    // pos lama pernah dipakai tetapi nol saldonya
    await transaksi('2026-12-01', 'masuk', 50_000, kotakAmal, { posId: tutup })
    await transaksi('2026-12-03', 'keluar', 50_000, listrik, { posId: tutup })

    const beranda = await muatKasBeranda(uji.db, NOW)
    expect(beranda?.saldo).toBe(2_900_000) // 900.000 + 2.000.000 + 0

    const posRows = await uji.db.select().from(kasPos)
    const ringkasan = ringkasanBulan(
      posRows,
      await muatTransaksiHitung(uji.db),
      '2026-12',
    )
    expect(ringkasan.total.saldoAkhir).toBe(2_900_000)
    expect(beranda?.saldo).toBe(ringkasan.total.saldoAkhir)
  })
})

describe('muatLaporanKasPublik', () => {
  it('bulan terpakai, bulan tersedia, ringkasan, dan total per kategori per pos', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await transaksi('2026-10-05', 'masuk', 10_000, kotakAmal)
    await transaksi('2026-11-05', 'masuk', 200_000, kotakAmal)
    await transaksi('2026-11-06', 'masuk', 50_000, kotakAmal)
    await transaksi('2026-11-07', 'keluar', 30_000, listrik)
    await transaksi('2026-11-08', 'masuk', 5_000, infaq, { posId: bank })
    await transaksi('2026-11-09', 'masuk', 1_234, infaq, BATAL)
    const laporan = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
    expect(laporan?.bulan).toBe('2026-11')
    expect(laporan?.bulanTersedia).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(laporan?.ringkasan.total).toEqual({
      saldoAwal: 10_000,
      masuk: 255_000,
      keluar: 30_000,
      saldoAkhir: 235_000,
    })
    expect(laporan?.kategoriPerPos).toEqual([
      {
        posId: uji.umumId,
        nama: 'Kas umum',
        masuk: [{ kategoriId: kotakAmal, nama: 'Kotak amal', jumlah: 250_000 }],
        keluar: [
          { kategoriId: listrik, nama: 'Listrik & air', jumlah: 30_000 },
        ],
      },
      {
        posId: bank,
        nama: 'Bank',
        masuk: [{ kategoriId: infaq, nama: 'Infaq Jumat', jumlah: 5_000 }],
        keluar: [],
      },
    ])
  })

  it('bulan tidak valid atau tidak tersedia memakai bulan berjalan; tanpa bulan juga', async () => {
    await transaksi('2026-10-05', 'masuk', 1, kotakAmal)
    for (const bulan of [undefined, 'xx', '2026-13', '2026-09', '2027-01']) {
      const laporan = await muatLaporanKasPublik(uji.db, bulan, NOW)
      expect(laporan?.bulan, String(bulan)).toBe('2026-12')
      expect(laporan?.ringkasan.bulan).toBe('2026-12')
    }
  })

  describe('diperbaruiPada (A3)', () => {
    it('bulan yang sudah ditutup dan dapat transaksi baru: tanggal pencatatan; bulan berjalan: null', async () => {
      await transaksi('2026-11-20', 'masuk', 1000, kotakAmal) // dibuat NOW (2026-12-11)
      const nov = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
      expect(nov?.diperbaruiPada).toBe('2026-12-11')
      const des = await muatLaporanKasPublik(uji.db, '2026-12', NOW)
      expect(des?.diperbaruiPada).toBeNull()
    })

    it('transaksi dicatat dalam bulannya sendiri: tanpa catatan', async () => {
      await transaksi('2026-11-20', 'masuk', 1000, kotakAmal, {
        dibuatPada: new Date(keEpoch('2026-11-21', '10:00', ZONA)),
      })
      const nov = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
      expect(nov?.diperbaruiPada).toBeNull()
    })

    it('tanggal pencatatan dihitung di zona masjid', async () => {
      // 00:30 WITA 1 Des = 16:30Z 30 Nov; di UTC masih November, di WITA sudah Desember
      await transaksi('2026-11-20', 'masuk', 1000, kotakAmal, {
        dibuatPada: new Date(keEpoch('2026-12-01', '00:30', ZONA)),
      })
      const nov = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
      expect(nov?.diperbaruiPada).toBe('2026-12-01')
    })

    it('pembatalan setelah bulan berakhir juga dicatat', async () => {
      await transaksi('2026-11-20', 'masuk', 1000, kotakAmal, {
        dibuatPada: new Date(keEpoch('2026-11-21', '10:00', ZONA)),
        ...BATAL,
        dibatalkanPada: new Date(keEpoch('2026-12-08', '09:00', ZONA)),
      })
      const nov = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
      expect(nov?.diperbaruiPada).toBe('2026-12-08')
    })

    it('transaksi bertanggal sesudah bulan itu tidak menandai bulan itu', async () => {
      await transaksi('2026-12-05', 'masuk', 1000, kotakAmal)
      const nov = await muatLaporanKasPublik(uji.db, '2026-11', NOW)
      expect(nov?.diperbaruiPada).toBeNull()
    })

    it('perubahan saldo awal tanpa tanggal menandai bulan lampau; dengan tanggal baru sesudah bulan itu tidak', async () => {
      await transaksi('2026-10-05', 'masuk', 1, kotakAmal, {
        dibuatPada: new Date(keEpoch('2026-10-05', '10:00', ZONA)),
      })
      await uji.db.insert(auditKasPos).values({
        posId: uji.umumId,
        saldoAwalLama: null,
        saldoAwalBaru: 100,
        tanggalLama: null,
        tanggalBaru: '2026-12-01',
        olehUserId: 'u-admin',
        olehNama: 'Admin Masjid',
        waktu: new Date(NOW),
      })
      // satu sisi tanggal null → berlaku sejak awal pencatatan → semua bulan lampau berubah
      const sebelum = await muatLaporanKasPublik(uji.db, '2026-10', NOW)
      expect(sebelum?.diperbaruiPada).toBe('2026-12-11')

      await uji.db.delete(auditKasPos)
      await uji.db.insert(auditKasPos).values({
        posId: uji.umumId,
        saldoAwalLama: 100,
        saldoAwalBaru: 200,
        tanggalLama: '2026-12-01',
        tanggalBaru: '2026-12-05',
        olehUserId: 'u-admin',
        olehNama: 'Admin Masjid',
        waktu: new Date(NOW),
      })
      // kedua tanggal di Desember: Oktober tidak terpengaruh
      const sesudah = await muatLaporanKasPublik(uji.db, '2026-10', NOW)
      expect(sesudah?.diperbaruiPada).toBeNull()
    })

    it('perubahan saldo awal lewat aksi admin menandai bulan lampau', async () => {
      await transaksi('2026-10-05', 'masuk', 1, kotakAmal, {
        dibuatPada: new Date(keEpoch('2026-10-05', '10:00', ZONA)),
      })
      await simpanPosKas(
        uji.db,
        ADMIN,
        { id: uji.umumId, nama: 'Kas umum', saldoAwal: 500, aktif: true },
        { segarkanTv: vi.fn(async () => {}), nowMs: NOW },
      )
      const okt = await muatLaporanKasPublik(uji.db, '2026-10', NOW)
      expect(okt?.diperbaruiPada).toBe('2026-12-11')
    })
  })
})
