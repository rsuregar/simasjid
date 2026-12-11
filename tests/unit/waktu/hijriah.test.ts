import { describe, expect, it } from 'vitest'
import {
  bulanHijriah,
  formatHijriah,
  formatTanggalPanjang,
} from '#/lib/waktu/hijriah'

describe('hijriah', () => {
  it('format tanggal Hijriah', () => {
    expect(formatHijriah('2025-03-01', 0)).toBe('1 Ramadan 1446 H')
  })

  it('koreksi menggeser tanggal Masehi yang dikonversi', () => {
    expect(formatHijriah('2025-03-01', -1)).toBe('29 Syaban 1446 H')
  })

  it('bulanHijriah 1–12', () => {
    expect(bulanHijriah('2025-03-01', 0)).toBe(9)
    expect(bulanHijriah('2025-03-01', -1)).toBe(8)
  })

  it('formatTanggalPanjang', () => {
    expect(formatTanggalPanjang('2026-12-10')).toBe('Kamis, 10 Desember 2026')
  })
})
