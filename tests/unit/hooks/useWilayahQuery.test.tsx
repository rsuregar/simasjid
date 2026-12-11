import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useWilayahQuery } from '#/hooks/useWilayahQuery'

function buatWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe('useWilayahQuery', () => {
  it('tidak memuat sebelum aktif, lalu mengembalikan null saat pending dan daftar saat selesai', async () => {
    const ambilProvinsi = vi.fn().mockResolvedValue({
      ok: true,
      daftar: ['Jawa Barat', 'Sulawesi Selatan'],
    })
    const ambilKabkota = vi.fn().mockResolvedValue({
      ok: true,
      daftar: ['Kota Bandung'],
    })

    const { result, rerender } = renderHook(
      ({ aktif, provinsiTerpilih }) =>
        useWilayahQuery({
          aktif,
          provinsiTerpilih,
          ambilProvinsi,
          ambilKabkota,
        }),
      {
        wrapper: buatWrapper(),
        initialProps: { aktif: false, provinsiTerpilih: '' },
      },
    )

    expect(ambilProvinsi).not.toHaveBeenCalled()
    expect(result.current.provinsiGagal).toBe(false)

    rerender({ aktif: true, provinsiTerpilih: '' })
    expect(result.current.provinsiDaftar).toBeNull()

    await waitFor(() => {
      expect(result.current.provinsiDaftar).toEqual([
        'Jawa Barat',
        'Sulawesi Selatan',
      ])
    })
    expect(ambilKabkota).not.toHaveBeenCalled()

    rerender({ aktif: true, provinsiTerpilih: 'Jawa Barat' })
    await waitFor(() => {
      expect(result.current.kabkotaDaftar).toEqual(['Kota Bandung'])
    })
    expect(ambilKabkota).toHaveBeenCalledWith('Jawa Barat')
  })

  it('menandai provinsiGagal saat respons ok=false dan tidak memanggil kabkota saat provinsi berubah', async () => {
    const ambilProvinsi = vi.fn().mockResolvedValue({ ok: false, daftar: [] })
    const ambilKabkota = vi.fn().mockResolvedValue({ ok: true, daftar: [] })

    const { result, rerender } = renderHook(
      ({ provinsiTerpilih }) =>
        useWilayahQuery({
          aktif: true,
          provinsiTerpilih,
          ambilProvinsi,
          ambilKabkota,
        }),
      {
        wrapper: buatWrapper(),
        initialProps: { provinsiTerpilih: '' },
      },
    )

    await waitFor(() => {
      expect(result.current.provinsiGagal).toBe(true)
    })
    expect(result.current.provinsiDaftar).toEqual([])

    rerender({ provinsiTerpilih: 'Jawa Barat' })
    expect(ambilKabkota).not.toHaveBeenCalled()
  })

  it('menandai kabkotaGagal saat query kabkota melempar error', async () => {
    const ambilProvinsi = vi
      .fn()
      .mockResolvedValue({ ok: true, daftar: ['Jawa Barat'] })
    const ambilKabkota = vi.fn().mockRejectedValue(new Error('jaringan putus'))

    const { result } = renderHook(
      () =>
        useWilayahQuery({
          aktif: true,
          provinsiTerpilih: 'Jawa Barat',
          ambilProvinsi,
          ambilKabkota,
        }),
      { wrapper: buatWrapper() },
    )

    await waitFor(() => {
      expect(result.current.kabkotaGagal).toBe(true)
    })
    expect(result.current.kabkotaDaftar).toEqual([])
  })
})
