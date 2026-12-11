import { describe, expect, it } from 'vitest'

import { JUMLAH_AYAT_SURAT, jumlahAyatSurat } from '#/lib/tv/jumlah-ayat'

describe('JUMLAH_AYAT_SURAT', () => {
  it('memuat 114 surat dengan total 6.236 ayat', () => {
    expect(JUMLAH_AYAT_SURAT).toHaveLength(114)
    expect(JUMLAH_AYAT_SURAT.reduce((a, b) => a + b, 0)).toBe(6236)
  })

  it('cocok dengan surat yang dikenal', () => {
    expect(jumlahAyatSurat(1)).toBe(7)
    expect(jumlahAyatSurat(2)).toBe(286)
    expect(jumlahAyatSurat(18)).toBe(110)
    expect(jumlahAyatSurat(36)).toBe(83)
    expect(jumlahAyatSurat(67)).toBe(30)
    expect(jumlahAyatSurat(112)).toBe(4)
    expect(jumlahAyatSurat(114)).toBe(6)
  })

  it('mengembalikan null untuk nomor di luar 1–114 atau bukan bilangan bulat', () => {
    expect(jumlahAyatSurat(null)).toBeNull()
    expect(jumlahAyatSurat(0)).toBeNull()
    expect(jumlahAyatSurat(115)).toBeNull()
    expect(jumlahAyatSurat(1.5)).toBeNull()
  })
})
