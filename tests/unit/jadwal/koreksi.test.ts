import { describe, expect, it } from 'vitest'
import { geserJam, terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { JadwalHari } from '#/lib/jadwal/types'

const hari: JadwalHari = {
  tanggal: '2026-12-01',
  imsak: '04:08',
  subuh: '04:18',
  terbit: '05:36',
  dhuha: '06:05',
  dzuhur: '11:55',
  ashar: '15:19',
  maghrib: '18:06',
  isya: '19:27',
  sumber: 'kemenag',
}

describe('geserJam', () => {
  it('menggeser mundur dan maju', () => {
    expect(geserJam('04:22', -10)).toBe('04:12')
    expect(geserJam('11:55', 10)).toBe('12:05')
  })
  it('tetap di hari yang sama', () => {
    expect(geserJam('00:05', -10)).toBe('00:00')
    expect(geserJam('23:55', 10)).toBe('23:59')
  })
})

describe('terapkanKoreksi', () => {
  it('mengoreksi satu waktu tanpa mengubah yang lain', () => {
    const r = terapkanKoreksi(hari, { isya: 2 })
    expect(r.isya).toBe('19:29')
    expect({ ...r, isya: hari.isya }).toEqual(hari)
  })
  it('dhuha ikut koreksi terbit', () => {
    const r = terapkanKoreksi(hari, { terbit: -3 })
    expect(r.terbit).toBe('05:33')
    expect(r.dhuha).toBe('06:02')
  })
  it('imsak ikut subuh, kecuali dikoreksi sendiri', () => {
    expect(terapkanKoreksi(hari, { subuh: 2 }).imsak).toBe('04:10')
    expect(terapkanKoreksi(hari, { subuh: 2, imsak: -1 }).imsak).toBe('04:07')
    expect(terapkanKoreksi(hari, { subuh: 2, imsak: 0 }).imsak).toBe('04:10')
  })
  it('tanpa koreksi hasilnya sama', () => {
    expect(terapkanKoreksi(hari, {})).toEqual(hari)
  })
})
