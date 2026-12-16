import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BerandaPublikView } from '#/components/publik/BerandaPublikView'
import { db } from '#/lib/db/client'
import { bacaMasjidBySlug } from '#/lib/masjid/repo'
import { ambilBerandaPublik } from '#/lib/publik/cache'
import { cariWaktuBerikutnya } from '#/lib/publik/waktu-berikutnya'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const m = await bacaMasjidBySlug(db, slug)
  return {
    title: m ? `${m.nama} · Jadwal salat` : 'SiMasjid',
  }
}

async function muatUntukSlug(slug: string) {
  const m = await bacaMasjidBySlug(db, slug)
  if (!m) return null
  const data = await ambilBerandaPublik(m.id)
  if (!data) return null
  const berikut = cariWaktuBerikutnya(
    data.jadwal,
    Date.now(),
    data.masjid.zonaWaktu,
  )
  return { slug: m.slug, data, berikut }
}

export default async function MasjidSlugHomePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const hasil = await muatUntukSlug(slug)
  if (!hasil) notFound()
  return (
    <BerandaPublikView
      data={hasil.data}
      berikut={hasil.berikut}
      slugMasjid={hasil.slug}
    />
  )
}
