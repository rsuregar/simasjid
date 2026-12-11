// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KUNCI_OFFSET, useJamServer } from '#/hooks/tv/useJamServer'

describe('useJamServer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-12-11T05:00:00Z'))
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('server 7 menit lebih maju → offset ≈ 420000 ± 2000 dan tersimpan di localStorage', async () => {
    const selisih = 7 * 60_000
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => {
        const nowServer = Date.now() + selisih
        return new Response(JSON.stringify({ now: nowServer }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }),
    )

    const { result } = renderHook(() => useJamServer())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.offsetMs).toBeGreaterThanOrEqual(420_000 - 2_000)
    expect(result.current.offsetMs).toBeLessThanOrEqual(420_000 + 2_000)
    expect(localStorage.getItem(KUNCI_OFFSET)).toBe(
      String(result.current.offsetMs),
    )
  })

  it('gagal fetch mempertahankan offset lama dari localStorage dan sinkron ulang tiap 30 menit', async () => {
    localStorage.setItem(KUNCI_OFFSET, '15000')
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ now: Date.now() + 30 * 60_000 + 5_000 }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useJamServer())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(result.current.offsetMs).toBe(15_000)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30 * 60_000)
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(result.current.offsetMs).toBe(5_000)
  })
})
