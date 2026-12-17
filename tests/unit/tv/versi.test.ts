import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET } from '#/app/api/tv/versi/route'
import { segarkanTv } from '#/lib/tv/segarkan'
import { bacaVersiTv, hintVersiTvAktif, naikkanVersiTv } from '#/lib/tv/versi'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

describe('versi TV', () => {
  it('counter naik monoton, juga dua panggilan di milidetik sama', () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-12-11T05:00:00Z'))
    const a = naikkanVersiTv()
    const b = naikkanVersiTv()
    expect(b).toBeGreaterThan(a)
    expect(bacaVersiTv()).toBe(b)
  })

  it('segarkanTv menaikkan versi walau next/cache tidak tersedia', async () => {
    const sebelum = bacaVersiTv()
    await segarkanTv()
    expect(bacaVersiTv()).toBeGreaterThan(sebelum)
  })

  it('VERCEL terset → hint nonaktif', () => {
    vi.stubEnv('VERCEL', '1')
    expect(hintVersiTvAktif()).toBe(false)
    vi.stubEnv('VERCEL', '')
    expect(hintVersiTvAktif()).toBe(true)
  })

  it('GET /api/tv/versi mengembalikan { aktif, v } tanpa cache', async () => {
    vi.stubEnv('VERCEL', '')
    const res = GET()
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect(await res.json()).toEqual({ aktif: true, v: bacaVersiTv() })
  })
})
