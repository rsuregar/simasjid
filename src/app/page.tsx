import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { BerandaPublikView } from '#/components/publik/BerandaPublikView'
import { db } from '#/lib/db/client'
import { ambilBerandaPublik } from '#/lib/publik/cache'
import { cariWaktuBerikutnya } from '#/lib/publik/waktu-berikutnya'
import { sudahSetup } from '#/lib/setup/setup'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  if (!(await sudahSetup(db))) {
    return { title: 'SiMasjid' }
  }
  const data = await ambilBerandaPublik()
  return {
    title: data ? `${data.masjid.nama} · Jadwal salat` : 'SiMasjid',
  }
}

async function muatUntukPermintaan() {
  const data = await ambilBerandaPublik()
  if (!data) return null
  const berikut = cariWaktuBerikutnya(
    data.jadwal,
    Date.now(),
    data.masjid.zonaWaktu,
  )
  return { data, berikut }
}

export default async function HomePage() {
  if (!(await sudahSetup(db))) redirect('/setup')
  const hasil = await muatUntukPermintaan()
  if (!hasil) redirect('/setup')

  return <BerandaPublikView data={hasil.data} berikut={hasil.berikut} />
}
