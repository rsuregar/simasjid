// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import {
  INTERVAL_VERSI_MS,
  KUNCI_SNAPSHOT,
  useSnapshot,
} from '#/hooks/tv/useSnapshot'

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

describe('useSnapshot — sinyal versi (hint)', () => {
  const json = (b: unknown, headers: Record<string, string> = {}) =>
    new Response(JSON.stringify(b), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...headers },
    })

  // fetch pintar: /api/tv/versi memakai `versi()`, /api/tv memakai `snap()`.
  function pasangFetch(opts: {
    versi: () => Response | Promise<Response>
    snap?: () => Response | Promise<Response>
  }) {
    const fn = vi.fn((url: string) =>
      Promise.resolve(
        url.startsWith('/api/tv/versi')
          ? opts.versi()
          : (opts.snap?.() ?? json(buatSnapshot())),
      ),
    )
    vi.stubGlobal('fetch', fn)
    return fn
  }
  const hitSnap = (f: ReturnType<typeof pasangFetch>) =>
    f.mock.calls.filter((c) => !String(c[0]).startsWith('/api/tv/versi')).length
  const hitVersi = (f: ReturnType<typeof pasangFetch>) =>
    f.mock.calls.filter((c) => String(c[0]).startsWith('/api/tv/versi')).length

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-12-11T05:00:00Z'))
    localStorage.clear()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('baseline pertama tidak memicu refetch; v tetap → tidak refetch', async () => {
    const f = pasangFetch({ versi: () => json({ aktif: true, v: 100 }) })
    renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(hitSnap(f)).toBe(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS * 3)
    })
    expect(hitVersi(f)).toBeGreaterThanOrEqual(3)
    expect(hitSnap(f)).toBe(1)
  })

  it('perubahan v memicu muat() dalam satu interval', async () => {
    let v = 100
    const f = pasangFetch({ versi: () => json({ aktif: true, v }) })
    renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    v = 200
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS)
    })
    expect(hitSnap(f)).toBe(2)
  })

  it('aktif:false menghentikan polling hint', async () => {
    const f = pasangFetch({ versi: () => json({ aktif: false, v: 1 }) })
    renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS * 4)
    })
    expect(hitVersi(f)).toBe(1)
  })

  it('status 404 menghentikan polling hint', async () => {
    const f = pasangFetch({
      versi: () => new Response(null, { status: 404 }),
    })
    renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS * 4)
    })
    expect(hitVersi(f)).toBe(1)
  })

  it('v non-angka dan error jaringan diabaikan', async () => {
    const f = pasangFetch({ versi: () => json({ aktif: true, v: 'x' }) })
    renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS * 2)
    })
    expect(hitSnap(f)).toBe(1)
    expect(hitVersi(f)).toBeGreaterThanOrEqual(2)
  })

  it('tanpa opsi.hint tidak ada request ke /api/tv/versi', async () => {
    const f = pasangFetch({ versi: () => json({ aktif: true, v: 1 }) })
    renderHook(() => useSnapshot())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS * 3)
    })
    expect(hitVersi(f)).toBe(0)
  })

  it('respons lama yang terlambat tidak menimpa yang baru', async () => {
    let v = 1
    let selesaikanLama: (r: Response) => void = () => {}
    let panggilan = 0
    pasangFetch({
      versi: () => json({ aktif: true, v }),
      snap: () => {
        panggilan++
        if (panggilan === 1) {
          return new Promise<Response>((r) => {
            selesaikanLama = r
          })
        }
        return json(buatSnapshot('Baru'))
      },
    })
    const { result } = renderHook(() => useSnapshot(undefined, { hint: true }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    v = 2
    await act(async () => {
      await vi.advanceTimersByTimeAsync(INTERVAL_VERSI_MS)
    })
    expect(result.current.snapshot?.masjid.nama).toBe('Baru')
    await act(async () => {
      selesaikanLama(json(buatSnapshot('Lama')))
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current.snapshot?.masjid.nama).toBe('Baru')
  })
})
