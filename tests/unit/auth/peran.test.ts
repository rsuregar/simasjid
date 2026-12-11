import { describe, expect, it } from 'vitest'
import { punyaPeran } from '#/lib/auth/peran'

describe('punyaPeran', () => {
  it('meloloskan pengguna yang memegang salah satu peran yang diizinkan', () => {
    const user = { peran: ['bendahara', 'editor'], nonaktifPada: null }
    expect(punyaPeran(user, 'editor')).toBe(true)
    expect(punyaPeran(user, 'admin', 'bendahara')).toBe(true)
  })

  it('menolak peran yang tidak dimiliki', () => {
    const user = { peran: ['bendahara'], nonaktifPada: null }
    expect(punyaPeran(user, 'admin', 'editor')).toBe(false)
  })

  it('menolak pengguna nonaktif walau berperan admin', () => {
    const user = { peran: ['admin'], nonaktifPada: new Date() }
    expect(punyaPeran(user, 'admin')).toBe(false)
  })

  it('menolak pengguna tanpa peran', () => {
    expect(punyaPeran({ peran: [], nonaktifPada: null }, 'admin')).toBe(false)
  })
})
