import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LaporanKasPublikView } from '#/components/publik/LaporanKasPublikView'
import { db } from '#/lib/db/client'
import { bacaMasjidBySlug } from '#/lib/masjid/repo'
import { ambilLaporanKasPublik } from '#/lib/publik/cache'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const m = await bacaMasjidBySlug(db, slug)
  return {
    title: m ? `Laporan kas · ${m.nama}` : 'Laporan kas',
  }
}

export default async function MasjidSlugKasPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ bulan?: string }>
}) {
  const [{ slug }, { bulan }] = await Promise.all([params, searchParams])
  const m = await bacaMasjidBySlug(db, slug)
  if (!m) notFound()
  const laporan = await ambilLaporanKasPublik(bulan, m.id)

  return (
    <LaporanKasPublikView
      namaMasjid={m.nama}
      laporan={laporan}
      berandaHref={`/m/${m.slug}`}
      kasHref={`/m/${m.slug}/kas`}
    />
  )
}
