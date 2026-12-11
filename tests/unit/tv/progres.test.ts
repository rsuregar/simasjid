import { describe, expect, it } from 'vitest'
import { hitungProgres } from '#/lib/tv/progres'
import { keEpoch } from '#/lib/waktu/zona'

const ZONA = 'Asia/Makassar' as const

describe('hitungProgres', () => {
  it('menghitung pecahan progres di tengah rentang', () => {
    const dari = keEpoch('2026-12-10', '11:58:00', ZONA)
    const ke = keEpoch('2026-12-10', '15:22:00', ZONA)
    const now = keEpoch('2026-12-10', '14:36:12', ZONA)

    expect(hitungProgres(dari, ke, now)).toBeCloseTo(0.775, 3)
  })

  it('menjepit ke 0 saat now sebelum dari', () => {
    const dari = keEpoch('2026-12-10', '11:58:00', ZONA)
    const ke = keEpoch('2026-12-10', '15:22:00', ZONA)
    const now = keEpoch('2026-12-10', '11:00:00', ZONA)

    expect(hitungProgres(dari, ke, now)).toBe(0)
  })

  it('menjepit ke 1 saat now sesudah ke', () => {
    const dari = keEpoch('2026-12-10', '11:58:00', ZONA)
    const ke = keEpoch('2026-12-10', '15:22:00', ZONA)
    const now = keEpoch('2026-12-10', '16:00:00', ZONA)

    expect(hitungProgres(dari, ke, now)).toBe(1)
  })

  it('menangani rentang kosong atau terbalik (ke <= dari)', () => {
    expect(hitungProgres(1000, 1000, 999)).toBe(0)
    expect(hitungProgres(1000, 1000, 1000)).toBe(1)
    expect(hitungProgres(2000, 1000, 1500)).toBe(1)
    expect(hitungProgres(2000, 1000, 500)).toBe(0)
  })
})
