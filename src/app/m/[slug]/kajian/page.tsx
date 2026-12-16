import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { KajianAcaraPublikView } from '#/components/publik/KajianAcaraPublikView'
import { db } from '#/lib/db/client'
import { daftarAcaraPublik, daftarKajianPublik } from '#/lib/kajian/publik'
import { bacaMasjidBySlug } from '#/lib/masjid/repo'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const m = await bacaMasjidBySlug(db, slug)
  return {
    title: m ? `Kajian & Kegiatan · ${m.nama}` : 'Kajian · SiMasjid',
  }
}

async function muatSlug(slug: string) {
  const m = await bacaMasjidBySlug(db, slug)
  if (!m) return null
  const hariIni = tanggalDiZona(Date.now(), m.zonaWaktu as ZonaWaktu)
  const [kajian, acara] = await Promise.all([
    daftarKajianPublik(db, m.id),
    daftarAcaraPublik(db, m.id, hariIni),
  ])
  return { masjid: m, kajian, acara }
}

export default async function MasjidSlugKajianPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const data = await muatSlug(slug)
  if (!data) notFound()
  return (
    <KajianAcaraPublikView
      namaMasjid={data.masjid.nama}
      masjidSlug={data.masjid.slug}
      berandaHref={`/m/${data.masjid.slug}`}
      kajian={data.kajian}
      acara={data.acara}
    />
  )
}
