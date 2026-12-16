import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { randomUUID } from 'node:crypto'
import { auditKasPos, kasPos, masjid } from '#/lib/db/schema'
import { batalkanTransaksi, catatTransaksi } from '#/lib/kas/aksi'
import { muatHalamanKas } from '#/lib/kas/baca'
import { simpanMasjid } from '#/lib/masjid/repo'
import { keEpoch } from '#/lib/waktu/zona'
import {
  ADMIN,
  BENDAHARA,
  BULAN_INI,
  EDITOR,
  HARI_INI,
  NOW,
  buatDbKas,
  buatPos,
  harapkan403,
  idKategori,
  sisipTransaksi,
} from './helper'
import type { DbKas } from './helper'

let uji: DbKas
let kotakAmal: number
let listrik: number

beforeEach(async () => {
  uji = await buatDbKas()
  kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
  listrik = await idKategori(uji.db, 'Listrik & air', 'keluar')
})
afterEach(() => uji.tutup())

function masukDi(tanggal: string, jumlah = 1000, lebih = {}) {
  return sisipTransaksi(uji.db, {
    tanggal,
    jenis: 'masuk',
    jumlah,
    posId: uji.umumId,
    kategoriId: kotakAmal,
    ...lebih,
  })
}

describe('muatHalamanKas: peran dan prasyarat', () => {
  it('tanpa sesi: redirect', async () => {
    try {
      await muatHalamanKas(uji.db, null, {}, NOW)
      expect.unreachable('Seharusnya melempar redirect')
    } catch (err) {
      expect(isRedirectError(err)).toBe(true)
    }
  })
  it('editor: 403; bendahara dan admin: berhasil', async () => {
    await harapkan403(() => muatHalamanKas(uji.db, EDITOR, {}, NOW))
    await muatHalamanKas(uji.db, BENDAHARA, {}, NOW)
    await muatHalamanKas(uji.db, ADMIN, {}, NOW)
  })
  it('masjid belum diatur: galat', async () => {
    await uji.db.delete(masjid)
    await expect(muatHalamanKas(uji.db, ADMIN, {}, NOW)).rejects.toThrow(
      'Masjid belum diatur',
    )
  })
})

describe('muatHalamanKas: data dasar', () => {
  it('bulan default = bulan berjalan di zona masjid; pos dan kategori terurut', async () => {
    await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await buatPos(uji.db, { nama: 'Pembangunan', urutan: 0 })
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.zona).toBe('Asia/Makassar')
    expect(data.hariIni).toBe(HARI_INI)
    expect(data.bulan).toBe(BULAN_INI)
    // urutan sama (0): tie-break id → Kas umum (id 1) sebelum Pembangunan
    expect(data.pos.map((p) => p.nama)).toEqual([
      'Kas umum',
      'Pembangunan',
      'Bank',
    ])
    expect(data.kategori.map((k) => [k.jenis, k.nama])).toEqual([
      ['keluar', 'Listrik & air'],
      ['keluar', 'Kebersihan'],
      ['keluar', 'Honor petugas'],
      ['keluar', 'Kegiatan'],
      ['keluar', 'Lain-lain'],
      ['masuk', 'Infaq Jumat'],
      ['masuk', 'Kotak amal'],
      ['masuk', 'Donatur'],
      ['masuk', 'Lain-lain'],
    ])
    expect(data.transaksi).toEqual([])
    expect(data.tampilkanKasPublik).toBe(true)
  })

  it('bulan berjalan memakai zona: 00:30 WITA tanggal 1 sudah bulan baru walau UTC belum', async () => {
    const data = await muatHalamanKas(
      uji.db,
      ADMIN,
      {},
      keEpoch('2027-01-01', '00:30', 'Asia/Makassar'),
    )
    expect(data.hariIni).toBe('2027-01-01')
    expect(data.bulan).toBe('2027-01')
  })

  it('tampilkanKasPublik mengikuti pengaturan masjid', async () => {
    await simpanMasjid(uji.db, { tampilkanKasPublik: false })
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.tampilkanKasPublik).toBe(false)
  })
})

