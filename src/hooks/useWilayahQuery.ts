'use client'

import { useQuery } from '@tanstack/react-query'

const WILAYAH_TTL_MS = 24 * 60 * 60_000

export type HasilDaftarWilayah = { ok: boolean; daftar: string[] }

export type UseWilayahQueryParams = {
  aktif: boolean
  provinsiTerpilih: string
  ambilProvinsi: () => Promise<HasilDaftarWilayah>
  ambilKabkota: (provinsi: string) => Promise<HasilDaftarWilayah>
}

export type UseWilayahQueryResult = {
  provinsiDaftar: string[] | null
  provinsiGagal: boolean
  kabkotaDaftar: string[]
  kabkotaGagal: boolean
}

/** Mengambil dan men-cache daftar provinsi serta kabupaten/kota lewat TanStack Query. */
export function useWilayahQuery({
  aktif,
  provinsiTerpilih,
  ambilProvinsi,
  ambilKabkota,
}: UseWilayahQueryParams): UseWilayahQueryResult {
  const provinsiQuery = useQuery({
    queryKey: ['wilayah', 'provinsi'],
    queryFn: () => ambilProvinsi(),
    enabled: aktif,
    staleTime: WILAYAH_TTL_MS,
    gcTime: WILAYAH_TTL_MS,
  })

  const provinsiGagal =
    provinsiQuery.isError ||
    (provinsiQuery.data !== undefined && !provinsiQuery.data.ok)

  const kabkotaQuery = useQuery({
    queryKey: ['wilayah', 'kabkota', provinsiTerpilih],
    queryFn: () => ambilKabkota(provinsiTerpilih),
    enabled: aktif && Boolean(provinsiTerpilih) && !provinsiGagal,
    staleTime: WILAYAH_TTL_MS,
    gcTime: WILAYAH_TTL_MS,
  })

  const kabkotaGagal =
    kabkotaQuery.isError ||
    (kabkotaQuery.data !== undefined && !kabkotaQuery.data.ok)

  return {
    provinsiDaftar:
      provinsiQuery.isPending && aktif
        ? null
        : (provinsiQuery.data?.daftar ?? []),
    provinsiGagal,
    kabkotaDaftar: kabkotaQuery.data?.daftar ?? [],
    kabkotaGagal,
  }
}
