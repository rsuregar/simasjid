import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { redirect } from 'next/navigation'
import { kasPos, kasTransaksi } from '#/lib/db/schema'
import {
  ADMIN,
  BENDAHARA,
  EDITOR,
  HARI_INI,
  NOW,
  buatDbKas,
  idKategori,
  sisipTransaksi,
} from '../kas/helper'
import type { DbKas } from '../kas/helper'

const keadaan = vi.hoisted(() => ({
  db: null as unknown,
  pengguna: null as null | {
    id: string
    nama: string
    peran: string[]
    nonaktifPada: null
  },
}))

vi.mock('#/lib/db/client', () => ({
  get db() {
    return keadaan.db
  },
}))
vi.mock('#/lib/tv/segarkan', () => ({ segarkanTv: vi.fn(async () => {}) }))
vi.mock('#/lib/auth/sesi', () => ({
  wajibPeran: vi.fn(async (...diizinkan: string[]) => {
    const p = keadaan.pengguna
    if (!p) redirect('/masuk')
    if (!p.peran.some((x) => diizinkan.includes(x))) {
      throw new Response('Dilarang', { status: 403 })
    }
    return {
      user: {
        id: p.id,
        name: p.nama,
        peran: p.peran,
        nonaktifPada: p.nonaktifPada,
      },
    }
  }),
}))

const {
  batalkanTransaksiAction,
  catatTransaksiAction,
  simpanKategoriKasAction,
  simpanPosKasAction,
} = await import('#/app/admin/actions-m4')

let uji: DbKas
let kotakAmal: number

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  uji = await buatDbKas()
  keadaan.db = uji.db
  kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
})
afterEach(async () => {
  vi.useRealTimers()
  await uji.tutup()
})

function masuk(lebih: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    tanggal: HARI_INI,
    jenis: 'masuk',
    jumlah: 150_000,
    posId: uji.umumId,
    kategoriId: kotakAmal,
    keterangan: 'Kotak amal Jumat',
    ...lebih,
  }
}

async function idTransaksiBaru() {
  return sisipTransaksi(uji.db, {
    tanggal: HARI_INI,
    jenis: 'masuk',
    jumlah: 1000,
    posId: uji.umumId,
    kategoriId: kotakAmal,
  })
}

const AKSI: Array<[string, () => Promise<unknown>]> = [
  ['catatTransaksiAction', () => catatTransaksiAction(masuk())],
  [
    'batalkanTransaksiAction',
    async () =>
      batalkanTransaksiAction({
        id: await idTransaksiBaru(),
        alasan: 'Salah input',
      }),
  ],
  [
    'simpanPosKasAction',
    () =>
      simpanPosKasAction({ nama: 'Rekening', saldoAwal: 5000, aktif: true }),
  ],
  [
    'simpanKategoriKasAction',
    () =>
      simpanKategoriKasAction({
        nama: 'Zakat fitrah',
        jenis: 'masuk',
        aktif: true,
      }),
  ],
]

describe('peran pada empat aksi kas', () => {
  for (const [nama, jalankan] of AKSI) {
    describe(nama, () => {
      it('editor ditolak dengan Dilarang', async () => {
        keadaan.pengguna = EDITOR
        expect(await jalankan()).toEqual({ ok: false, error: 'Dilarang' })
      })
      it('admin berhasil', async () => {
        keadaan.pengguna = ADMIN
        expect(await jalankan()).toMatchObject({ ok: true })
      })
      it('bendahara berhasil', async () => {
        keadaan.pengguna = BENDAHARA
        expect(await jalankan()).toMatchObject({ ok: true })
      })
      it('tanpa sesi: redirect ke /masuk, tidak ditelan menjadi hasil galat', async () => {
        keadaan.pengguna = null
        const galat = await jalankan().then(
          () => null,
          (e: unknown) => e,
        )
        expect(isRedirectError(galat)).toBe(true)
        expect((galat as { digest: string }).digest).toContain('/masuk')
      })
    })
  }
})

describe('catatTransaksiAction', () => {
  it('menyimpan satu baris dengan jumlah dan pencatat yang benar', async () => {
    keadaan.pengguna = BENDAHARA
    const input = masuk()
    await catatTransaksiAction(input)
    const [baris] = await uji.db
      .select()
      .from(kasTransaksi)
      .where(eq(kasTransaksi.id, input.id))
    expect(baris.jumlah).toBe(150_000)
    expect(baris.dibuatOleh).toBe('u-bendahara')
  })

  it('kesalahan bisnis (tanggal masa depan) dikembalikan sebagai pesan', async () => {
    keadaan.pengguna = ADMIN
    expect(
      await catatTransaksiAction(masuk({ tanggal: '2026-12-12' })),
    ).toEqual({
      ok: false,
      error: 'Tanggal transaksi tidak boleh di masa depan',
    })
  })

  it('galat database tidak membocorkan SQL atau parameter ke klien', async () => {
    keadaan.pengguna = BENDAHARA
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    // NUL lolos skema tetapi ditolak Postgres (galat query, bukan galat bisnis)
    const hasil = await catatTransaksiAction(masuk({ keterangan: 'a\u0000b' }))
    expect(hasil).toEqual({ ok: false, error: 'Gagal mencatat transaksi' })
    expect(log).toHaveBeenCalledTimes(1)
    log.mockRestore()
  })

  it('kesalahan zod mengembalikan pesan isu pertama', async () => {
    keadaan.pengguna = ADMIN
    expect(await catatTransaksiAction(masuk({ jumlah: 0 }))).toEqual({
      ok: false,
      error: 'Jumlah harus lebih dari 0',
    })
  })
})

describe('simpanPosKasAction', () => {
  it('bendahara mengubah saldo awal pos yang ada: ditolak dengan pesan khusus', async () => {
    keadaan.pengguna = BENDAHARA
    expect(
      await simpanPosKasAction({
        id: uji.umumId,
        nama: 'Kas umum',
        saldoAwal: 9000,
        aktif: true,
      }),
    ).toEqual({
      ok: false,
      error: 'Hanya admin yang dapat mengubah saldo awal',
    })
    const [pos] = await uji.db
      .select()
      .from(kasPos)
      .where(eq(kasPos.id, uji.umumId))
    expect(pos.saldoAwal).toBe(0)
  })

  it('bendahara membuat pos baru dengan saldo awal: berhasil', async () => {
    keadaan.pengguna = BENDAHARA
    const hasil = await simpanPosKasAction({
      nama: 'Rekening bank',
      saldoAwal: 750_000,
      aktif: true,
    })
    expect(hasil).toMatchObject({ ok: true })
    const semua = await uji.db.select().from(kasPos)
    expect(semua.find((p) => p.nama === 'Rekening bank')?.saldoAwal).toBe(
      750_000,
    )
  })
})
