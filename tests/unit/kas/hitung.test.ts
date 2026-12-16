import { describe, expect, it } from 'vitest'
import {
  akhirBulan,
  daftarBulan,
  dicatatTerlambat,
  diperbaruiPada,
  efekPada,
  infaqJumat,
  jumatTerakhir,
  laporanKategori,
  ringkasanBulan,
  saldoPos,
  saldoSemuaPos,
  type KategoriHitung,
  type PosHitung,
  type TransaksiHitung,
} from '#/lib/kas/hitung'

const pos = (p: Partial<PosHitung> & { id: number }): PosHitung => ({
  nama: `Pos ${p.id}`,
  saldoAwal: 0,
  saldoAwalTanggal: null,
  aktif: true,
  urutan: p.id,
  ...p,
})
let n = 0
const trx = (t: Partial<TransaksiHitung>): TransaksiHitung => ({
  id: `t${n++}`,
  tanggal: '2026-12-01',
  jenis: 'masuk',
  jumlah: 100,
  posId: 1,
  posTujuanId: null,
  kategoriId: 1,
  dibatalkan: false,
  ...t,
})
const kategori: KategoriHitung[] = [
  { id: 1, nama: 'Infaq Jumat', jenis: 'masuk', kode: 'infaq-jumat' },
  { id: 2, nama: 'Donatur', jenis: 'masuk', kode: null },
  { id: 3, nama: 'Listrik', jenis: 'keluar', kode: null },
]

describe('saldo', () => {
  const p1 = pos({ id: 1, saldoAwal: 1000 })
  const p2 = pos({ id: 2 })
  const data = [
    trx({ tanggal: '2026-11-30', jumlah: 500 }),
    trx({ tanggal: '2026-12-02', jenis: 'keluar', kategoriId: 3, jumlah: 200 }),
    trx({ tanggal: '2026-12-03', jumlah: 999, dibatalkan: true }),
    trx({
      tanggal: '2026-12-04',
      jenis: 'pindah',
      posTujuanId: 2,
      kategoriId: null,
      jumlah: 300,
    }),
  ]
  it('saldoPos dengan dan tanpa sampai', () => {
    expect(saldoPos(p1, data)).toBe(1000 + 500 - 200 - 300)
    expect(saldoPos(p1, data, '2026-11-30')).toBe(1500)
    expect(saldoPos(p2, data)).toBe(300)
  })
  it('pindah tidak mengubah total dan batal diabaikan', () => {
    expect(saldoSemuaPos([p1, p2], data)).toBe(1000 + 500 - 200)
    expect(efekPada(data[2], 1)).toBe(0)
    expect(efekPada(data[3], 2)).toBe(300)
    expect(efekPada(data[3], 3)).toBe(0)
    expect(efekPada(data[1], 1)).toBe(-200) // keluar mengurangi pos asalnya
    expect(efekPada(data[1], 2)).toBe(0) // dan tidak menyentuh pos lain
    expect(efekPada(data[0], 2)).toBe(0) // masuk di pos 1 tidak menambah pos 2
  })
})

