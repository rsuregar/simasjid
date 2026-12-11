import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { jadwalSalat } from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'

const MASJID = {
  nama: 'Al Akhyar',
  alamat: 'Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
})
afterEach(() => uji.tutup())

describe('buatSnapshot', () => {
  it('36 hari mulai tanggal di zona masjid', async () => {
    await simpanMasjid(uji.db, MASJID)
    const s = await buatSnapshot(uji.db, Date.parse('2026-12-10T16:30:00Z'))
    expect(s?.jadwal[0].tanggal).toBe('2026-12-11')
    expect(s?.jadwal).toHaveLength(36)
    expect(s?.jadwal[35].tanggal).toBe('2027-01-15')
  })

  it('koreksi diterapkan', async () => {
    await simpanMasjid(uji.db, { ...MASJID, koreksiMenit: { isya: 2 } })
    const s = await buatSnapshot(uji.db, Date.parse('2026-12-11T00:00:00Z'))
    const mentah = hitungJadwal('2026-12-11', -5.14, 119.41, 'Asia/Makassar')
    const [h, m] = mentah.isya.split(':').map(Number)
    const total = h * 60 + m + 2
    const harap = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
    expect(s?.jadwal[0].isya).toBe(harap)
  })

  it('bulan depan hilang → diisi hitung', async () => {
    await simpanMasjid(uji.db, MASJID)
    const baris = Array.from({ length: 31 }, (_, i) => ({
      ...hitungJadwal(
        `2026-12-${String(i + 1).padStart(2, '0')}`,
        -5.14,
        119.41,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)
    const s = await buatSnapshot(uji.db, Date.parse('2026-12-31T04:00:00Z'))
    expect(s?.jadwal[0].sumber).toBe('kemenag')
    expect(s?.jadwal[1].tanggal).toBe('2027-01-01')
    expect(s?.jadwal[1].sumber).toBe('hitung')
    expect(await uji.db.select().from(jadwalSalat)).toHaveLength(31)
  })

  it('belum setup → null', async () => {
    expect(await buatSnapshot(uji.db, Date.now())).toBeNull()
  })
})
