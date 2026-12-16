import { unstable_cache } from 'next/cache'
import { db } from '#/lib/db/client'
import { muatLaporanKasPublik } from '#/lib/kas/publik'
import { muatBerandaPublik } from './beranda'

/**
 * Cache server 5 menit untuk beranda publik; dibersihkan oleh `segarkanTv()`
 * karena sama-sama memakai tag `tv`.
 */
export const ambilBerandaPublik = unstable_cache(
  async () => muatBerandaPublik(db, Date.now()),
  ['publik-beranda'],
  { tags: ['tv'], revalidate: 300 },
)

const ambilLaporanKasTersimpan = unstable_cache(
  async (bulanKunci: string) =>
    muatLaporanKasPublik(db, bulanKunci || undefined, Date.now()),
  ['publik-kas'],
  { tags: ['tv'], revalidate: 300 },
)

/**
 * Cache server 5 menit per bulan untuk laporan kas publik.
 */
export async function ambilLaporanKasPublik(bulan: string | undefined) {
  return ambilLaporanKasTersimpan(bulan ?? '')
}