describe('ringkasanBulan', () => {
  it('saldo awal bulan membawa bulan sebelumnya; total tanpa pindah', () => {
    const p1 = pos({ id: 1, saldoAwal: 1000 })
    const p2 = pos({ id: 2 })
    const data = [
      trx({ tanggal: '2026-11-15', jumlah: 500 }),
      trx({ tanggal: '2026-12-02', jumlah: 200 }),
      trx({
        tanggal: '2026-12-03',
        jenis: 'keluar',
        kategoriId: 3,
        jumlah: 50,
      }),
      trx({
        tanggal: '2026-12-31',
        jenis: 'pindah',
        posTujuanId: 2,
        kategoriId: null,
        jumlah: 100,
      }),
      trx({ tanggal: '2027-01-01', jumlah: 7777 }),
      trx({ tanggal: '2026-12-05', jumlah: 888, dibatalkan: true }),
    ]
    const r = ringkasanBulan([p1, p2], data, '2026-12')
    expect(r.pos[0]).toMatchObject({
      saldoAwal: 1500,
      masuk: 200,
      keluar: 50,
      pindahKeluar: 100,
      pindahMasuk: 0,
      saldoAkhir: 1550,
    })
    expect(r.pos[1]).toMatchObject({
      saldoAwal: 0,
      pindahMasuk: 100,
      saldoAkhir: 100,
    })
    expect(r.total).toEqual({
      saldoAwal: 1500,
      masuk: 200,
      keluar: 50,
      saldoAkhir: 1650,
    })
    const jan = ringkasanBulan([p1, p2], data, '2027-01')
    expect(jan.pos[0].saldoAwal).toBe(1550)
  })
  it('pos yang mulai pertengahan bulan tampil; yang mulai bulan depan tidak', () => {
    const tengah = pos({
      id: 1,
      saldoAwal: 700,
      saldoAwalTanggal: '2026-12-15',
    })
    const depan = pos({ id: 2, saldoAwal: 50, saldoAwalTanggal: '2027-01-01' })
    const r = ringkasanBulan([tengah, depan], [], '2026-12')
    expect(r.pos.map((b) => b.posId)).toEqual([1])
    expect(r.pos[0].saldoAwal).toBe(700)
  })
  it('pos nonaktif tanpa saldo dan aktivitas disembunyikan', () => {
    const mati = pos({ id: 2, aktif: false })
    const r = ringkasanBulan([pos({ id: 1 }), mati], [], '2026-12')
    expect(r.pos.map((b) => b.posId)).toEqual([1])
    const ada = ringkasanBulan(
      [pos({ id: 1 }), mati],
      [trx({ posId: 2 })],
      '2026-12',
    )
    expect(ada.pos.map((b) => b.posId)).toEqual([1, 2])
  })
  it('batas bulan: 31 Des ke 1 Jan dan 29 Feb 2028 ke 1 Maret', () => {
    const p1 = pos({ id: 1, saldoAwal: 10 })
    const data = [
      trx({ tanggal: '2027-12-31', jumlah: 100 }),
      trx({ tanggal: '2028-01-01', jumlah: 1000 }),
      trx({ tanggal: '2028-02-29', jumlah: 5 }),
      trx({ tanggal: '2028-03-01', jumlah: 7 }),
    ]
    const bulan = (b: string) => ringkasanBulan([p1], data, b).pos[0]
    expect(bulan('2027-12')).toMatchObject({
      saldoAwal: 10,
      masuk: 100,
      saldoAkhir: 110,
    })
    expect(bulan('2028-01')).toMatchObject({
      saldoAwal: 110,
      masuk: 1000,
      saldoAkhir: 1110,
    })
    expect(bulan('2028-02')).toMatchObject({
      saldoAwal: 1110,
      masuk: 5,
      saldoAkhir: 1115,
    })
    expect(bulan('2028-03')).toMatchObject({
      saldoAwal: 1115,
      masuk: 7,
      saldoAkhir: 1122,
    })
  })
})

describe('laporanKategori', () => {
  it('membuang kategori nol, pindah, dan batal', () => {
    const data = [
      trx({ kategoriId: 1, jumlah: 100 }),
      trx({ kategoriId: 1, jumlah: 50 }),
      trx({ kategoriId: 2, jumlah: 999, dibatalkan: true }),
      trx({ jenis: 'keluar', kategoriId: 3, jumlah: 30 }),
      trx({ jenis: 'pindah', posTujuanId: 2, kategoriId: null, jumlah: 400 }),
    ]
    const r = laporanKategori(
      [pos({ id: 1 }), pos({ id: 2 })],
      kategori,
      data,
      '2026-12',
    )
    expect(r).toHaveLength(1)
    expect(r[0].masuk).toEqual([
      { kategoriId: 1, nama: 'Infaq Jumat', jumlah: 150 },
    ])
    expect(r[0].keluar).toEqual([
      { kategoriId: 3, nama: 'Listrik', jumlah: 30 },
    ])
  })
  it('mengurutkan pos menurut urutan, bukan menurut id', () => {
    const data = [trx({ posId: 1, jumlah: 10 }), trx({ posId: 2, jumlah: 20 })]
    const r = laporanKategori(
      [pos({ id: 1, urutan: 2 }), pos({ id: 2, urutan: 1 })],
      kategori,
      data,
      '2026-12',
    )
    expect(r.map((p) => p.posId)).toEqual([2, 1])
  })
})

