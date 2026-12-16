import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatDbUji } from '../db/helper'
import { jalankanSimpanTampilkanKas } from '#/lib/admin/aksi'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'

const ADMIN = {
  id: 'u-admin',
  nama: 'Admin',
  peran: ['admin'],
  nonaktifPada: null,
}
const BENDAHARA = {
  id: 'u-bendahara',
  nama: 'Bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
}
const EDITOR = {
  id: 'u-editor',
  nama: 'Editor',
  peran: ['editor'],
  nonaktifPada: null,
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await simpanMasjid(uji.db, {
    nama: 'Masjid Uji',
    alamat: 'Jl. Uji 1',
    lat: -5.14,
    lng: 119.41,
    zonaWaktu: 'Asia/Makassar',
  })
})
afterEach(() => uji.tutup())

describe('jalankanSimpanTampilkanKas', () => {
  it('admin dapat menyimpan sakelar tampilkanKasPublik dan memanggil segarkanTv', async () => {
    const segarkanTv = vi.fn(async () => {})
    await jalankanSimpanTampilkanKas(
      uji.db,
      ADMIN,
      { tampilkan: false },
      { segarkanTv },
    )
    expect((await bacaMasjid(uji.db))?.tampilkanKasPublik).toBe(false)
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    await jalankanSimpanTampilkanKas(
      uji.db,
      ADMIN,
      { tampilkan: true },
      { segarkanTv },
    )
    expect((await bacaMasjid(uji.db))?.tampilkanKasPublik).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(2)
  })

  it('bendahara dan editor ditolak dengan 403 Response', async () => {
    const segarkanTv = vi.fn(async () => {})
    for (const user of [BENDAHARA, EDITOR]) {
      let thrown: unknown
      try {
        await jalankanSimpanTampilkanKas(
          uji.db,
          user,
          { tampilkan: false },
          { segarkanTv },
        )
      } catch (e) {
        thrown = e
      }
      expect(thrown).toBeInstanceOf(Response)
      expect((thrown as Response).status).toBe(403)
    }
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('menolak input non-boolean', async () => {
    const segarkanTv = vi.fn(async () => {})
    await expect(
      jalankanSimpanTampilkanKas(
        uji.db,
        ADMIN,
        { tampilkan: 'ya' },
        { segarkanTv },
      ),
    ).rejects.toThrow()
    expect(segarkanTv).not.toHaveBeenCalled()
  })
})
