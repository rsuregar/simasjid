import { unstable_cache } from 'next/cache'
import { db } from '#/lib/db/client'
import { muatLaporanKasPublik } from '#/lib/kas/publik'
import { muatBerandaPublik } from './beranda'

const ambilBerandaTersimpan = unstable_cache(
  async (masjidId: number) => muatBerandaPublik(db, Date.now(), masjidId),
  ['publik-beranda'],
  { tags: ['tv'], revalidate: 300 },
)

/**
 * Cache server 5 menit per masjid untuk beranda publik; dibersihkan oleh `segarkanTv()`.
 */
export async function ambilBerandaPublik(masjidId: number = 1) {
  return ambilBerandaTersimpan(masjidId)
}

const ambilLaporanKasTersimpan = unstable_cache(
  async (bulanKunci: string, masjidId: number) =>
    muatLaporanKasPublik(db, bulanKunci || undefined, Date.now(), masjidId),
  ['publik-kas'],
  { tags: ['tv'], revalidate: 300 },
)

/**
 * Cache server 5 menit per bulan dan masjid untuk laporan kas publik.
 */
export async function ambilLaporanKasPublik(
  bulan: string | undefined,
  masjidId: number = 1,
) {
  return ambilLaporanKasTersimpan(bulan ?? '', masjidId)
}
