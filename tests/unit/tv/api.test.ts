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
  const vercelAsli = process.env.VERCEL

  beforeEach(() => {
    delete process.env.VERCEL
  })

  afterEach(() => {
    if (vercelAsli === undefined) {
      delete process.env.VERCEL
    } else {
      process.env.VERCEL = vercelAsli
    }
    vi.doUnmock('next/cache')
    vi.doUnmock('@vercel/functions')
    vi.resetModules()
  })

  it('tidak melempar dan tidak berisik di luar runtime Next.js', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(segarkanTv()).resolves.toBeUndefined()
    expect(log).not.toHaveBeenCalled()
    log.mockRestore()
  })

  it('memanggil revalidateTag("tv", { expire: 0 }) tanpa invalidateByTag saat bukan di Vercel', async () => {
    const revalidateTag = vi.fn()
    const invalidateByTag = vi.fn()
    vi.doMock('next/cache', () => ({ revalidateTag }))
    vi.doMock('@vercel/functions', () => ({ invalidateByTag }))
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await s()
    expect(revalidateTag).toHaveBeenCalledWith('tv', { expire: 0 })
    expect(invalidateByTag).not.toHaveBeenCalled()
  })

  it('memanggil revalidateTag dan invalidateByTag("tv") saat VERCEL aktif', async () => {
    process.env.VERCEL = '1'
    const revalidateTag = vi.fn()
    const invalidateByTag = vi.fn().mockResolvedValue(undefined)
    vi.doMock('next/cache', () => ({ revalidateTag }))
    vi.doMock('@vercel/functions', () => ({ invalidateByTag }))
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await s()
    expect(revalidateTag).toHaveBeenCalledWith('tv', { expire: 0 })
    expect(invalidateByTag).toHaveBeenCalledWith('tv')
  })

  it('error tak terduga ditelan dan di-log', async () => {
    vi.doMock('next/cache', () => ({
      revalidateTag: () => {
        throw new Error('gagal')
      },
    }))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await expect(s()).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledWith('[segarkanTv]', expect.any(Error))
    log.mockRestore()
  })

  it('error invalidateByTag di Vercel ditelan dan di-log', async () => {
    process.env.VERCEL = '1'
    vi.doMock('next/cache', () => ({ revalidateTag: vi.fn() }))
    vi.doMock('@vercel/functions', () => ({
      invalidateByTag: () => Promise.reject(new Error('purge gagal')),
    }))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { segarkanTv: s } = await import('#/lib/tv/segarkan')
    await expect(s()).resolves.toBeUndefined()
    expect(log).toHaveBeenCalledWith('[segarkanTv:vercel]', expect.any(Error))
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
