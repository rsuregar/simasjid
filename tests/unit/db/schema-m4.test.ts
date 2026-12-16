import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import { buatDbUji } from './helper'

const U1 = '11111111-1111-4111-8111-111111111111'
const U2 = '22222222-2222-4222-8222-222222222222'
const U3 = '33333333-3333-4333-8333-333333333333'
const U4 = '44444444-4444-4444-8444-444444444444'
const U5 = '55555555-5555-4555-8555-555555555555'

const dasar = {
  tanggal: '2026-12-11',
  jenis: 'masuk',
  jumlah: 1000,
  posId: 1,
  kategoriId: 1,
  dibuatOleh: 'u1',
  dibuatOlehNama: 'Bendahara',
}

/**
 * Menjalankan query yang harus gagal dan mengembalikan teks galatnya. Drizzle
 * membungkus galat Postgres di `cause`, jadi pesan aslinya ada di sana.
 */
async function galat(janji: PromiseLike<unknown>): Promise<string> {
  try {
    await janji
  } catch (e) {
    const err = e as { message?: string; cause?: { message?: string } }
    return `${err.message ?? ''} | ${err.cause?.message ?? ''}`
  }
  throw new Error('Query seharusnya gagal tetapi berhasil')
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
    expect(kat.map((k) => `${k.jenis}:${k.nama}`).sort()).toEqual([
      'keluar:Honor petugas',
      'keluar:Kebersihan',
      'keluar:Kegiatan',
      'keluar:Lain-lain',
      'keluar:Listrik & air',
      'masuk:Donatur',
      'masuk:Infaq Jumat',
      'masuk:Kotak amal',
      'masuk:Lain-lain',
    ])
    expect(kat.filter((k) => k.kode !== null)).toMatchObject([
      { nama: 'Infaq Jumat', jenis: 'masuk', kode: 'infaq-jumat' },
    ])
  })

  it('menolak data yang melanggar constraint, dengan alasan yang tepat', async () => {
    const sisip = (v: object) =>
      galat(uji.db.insert(kasTransaksi).values({ ...dasar, ...v } as never))
    const bentuk = /kas_transaksi_bentuk_check/

    expect(await sisip({ id: U1, jumlah: 0 })).toMatch(
      /kas_transaksi_jumlah_check/,
    )
    expect(
      await sisip({
        id: U1,
        jenis: 'pindah',
        kategoriId: null,
        posTujuanId: null,
      }),
    ).toMatch(bentuk)
    expect(
      await sisip({
        id: U1,
        jenis: 'pindah',
        kategoriId: null,
        posTujuanId: 1,
      }),
    ).toMatch(bentuk)
    expect(
      await sisip({ id: U1, jenis: 'pindah', kategoriId: 1, posTujuanId: 2 }),
    ).toMatch(bentuk)
    expect(await sisip({ id: U1, kategoriId: null })).toMatch(bentuk)
    expect(await sisip({ id: U1, posTujuanId: 1 })).toMatch(bentuk)
    expect(await sisip({ id: U1, dibatalkanPada: new Date() })).toMatch(
      /kas_transaksi_batal_check/,
    )
    // jenis tak dikenal juga melanggar bentuk; Postgres memeriksa bentuk lebih dulu
    expect(await sisip({ id: U1, jenis: 'lain' })).toMatch(bentuk)
    expect(await sisip({ id: U1, alasanBatal: 'salah input' })).toMatch(
      /kas_transaksi_batal_check/,
    )
    expect(await sisip({ id: U1, posId: 999 })).toMatch(
      /kas_transaksi_pos_id_kas_pos_id_fk/,
    )
  })

  it('menolak kategori kembar atau berjenis tidak dikenal', async () => {
    const sisip = (v: object) =>
      galat(uji.db.insert(kasKategori).values(v as never))
    expect(await sisip({ nama: 'Donatur', jenis: 'masuk' })).toMatch(
      /kas_kategori_masjid_nama_jenis_unik/,
    )
    expect(
      await sisip({ nama: 'Lain', jenis: 'masuk', kode: 'infaq-jumat' }),
    ).toMatch(/kas_kategori_masjid_kode_unik/)
    expect(await sisip({ nama: 'Aneh', jenis: 'pindah' })).toMatch(
      /kas_kategori_jenis_check/,
    )
    // nama yang sama boleh dipakai untuk jenis yang berbeda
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

  describe('penjaga immutabilitas (trigger)', () => {
    const batal = {
      dibatalkanPada: new Date('2026-12-11T05:00:00Z'),
      dibatalkanOleh: 'u1',
      dibatalkanOlehNama: 'Bendahara',
      alasanBatal: 'salah input',
    }
    const tidakBolehUbah = /Transaksi kas tidak boleh diubah/
    const tidakBolehHapus = /Transaksi kas tidak boleh dihapus/
    const sudahBatal = /Transaksi kas sudah dibatalkan/

    beforeAll(async () => {
      await uji.db.insert(kasPos).values({ nama: 'Rekening bank', urutan: 1 })
    })

    it('menolak perubahan setiap kolom data, juga bila digabung dengan pembatalan', async () => {
      await uji.db.insert(kasTransaksi).values({ ...dasar, id: U3 })
      const perubahan: Record<string, object> = {
        id: { id: U4 },
        tanggal: { tanggal: '2026-12-10' },
        jenis: { jenis: 'keluar' },
        jumlah: { jumlah: 5 },
        posId: { posId: 2 },
        posTujuanId: { posTujuanId: 2 },
        kategoriId: { kategoriId: 2 },
        keterangan: { keterangan: 'diubah' },
        dibuatOleh: { dibuatOleh: 'u2' },
        dibuatOlehNama: { dibuatOlehNama: 'Lain' },
        dibuatPada: { dibuatPada: new Date('2020-01-01T00:00:00Z') },
      }
      for (const [kolom, nilai] of Object.entries(perubahan)) {
        const pesan = await galat(
          uji.db
            .update(kasTransaksi)
            .set(nilai as never)
            .where(eq(kasTransaksi.id, U3)),
        )
        expect(pesan, kolom).toMatch(tidakBolehUbah)
      }
      const gabungan = await galat(
        uji.db
          .update(kasTransaksi)
          .set({ ...batal, jumlah: 5 })
          .where(eq(kasTransaksi.id, U3)),
      )
      expect(gabungan).toMatch(tidakBolehUbah)

      const [b] = await uji.db
        .select()
        .from(kasTransaksi)
        .where(eq(kasTransaksi.id, U3))
      expect(b).toMatchObject({ jumlah: 1000, dibatalkanPada: null })
    })

    it('menolak hapus; pembatalan hanya sekali, setelah itu baris beku', async () => {
      await uji.db.insert(kasTransaksi).values({ ...dasar, id: U5 })
      const baris = eq(kasTransaksi.id, U5)
      expect(await galat(uji.db.delete(kasTransaksi).where(baris))).toMatch(
        tidakBolehHapus,
      )

      await uji.db.update(kasTransaksi).set(batal).where(baris)
      const [b] = await uji.db.select().from(kasTransaksi).where(baris)
      expect(b).toMatchObject({
        alasanBatal: 'salah input',
        dibatalkanOlehNama: 'Bendahara',
      })

      expect(
        await galat(uji.db.update(kasTransaksi).set(batal).where(baris)),
      ).toMatch(sudahBatal)
      expect(
        await galat(
          uji.db
            .update(kasTransaksi)
            .set({ alasanBatal: 'alasan lain' })
            .where(baris),
        ),
      ).toMatch(sudahBatal)
      expect(
        await galat(
          uji.db
            .update(kasTransaksi)
            .set({
              dibatalkanPada: null,
              dibatalkanOleh: null,
              dibatalkanOlehNama: null,
              alasanBatal: null,
            })
            .where(baris),
        ),
      ).toMatch(sudahBatal)
      expect(await galat(uji.db.delete(kasTransaksi).where(baris))).toMatch(
        tidakBolehHapus,
      )
    })
  })
})
