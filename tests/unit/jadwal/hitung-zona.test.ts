import { afterEach, describe, expect, it } from 'vitest'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import type { ZonaWaktu } from '#/lib/waktu/zona'

const TZ_AWAL = process.env.TZ
afterEach(() => {
  if (TZ_AWAL === undefined) delete process.env.TZ
  else process.env.TZ = TZ_AWAL
})

const LOKASI: Array<[string, number, number, ZonaWaktu]> = [
  ['Jakarta', -6.2088, 106.8456, 'Asia/Jakarta'],
  ['Makassar', -5.1477, 119.4327, 'Asia/Makassar'],
  ['Jayapura', -2.5337, 140.7181, 'Asia/Jayapura'],
]
const TANGGAL = ['2026-01-01', '2026-03-29', '2026-12-31', '2027-02-14']
const TZ_RUNTIME = [
  'UTC',
  'Asia/Jakarta',
  'Asia/Jayapura',
  'America/Los_Angeles',
  'Pacific/Kiritimati',
  'Europe/London',
]

describe('hitungJadwal tidak bergantung zona runtime', () => {
  it.each(LOKASI)('%s identik di semua TZ runtime', (_n, lat, lng, zona) => {
    for (const tgl of TANGGAL) {
      const hasil = TZ_RUNTIME.map((tz) => {
        process.env.TZ = tz
        return hitungJadwal(tgl, lat, lng, zona)
      })
      for (const h of hasil) expect(h).toEqual(hasil[0])
    }
  })

  it('jam di zona masjid wajar (Subuh dini hari, Maghrib sore)', () => {
    process.env.TZ = 'America/Los_Angeles'
    const h = hitungJadwal('2026-12-19', -2.5337, 140.7181, 'Asia/Jayapura')
    expect(h.subuh >= '03:30' && h.subuh <= '05:00').toBe(true)
    expect(h.maghrib >= '17:30' && h.maghrib <= '18:30').toBe(true)
  })
})
