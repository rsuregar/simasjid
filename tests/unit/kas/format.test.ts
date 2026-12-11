import { describe, expect, it } from 'vitest'
import { formatRibuan, formatRupiah, parseJumlah } from '#/lib/kas/format'

describe('format kas', () => {
  it('formatRupiah', () => {
    expect(formatRupiah(1500000)).toBe('Rp 1.500.000')
    expect(formatRupiah(0)).toBe('Rp 0')
    expect(formatRupiah(-500)).toBe('-Rp 500')
  })
  it('formatRibuan', () => {
    expect(formatRibuan('')).toBe('')
    expect(formatRibuan('0012')).toBe('12')
    expect(formatRibuan('1500000')).toBe('1.500.000')
    expect(formatRibuan('Rp 2a5')).toBe('25')
  })
  it('parseJumlah', () => {
    expect(parseJumlah('1.500.000')).toBe(1500000)
    expect(parseJumlah('')).toBeNull()
    expect(parseJumlah('abc')).toBeNull()
    expect(parseJumlah('9.999.999.999.999')).toBe(9_999_999_999_999)
    expect(parseJumlah('10.000.000.000.000')).toBeNull()
  })
  it('bagian desimal setelah koma diabaikan (tempelan mutasi bank)', () => {
    expect(formatRibuan('1.500.000,00')).toBe('1.500.000')
    expect(parseJumlah('1.500.000,00')).toBe(1500000)
    expect(parseJumlah('Rp 2.500,75')).toBe(2500)
    expect(parseJumlah(',50')).toBeNull()
  })
})
