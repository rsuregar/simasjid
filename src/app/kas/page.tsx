import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LaporanKasPublikView } from '#/components/publik/LaporanKasPublikView'
import { db } from '#/lib/db/client'
import { ambilBerandaPublik, ambilLaporanKasPublik } from '#/lib/publik/cache'
import { sudahSetup } from '#/lib/setup/setup'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  if (!(await sudahSetup(db))) {
    return { title: 'Laporan kas · SiMasjid' }
  }
  const beranda = await ambilBerandaPublik()
  return {
    title: beranda ? `Laporan kas · ${beranda.masjid.nama}` : 'Laporan kas',
  }
}

export default async function KasPublikPage({
  searchParams,
}: {
  searchParams: Promise<{ bulan?: string }>
}) {
  if (!(await sudahSetup(db))) redirect('/setup')
  const { bulan } = await searchParams
  const [beranda, laporan] = await Promise.all([
    ambilBerandaPublik(),
    ambilLaporanKasPublik(bulan),
  ])

  return (
    <LaporanKasPublikView
      namaMasjid={beranda?.masjid.nama ?? 'SiMasjid'}
      laporan={laporan}
    />
  )
}
