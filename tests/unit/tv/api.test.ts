import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatDbUji } from '../db/helper'
import { simpanMasjid } from '#/lib/masjid/repo'
import { tanganiTv } from '#/lib/tv/api'
import { segarkanTv } from '#/lib/tv/segarkan'

const NOW = Date.parse('2026-12-11T05:00:00Z')
const req = (h: Record<string, string> = {}) =>
  new Request('http://x/api/tv', { headers: h })

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
})
afterEach(() => uji.tutup())

describe('tanganiTv', () => {
  beforeEach(() =>
    simpanMasjid(uji.db, {
      nama: 'A',
      alamat: 'B',
      lat: -5,
      lng: 119,
      zonaWaktu: 'Asia/Makassar',
    }),
  )

  it('200 dengan header cache persis dan ETag; 304 bila cocok', async () => {
    const r = await tanganiTv(uji.db, req(), NOW)
    expect(r.status).toBe(200)
    expect(r.headers.get('Cache-Control')).toBe(
      'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    )
    expect(r.headers.get('Vercel-Cache-Tag')).toBe('tv')
    const etag = r.headers.get('ETag')!
    expect(etag).toMatch(/^"[0-9a-f]{40}"$/)
    expect((await r.json()).jadwal).toHaveLength(36)

    // tanpa perubahan data (waktu berbeda, hari sama) → ETag sama
    const r2 = await tanganiTv(
      uji.db,
      req({ 'If-None-Match': etag }),
      NOW + 60_000,
    )
    expect(r2.status).toBe(304)
    expect(r2.headers.get('ETag')).toBe(etag)
    expect(r2.headers.get('Vercel-Cache-Tag')).toBe('tv')
    expect(r2.headers.get('Cache-Control')).toContain('s-maxage=3600')
    expect(await r2.text()).toBe('')
  })

  it('304 juga untuk validator lemah dan daftar ETag', async () => {
    const etag = (await tanganiTv(uji.db, req(), NOW)).headers.get('ETag')!
    const lemah = await tanganiTv(
      uji.db,
      req({ 'If-None-Match': `W/${etag}` }),
      NOW,
    )
    expect(lemah.status).toBe(304)
    const daftar = await tanganiTv(
      uji.db,
      req({ 'If-None-Match': `"lain", ${etag}` }),
      NOW,
    )
    expect(daftar.status).toBe(304)
    const beda = await tanganiTv(
      uji.db,
      req({ 'If-None-Match': '"lain"' }),
      NOW,
    )
    expect(beda.status).toBe(200)
  })

  it('ETag berubah bila data berubah', async () => {
    const a = (await tanganiTv(uji.db, req(), NOW)).headers.get('ETag')
    await simpanMasjid(uji.db, { runningText: 'baru' })
    const b = (await tanganiTv(uji.db, req(), NOW)).headers.get('ETag')
    expect(b).not.toBe(a)
  })
})

it('503 no-store saat belum setup', async () => {
  const { db, tutup } = await buatDbUji()
  const r = await tanganiTv(db, req(), NOW)
  expect(r.status).toBe(503)
  expect(r.headers.get('Cache-Control')).toBe('no-store')
  expect(await r.json()).toEqual({ error: 'belum-setup' })
  await tutup()
})

describe('segarkanTv', () => {
  it('tidak melempar dan tidak berbuat apa-apa di luar Vercel', async () => {
    vi.stubEnv('VERCEL', '')
    await expect(segarkanTv()).resolves.toBeUndefined()
    vi.unstubAllEnvs()
  })
})

describe('segarkanTv di Vercel', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.doUnmock('@vercel/functions')
    vi.resetModules()
  })

  it('memanggil invalidateByTag("tv")', async () => {
    const invalidateByTag = vi.fn(async () => {})
    vi.doMock('@vercel/functions', () => ({ invalidateByTag }))
    vi.stubEnv('VERCEL', '1')
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await s()
    expect(invalidateByTag).toHaveBeenCalledWith('tv')
  })

  it('error ditelan dan di-log', async () => {
    vi.doMock('@vercel/functions', () => ({
      invalidateByTag: async () => {
        throw new Error('gagal')
      },
    }))
    vi.stubEnv('VERCEL', '1')
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await expect(s()).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledWith('[segarkanTv]', expect.any(Error))
    log.mockRestore()
  })
})

it('galat DB → 500 no-store, tanpa tag cache', async () => {
  const galat = vi.spyOn(console, 'error').mockImplementation(() => {})
  const dbRusak = {
    select: () => {
      throw new Error('db mati')
    },
  } as unknown as Parameters<typeof tanganiTv>[0]
  const r = await tanganiTv(dbRusak, req(), NOW)
  expect(r.status).toBe(500)
  expect(r.headers.get('Cache-Control')).toBe('no-store')
  expect(r.headers.get('Vercel-Cache-Tag')).toBeNull()
  galat.mockRestore()
})
