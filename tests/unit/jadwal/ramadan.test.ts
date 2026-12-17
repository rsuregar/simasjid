import { describe, expect, it } from 'vitest'
import {
  apakahRamadan,
  geserPeriodeRamadan,
  hariAntara,
} from '#/lib/jadwal/ramadan'

const P = { mulai: '2027-02-08', selesai: '2027-03-09' }

describe('geserPeriodeRamadan', () => {
  it('selisih 0 tidak mengubah periode', () => {
    expect(geserPeriodeRamadan(P, 0)).toEqual(P)
  })

  it('menggeser mulai dan selesai sama banyak (+3 / -3)', () => {
    expect(geserPeriodeRamadan(P, 3)).toEqual({
      mulai: '2027-02-11',
      selesai: '2027-03-12',
    })
    expect(geserPeriodeRamadan(P, -3)).toEqual({
      mulai: '2027-02-05',
      selesai: '2027-03-06',
    })
  })

  it('melintasi batas bulan dan tahun', () => {
    expect(
      geserPeriodeRamadan({ mulai: '2026-12-30', selesai: '2027-01-28' }, 3),
    ).toEqual({ mulai: '2027-01-02', selesai: '2027-01-31' })
    expect(
      geserPeriodeRamadan({ mulai: '2027-01-02', selesai: '2027-02-28' }, -3),
    ).toEqual({ mulai: '2026-12-30', selesai: '2027-02-25' })
  })

  it('mempertahankan field lain pada baris', () => {
    const hasil = geserPeriodeRamadan({ ...P, perkiraan: true }, 1)
    expect(hasil.perkiraan).toBe(true)
  })
})

describe('apakahRamadan', () => {
  it('batas awal dan akhir termasuk', () => {
    expect(apakahRamadan('2027-02-08', P)).toBe(true)
    expect(apakahRamadan('2027-03-09', P)).toBe(true)
    expect(apakahRamadan('2027-02-07', P)).toBe(false)
    expect(apakahRamadan('2027-03-10', P)).toBe(false)
  })

  it('periode null/undefined → false', () => {
    expect(apakahRamadan('2027-02-10', null)).toBe(false)
    expect(apakahRamadan('2027-02-10', undefined)).toBe(false)
  })
})

describe('hariAntara', () => {
  it('menghitung selisih hari lintas bulan, negatif bila mundur', () => {
    expect(hariAntara('2026-12-11', '2027-02-08')).toBe(59)
    expect(hariAntara('2027-02-08', '2027-02-08')).toBe(0)
    expect(hariAntara('2027-02-08', '2027-02-05')).toBe(-3)
  })
})