describe('muatHalamanKas: ringkasan', () => {
  it('saldo awal bulan memuat bulan sebelumnya; transaksi sesudah bulan terpilih diabaikan; batal dikecualikan', async () => {
    await uji.db.update(kasPos).set({ saldoAwal: 1_000_000 })
    await masukDi('2026-11-10', 500_000)
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-03',
      jenis: 'keluar',
      jumlah: 200_000,
      posId: uji.umumId,
      kategoriId: listrik,
    })
    await masukDi('2026-12-04', 70_000, {
      dibatalkanPada: new Date(NOW),
      dibatalkanOleh: 'u-admin',
      dibatalkanOlehNama: 'Admin Masjid',
      alasanBatal: 'Salah',
    })
    await masukDi('2027-01-05', 100_000)

    const des = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-12' }, NOW)
    expect(des.ringkasan.bulan).toBe('2026-12')
    expect(des.ringkasan.total).toEqual({
      saldoAwal: 1_500_000,
      masuk: 0,
      keluar: 200_000,
      saldoAkhir: 1_300_000,
    })
    expect(des.ringkasan.pos).toHaveLength(1)

    const nov = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-11' }, NOW)
    expect(nov.ringkasan.total).toEqual({
      saldoAwal: 1_000_000,
      masuk: 500_000,
      keluar: 0,
      saldoAkhir: 1_500_000,
    })
  })

  it('ringkasan mengabaikan filter pos dan kategori', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await masukDi('2026-12-02', 300)
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-03',
      jenis: 'keluar',
      jumlah: 100,
      posId: uji.umumId,
      kategoriId: listrik,
    })
    const data = await muatHalamanKas(
      uji.db,
      ADMIN,
      { posId: bank, kategoriId: listrik },
      NOW,
    )
    expect(data.transaksi).toEqual([])
    expect(data.ringkasan.total).toMatchObject({ masuk: 300, keluar: 100 })
    expect(data.ringkasan.pos.map((p) => p.nama)).toEqual(['Kas umum', 'Bank'])
  })
})