describe('jumat dan infaq', () => {
  it('jumatTerakhir', () => {
    expect(jumatTerakhir('2026-12-11')).toBe('2026-12-11') // Jumat
    expect(jumatTerakhir('2026-12-12')).toBe('2026-12-11') // Sabtu
    expect(jumatTerakhir('2026-12-10')).toBe('2026-12-04') // Kamis
  })
  it('infaqJumat hanya kategori kode, Jumat itu, dan tidak batal', () => {
    const data = [
      trx({ tanggal: '2026-12-11', kategoriId: 1, jumlah: 100 }),
      trx({ tanggal: '2026-12-11', kategoriId: 1, jumlah: 25 }),
      trx({ tanggal: '2026-12-11', kategoriId: 2, jumlah: 900 }),
      trx({ tanggal: '2026-12-04', kategoriId: 1, jumlah: 800 }),
      trx({
        tanggal: '2026-12-11',
        kategoriId: 1,
        jumlah: 700,
        dibatalkan: true,
      }),
    ]
    expect(infaqJumat(kategori, data, '2026-12-12')).toEqual({
      tanggal: '2026-12-11',
      jumlah: 125,
    })
    expect(infaqJumat([], data, '2026-12-12').jumlah).toBe(0)
  })
})

describe('diperbaruiPada & dicatatTerlambat', () => {
  const zona = 'Asia/Makassar' as const
  it('hanya peristiwa setelah akhir bulan yang berdampak', () => {
    const peristiwa = [
      { sampaiTanggal: '2026-11-20', waktu: new Date('2026-12-05T04:00:00Z') },
      { sampaiTanggal: '2026-11-25', waktu: new Date('2026-12-09T04:00:00Z') },
      { sampaiTanggal: '2026-12-02', waktu: new Date('2026-12-10T04:00:00Z') }, // transaksi bulan depan
      { sampaiTanggal: '2026-11-10', waktu: new Date('2026-11-20T04:00:00Z') }, // dalam bulan
    ]
    expect(diperbaruiPada('2026-11', peristiwa, zona)).toBe('2026-12-09')
    expect(diperbaruiPada('2026-12', peristiwa, zona)).toBeNull()
    expect(diperbaruiPada('2026-10', peristiwa.slice(0, 1), zona)).toBeNull()
  })
  it('sampaiTanggal null memengaruhi semua bulan', () => {
    const p = [{ sampaiTanggal: null, waktu: new Date('2026-12-09T04:00:00Z') }]
    expect(diperbaruiPada('2026-03', p, zona)).toBe('2026-12-09')
  })
  it('memakai zona masjid untuk tanggal peristiwa', () => {
    // 2026-11-30T16:30Z = 2026-12-01 00:30 Makassar
    const p = [
      { sampaiTanggal: '2026-11-01', waktu: new Date('2026-11-30T16:30:00Z') },
    ]
    expect(diperbaruiPada('2026-11', p, zona)).toBe('2026-12-01')
    expect(diperbaruiPada('2026-11', p, 'Asia/Jakarta')).toBeNull()
  })
  it('dicatatTerlambat melewati batas bulan di Makassar', () => {
    // 2026-11-30T16:30Z = 2026-12-01 00:30 Makassar
    const dibuat = new Date('2026-11-30T16:30:00Z')
    expect(dicatatTerlambat('2026-11-30', dibuat, zona)).toBe(true)
    expect(dicatatTerlambat('2026-11-30', dibuat, 'Asia/Jakarta')).toBe(false)
    expect(dicatatTerlambat('2026-12-01', dibuat, zona)).toBe(false)
  })
})

describe('bulan', () => {
  it('akhirBulan dan daftarBulan', () => {
    expect(akhirBulan('2028-02')).toBe('2028-02-29')
    expect(akhirBulan('2027-02')).toBe('2027-02-28')
    expect(akhirBulan('2026-12')).toBe('2026-12-31')
    expect(daftarBulan('2026-11', '2027-02')).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ])
    expect(daftarBulan('2026-12', '2026-12')).toEqual(['2026-12'])
    expect(daftarBulan('2027-01', '2026-12')).toEqual([])
    expect(daftarBulan('9999-12', '9999-12')).toEqual(['9999-12'])
  })
  it('daftarBulan mengisi tahun dengan nol di depan agar urutan teks benar', () => {
    expect(daftarBulan('0202-12', '0203-02')).toEqual([
      '0202-12',
      '0203-01',
      '0203-02',
    ])
  })
})
