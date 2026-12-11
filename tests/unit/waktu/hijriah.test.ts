import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('hijriah tanpa kalender umalqura', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('peramban tanpa umalqura → string kosong dan bulan 0, bukan tanggal Gregorian', async () => {
    const Asli = Intl.DateTimeFormat
    // Meniru Intl yang jatuh ke Gregorian untuk kalender yang tidak dikenal.
    vi.stubGlobal('Intl', {
      ...Intl,
      DateTimeFormat: function (_l: string, o: Intl.DateTimeFormatOptions) {
        return new Asli('en-u-ca-gregory', o)
      },
    })
    vi.resetModules()
    const m = await import('#/lib/waktu/hijriah')
    expect(m.formatHijriah('2025-03-01', 0)).toBe('')
    expect(m.bulanHijriah('2025-03-01', 0)).toBe(0)
  })

  it('pergantian tahun Hijriah dan koreksi +2', () => {
    // 1 Muharram 1448 H = 16 Juni 2026 (Umm al-Qura)
    expect(formatHijriah('2026-06-16', 0)).toBe('1 Muharram 1448 H')
    expect(formatHijriah('2026-06-14', 2)).toBe('1 Muharram 1448 H')
    expect(bulanHijriah('2026-06-15', 0)).toBe(12)
  })
})