describe('muatHalamanKas: daftar transaksi', () => {
  it('menyaring per bulan (batas awal dan akhir termasuk), urut tanggal turun lalu dibuat pada turun', async () => {
    await masukDi('2026-11-30', 1)
    const awal = await masukDi('2026-12-01', 2)
    const kedua = await masukDi('2026-12-10', 3, {
      dibuatPada: new Date(NOW - 5000),
    })
    const ketiga = await masukDi('2026-12-10', 4, {
      dibuatPada: new Date(NOW + 5000),
    })
    const akhir = await masukDi('2026-12-31', 5)
    await masukDi('2027-01-01', 6)
    const data = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-12' }, NOW)
    expect(data.transaksi.map((t) => t.id)).toEqual([
      akhir,
      ketiga,
      kedua,
      awal,
    ])
  })

  it('filter pos mencakup transfer dari maupun ke pos itu; filter kategori', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    const lain = await buatPos(uji.db, { nama: 'Lain', urutan: 2 })
    const keluarDariUmum = await sisipTransaksi(uji.db, {
      tanggal: '2026-12-02',
      jenis: 'pindah',
      jumlah: 10,
      posId: uji.umumId,
      posTujuanId: bank,
    })
    const masukKeBank = await sisipTransaksi(uji.db, {
      tanggal: '2026-12-03',
      jenis: 'masuk',
      jumlah: 20,
      posId: bank,
      kategoriId: kotakAmal,
    })
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-04',
      jenis: 'pindah',
      jumlah: 30,
      posId: uji.umumId,
      posTujuanId: lain,
    })
    const keluarListrik = await sisipTransaksi(uji.db, {
      tanggal: '2026-12-05',
      jenis: 'keluar',
      jumlah: 40,
      posId: uji.umumId,
      kategoriId: listrik,
    })

    const diBank = await muatHalamanKas(uji.db, ADMIN, { posId: bank }, NOW)
    expect(diBank.transaksi.map((t) => t.id).sort()).toEqual(
      [keluarDariUmum, masukKeBank].sort(),
    )
    const dariBank = await muatHalamanKas(uji.db, ADMIN, { posId: lain }, NOW)
    expect(dariBank.transaksi).toHaveLength(1)

    const perKategori = await muatHalamanKas(
      uji.db,
      ADMIN,
      { kategoriId: listrik },
      NOW,
    )
    expect(perKategori.transaksi.map((t) => t.id)).toEqual([keluarListrik])
  })

  it('posId dan kategoriId yang bukan bilangan bulat positif diabaikan', async () => {
    await masukDi('2026-12-02')
    for (const buruk of [0, -3, 1.5, Number.NaN]) {
      const data = await muatHalamanKas(
        uji.db,
        ADMIN,
        { posId: buruk, kategoriId: buruk },
        NOW,
      )
      expect(data.transaksi, String(buruk)).toHaveLength(1)
    }
  })

  it('memuat nama pos, pos tujuan, kategori, pencatat; stempel waktu berupa string ISO', async () => {
    const bank = await buatPos(uji.db, { nama: 'Rekening bank', urutan: 1 })
    await sisipTransaksi(uji.db, {
      id: randomUUID(),
      tanggal: '2026-12-02',
      jenis: 'pindah',
      jumlah: 250_000,
      posId: uji.umumId,
      posTujuanId: bank,
      keterangan: 'Setor ke bank',
      dibuatPada: new Date(NOW - 1000),
    })
    await masukDi('2026-12-03', 5000, { keterangan: null })
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    const [masuk, pindah] = data.transaksi
    expect(masuk).toMatchObject({
      tanggal: '2026-12-03',
      jenis: 'masuk',
      jumlah: 5000,
      posId: uji.umumId,
      posNama: 'Kas umum',
      posTujuanId: null,
      posTujuanNama: null,
      kategoriId: kotakAmal,
      kategoriNama: 'Kotak amal',
      keterangan: null,
      dibuatOlehNama: 'Admin Masjid',
      dibuatPadaIso: new Date(NOW).toISOString(),
      terlambat: false,
      dibatalkan: null,
    })
    expect(pindah).toMatchObject({
      jenis: 'pindah',
      posTujuanId: bank,
      posTujuanNama: 'Rekening bank',
      kategoriId: null,
      kategoriNama: null,
      keterangan: 'Setor ke bank',
      dibuatPadaIso: new Date(NOW - 1000).toISOString(),
    })
  })

  it('transaksi batal tetap tampil dengan data pembatalan, tetapi tidak masuk ringkasan', async () => {
    const deps = { segarkanTv: vi.fn(async () => {}), nowMs: NOW }
    const input = {
      id: randomUUID(),
      tanggal: HARI_INI,
      jenis: 'masuk',
      jumlah: 90_000,
      posId: uji.umumId,
      kategoriId: kotakAmal,
    }
    await catatTransaksi(uji.db, ADMIN, input, deps)
    const nanti = NOW + 120_000
    await batalkanTransaksi(
      uji.db,
      BENDAHARA,
      { id: input.id, alasan: 'Salah nominal' },
      { ...deps, nowMs: nanti },
    )
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.transaksi).toHaveLength(1)
    expect(data.transaksi[0].dibatalkan).toEqual({
      olehNama: 'Bendahara Masjid',
      padaIso: new Date(nanti).toISOString(),
      alasan: 'Salah nominal',
    })
    expect(data.ringkasan.total.masuk).toBe(0)
    expect(data.ringkasan.total.saldoAkhir).toBe(0)
  })

  it('terlambat: dicatat di bulan setelah tanggal transaksi, dihitung di zona masjid', async () => {
    const lampau = await masukDi('2026-11-20') // dibuat Des 2026
    const baru = await masukDi('2026-12-05')
    // tgl 30 Nov dicatat 23:30 WITA tgl 30 Nov: masih Nov → tidak terlambat
    const tepat = await masukDi('2026-11-30', 1000, {
      dibuatPada: new Date(keEpoch('2026-11-30', '23:30', 'Asia/Makassar')),
    })
    // dicatat 00:30 WITA 1 Des (= 16:30Z 30 Nov): di zona masjid sudah Des → terlambat
    const lewat = await masukDi('2026-11-30', 1000, {
      dibuatPada: new Date(keEpoch('2026-12-01', '00:30', 'Asia/Makassar')),
    })
    const nov = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-11' }, NOW)
    const des = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-12' }, NOW)
    const flag = (d: typeof nov, id: string) =>
      d.transaksi.find((t) => t.id === id)?.terlambat
    expect(flag(nov, lampau)).toBe(true)
    expect(flag(nov, tepat)).toBe(false)
    expect(flag(nov, lewat)).toBe(true)
    expect(flag(des, baru)).toBe(false)
  })
})

