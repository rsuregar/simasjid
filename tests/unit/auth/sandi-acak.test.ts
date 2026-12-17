import { describe, expect, it } from 'vitest'
import {
  buatSandiAcak,
  galatKonfirmasiSandi,
  PANJANG_SANDI_ACAK,
} from '#/lib/auth/sandi-acak'

describe('buatSandiAcak', () => {
  it('menghasilkan 14 karakter alfanumerik tanpa karakter ambigu', () => {
    for (let i = 0; i < 200; i++) {
      const s = buatSandiAcak()
      expect(s).toHaveLength(PANJANG_SANDI_ACAK)
      expect(PANJANG_SANDI_ACAK).toBe(14)
      expect(s).toMatch(/^[A-Za-z2-9]+$/)
      expect(s).not.toMatch(/[0OlI1]/)
    }
  })

  it('tidak selalu sama', () => {
    expect(new Set(Array.from({ length: 20 }, () => buatSandiAcak())).size).toBe(
      20,
    )
  })
})

describe('galatKonfirmasiSandi', () => {
  it('menolak pendek, tidak sama; menerima valid', () => {
    expect(galatKonfirmasiSandi('pendek', 'pendek')).toBe(
      'Kata sandi minimal 10 karakter',
    )
    expect(galatKonfirmasiSandi('sandi-panjang-1', 'sandi-panjang-2')).toBe(
      'Kata sandi dan ulangannya tidak sama',
    )
    expect(galatKonfirmasiSandi('sandi-panjang-1', 'sandi-panjang-1')).toBeNull()
  })
})
