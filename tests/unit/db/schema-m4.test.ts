import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import { buatDbUji } from './helper'

const U1 = '11111111-1111-4111-8111-111111111111'
const U2 = '22222222-2222-4222-8222-222222222222'
const U3 = '33333333-3333-4333-8333-333333333333'
const U4 = '44444444-4444-4444-8444-444444444444'

const dasar = {
  tanggal: '2026-12-11',
  jenis: 'masuk',
  jumlah: 1000,
  posId: 1,
  kategoriId: 1,
  dibuatOleh: 'u1',
  dibuatOlehNama: 'Bendahara',
}

describe('skema database M4', () => {
  let uji: Awaited<ReturnType<typeof buatDbUji>>

  beforeAll(async () => {
    uji = await buatDbUji()
  })
  afterAll(() => uji.tutup())

  it('seed: pos Kas umum dan 9 kategori dengan satu kode infaq-jumat', async () => {
    const pos = await uji.db.select().from(kasPos)
    expect(pos).toHaveLength(1)
    expect(pos[0]).toMatchObject({
      id: 1,
      nama: 'Kas umum',
      saldoAwal: 0,
      saldoAwalTanggal: null,
      aktif: true,
    })
    const kat = await uji.db.select().from(kasKategori)
    expect(kat).toHaveLength(9)
    expect(kat.filter((k) => k.kode !== null).map((k) => k.kode)).toEqual([
      'infaq-jumat',
    ])
    expect(kat.filter((k) => k.jenis === 'masuk')).toHaveLength(4)
    expect(kat.filter((k) => k.nama === 'Lain-lain')).toHaveLength(2)
  })

  it('menolak data yang melanggar check constraint', async () => {
    const tolak = (v: object) =>
      expect(
        uji.db.insert(kasTransaksi).values({ ...dasar, ...v } as never),
      ).rejects.toThrow()
    await tolak({ id: U1, jumlah: 0 })
    await tolak({
      id: U1,
      jenis: 'pindah',
      kategoriId: null,
      posTujuanId: null,
    })
    await tolak({ id: U1, jenis: 'pindah', kategoriId: null, posTujuanId: 1 })
    await tolak({ id: U1, kategoriId: null })
    await tolak({ id: U1, dibatalkanPada: new Date() })
    await tolak({ id: U1, jenis: 'lain' })
  })

  it('menolak (nama, jenis) kembar', async () => {
    await expect(
      uji.db.insert(kasKategori).values({ nama: 'Donatur', jenis: 'masuk' }),
    ).rejects.toThrow()
    await expect(
      uji.db.insert(kasKategori).values({ nama: 'Donatur', jenis: 'keluar' }),
    ).resolves.toBeDefined()
  })

  it('bigint kembali sebagai number di atas 2^31', async () => {
    const besar = 9_999_999_999_999
    await uji.db
      .insert(kasTransaksi)
      .values({ ...dasar, id: U2, jumlah: besar })
    const [b] = await uji.db
      .select()
      .from(kasTransaksi)
      .where(eq(kasTransaksi.id, U2))
    expect(b.jumlah).toBe(besar)
  })

  it('trigger: tolak ubah data dan hapus; pembatalan sekali saja', async () => {
    await uji.db.insert(kasTransaksi).values({ ...dasar, id: U3 })
    await expect(
      uji.db
        .update(kasTransaksi)
        .set({ jumlah: 5 })
        .where(eq(kasTransaksi.id, U3)),
    ).rejects.toThrow()
    await expect(
      uji.db.delete(kasTransaksi).where(eq(kasTransaksi.id, U3)),
    ).rejects.toThrow()

    const batal = {
      dibatalkanPada: new Date(),
      dibatalkanOleh: 'u1',
      dibatalkanOlehNama: 'Bendahara',
      alasanBatal: 'salah input',
    }
    await uji.db.update(kasTransaksi).set(batal).where(eq(kasTransaksi.id, U3))
    const [b] = await uji.db
      .select()
      .from(kasTransaksi)
      .where(eq(kasTransaksi.id, U3))
    expect(b.alasanBatal).toBe('salah input')
    await expect(
      uji.db.update(kasTransaksi).set(batal).where(eq(kasTransaksi.id, U3)),
    ).rejects.toThrow()
    void U4
  })
})