describe('muatHalamanKas: bulan', () => {
  it('tanpa transaksi: hanya bulan berjalan', async () => {
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.bulanTersedia).toEqual(['2026-12'])
  })

  it('dari bulan transaksi paling awal (termasuk yang dibatalkan) sampai bulan berjalan, menaik', async () => {
    await masukDi('2026-10-15', 1000, {
      dibatalkanPada: new Date(NOW),
      dibatalkanOleh: 'u-admin',
      dibatalkanOlehNama: 'Admin Masjid',
      alasanBatal: 'Salah',
    })
    await masukDi('2026-12-02')
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.bulanTersedia).toEqual(['2026-10', '2026-11', '2026-12'])
  })

  it('melintasi pergantian tahun', async () => {
    await masukDi('2025-11-15')
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.bulanTersedia).toHaveLength(14)
    expect(data.bulanTersedia[0]).toBe('2025-11')
    expect(data.bulanTersedia[2]).toBe('2026-01')
    expect(data.bulanTersedia.at(-1)).toBe('2026-12')
  })

  it('bulan tidak valid atau tidak tersedia jatuh ke bulan berjalan; bulan terpakai dikembalikan', async () => {
    await masukDi('2026-10-15')
    for (const buruk of [
      '2026-13',
      '2026-00',
      '2026-1',
      'abc',
      '',
      '2026-10-01',
    ]) {
      const data = await muatHalamanKas(uji.db, ADMIN, { bulan: buruk }, NOW)
      expect(data.bulan, buruk).toBe('2026-12')
      expect(data.ringkasan.bulan).toBe('2026-12')
    }
    for (const takAda of ['2026-09', '2027-01']) {
      const data = await muatHalamanKas(uji.db, ADMIN, { bulan: takAda }, NOW)
      expect(data.bulan, takAda).toBe('2026-12')
    }
    const sah = await muatHalamanKas(uji.db, ADMIN, { bulan: '2026-10' }, NOW)
    expect(sah.bulan).toBe('2026-10')
  })
})

describe('muatHalamanKas: audit saldo awal', () => {
  it('memuat 50 baris terbaru, terbaru dahulu, beserta nama pos', async () => {
    const bank = await buatPos(uji.db, { nama: 'Rekening bank', urutan: 1 })
    const baris = Array.from({ length: 51 }, (_, i) => ({
      posId: i === 50 ? bank : uji.umumId,
      saldoAwalLama: i,
      saldoAwalBaru: i + 1,
      olehUserId: 'u-admin',
      olehNama: 'Admin Masjid',
      waktu: new Date(NOW + i * 1000),
    }))
    await uji.db.insert(auditKasPos).values(baris)
    const data = await muatHalamanKas(uji.db, ADMIN, {}, NOW)
    expect(data.auditSaldoAwal).toHaveLength(50)
    expect(data.auditSaldoAwal[0]).toEqual({
      posNama: 'Rekening bank',
      saldoAwalLama: 50,
      saldoAwalBaru: 51,
      olehNama: 'Admin Masjid',
      waktuIso: new Date(NOW + 50_000).toISOString(),
    })
    expect(data.auditSaldoAwal[1].posNama).toBe('Kas umum')
    expect(data.auditSaldoAwal[49].saldoAwalLama).toBe(1)
  })
})
