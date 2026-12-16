import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { KajianAcaraPublikView } from '#/components/publik/KajianAcaraPublikView'
import { db } from '#/lib/db/client'
import { daftarAcaraPublik, daftarKajianPublik } from '#/lib/kajian/publik'
import { bacaMasjid } from '#/lib/masjid/repo'
import { sudahSetup } from '#/lib/setup/setup'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Arsip Kajian & Kegiatan · SiMasjid',
}

async function muatData() {
  const m = await bacaMasjid(db, 1)
  if (!m) return null
  const hariIni = tanggalDiZona(Date.now(), m.zonaWaktu as ZonaWaktu)
  const [kajian, acara] = await Promise.all([
    daftarKajianPublik(db, m.id),
    daftarAcaraPublik(db, m.id, hariIni),
  ])
  return { masjid: m, kajian, acara }
}

export default async function KajianPublikPage() {
  if (!(await sudahSetup(db))) redirect('/setup')
  const data = await muatData()
  if (!data) redirect('/setup')
  return (
    <KajianAcaraPublikView
      namaMasjid={data.masjid.nama}
      masjidSlug={data.masjid.slug}
      berandaHref="/"
      kajian={data.kajian}
      acara={data.acara}
    />
  )
}
