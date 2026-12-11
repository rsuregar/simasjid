// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { KUNCI_SNAPSHOT, useSnapshot } from '#/hooks/tv/useSnapshot'

function buatSnapshot(nama = 'Masjid Al Akhyar'): TvSnapshot {
  return {
    versi: 1,
    generatedAt: '2026-12-11T00:00:00.000Z',
    masjid: {
      nama,
      alamat: 'Jl. Perintis Kemerdekaan, Makassar',
      lat: -5.147665,
      lng: 119.432732,
      zonaWaktu: 'Asia/Makassar',
      koreksiHijriah: 0,
      tema: 'zaitun',
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: 'Kajian Subuh',
    },
    jadwal: [
      {
        tanggal: '2026-12-11',
        imsak: '04:12',
        subuh: '04:22',
        terbit: '05:40',
        dhuha: '06:05',
        dzuhur: '11:58',
        ashar: '15:22',
        maghrib: '18:12',
        isya: '19:27',
        sumber: 'kemenag',
      },
    ],
    ramadan: null,
  }
}

describe('useSnapshot', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-12-11T05:00:00Z'))
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('localStorage rusak → null tanpa throw', async () => {
    localStorage.setItem(KUNCI_SNAPSHOT, '{rusak-sekali')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('jaringan putus')),
    )

    const { result } = renderHook(() => useSnapshot())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.snapshot).toBeNull()
    expect(result.current.suksesTerakhir).toBeNull()
  })

  it('versi 2 → null', async () => {
    const v2 = { ...buatSnapshot(), versi: 2 }
    localStorage.setItem(KUNCI_SNAPSHOT, JSON.stringify(v2))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
    )

    const { result } = renderHook(() => useSnapshot())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.snapshot).toBeNull()
    expect(result.current.suksesTerakhir).toBeNull()
  })

  it('304 mempertahankan snapshot dan memperbarui suksesTerakhir', async () => {
    const snap = buatSnapshot()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(snap), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ETag: '"etag-1"',
          },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 304 }))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useSnapshot())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.snapshot).toEqual(snap)
    const suksesAwal = result.current.suksesTerakhir
    expect(suksesAwal).toBe(Date.parse('2026-12-11T05:00:00Z'))
    expect(localStorage.getItem(KUNCI_SNAPSHOT)).toBe(JSON.stringify(snap))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    const [, init] = fetchMock.mock.calls[1] as [string, RequestInit]
    const ifNoneMatch = new Headers(init.headers).get('If-None-Match')
    expect(ifNoneMatch).toBe('"etag-1"')
    expect(result.current.snapshot).toEqual(snap)
    expect(result.current.suksesTerakhir).toBe(
      Date.parse('2026-12-11T05:01:00Z'),
    )
  })

  it('fetch gagal mempertahankan snapshot dan suksesTerakhir', async () => {
    const snap = buatSnapshot()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(snap), {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ETag: '"etag-1"',
          },
        }),
      )
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(new Response('error', { status: 500 }))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useSnapshot())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    const suksesAwal = result.current.suksesTerakhir
    expect(result.current.snapshot).toEqual(snap)
    expect(suksesAwal).not.toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    expect(result.current.snapshot).toEqual(snap)
    expect(result.current.suksesTerakhir).toBe(suksesAwal)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000)
    })
    expect(result.current.snapshot).toEqual(snap)
    expect(result.current.suksesTerakhir).toBe(suksesAwal)
  })
})
