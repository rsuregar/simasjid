import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { jadwalSalat, masjid } from '#/lib/db/schema'
import { buatDbUji } from './helper'

const dasar = {
  nama: 'Al Akhyar',
  alamat: 'Jl. Contoh',
  lat: -5.1,
  lng: 119.4,
  zonaWaktu: 'Asia/Makassar',
}

describe('skema database', () => {
  let uji: Awaited<ReturnType<typeof buatDbUji>>
  beforeAll(async () => {
    uji = await buatDbUji()
  })
  afterAll(() => uji.tutup())

  it('mendukung multi-masjid dengan slug unik dan menolak slug kembar', async () => {
    await uji.db.insert(masjid).values({ ...dasar, slug: 'masjid-satu' })
    await uji.db.insert(masjid).values({ ...dasar, slug: 'masjid-dua' })
    await expect(
      uji.db.insert(masjid).values({ ...dasar, slug: 'masjid-satu' }),
    ).rejects.toThrow()
  })

  it('menolak sumber selain kemenag/hitung', async () => {
    const jam = '04:00'
    await expect(
      uji.db.insert(jadwalSalat).values({
        tanggal: '2026-01-01',
        imsak: jam,
        subuh: jam,
        terbit: jam,
        dhuha: jam,
        dzuhur: jam,
        ashar: jam,
        maghrib: jam,
        isya: jam,
        sumber: 'lain',
      }),
    ).rejects.toThrow()
  })

  it('default iqamah sesuai spec', async () => {
    const [baris] = await uji.db
      .insert(masjid)
      .values({ ...dasar, slug: 'masjid-iqamah' })
      .returning()
    expect(baris.iqamahMenit).toEqual({
      subuh: 10,
      dzuhur: 10,
      ashar: 10,
      maghrib: 7,
      isya: 10,
    })
    expect(baris.koreksiMenit).toEqual({})
  })
})
