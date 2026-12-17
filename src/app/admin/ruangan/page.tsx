import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { muatHalamanRuangan } from '#/lib/ruangan/aksi'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { RuanganClient } from './RuanganClient'

export const dynamic = 'force-dynamic'

export default async function RuanganAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')
  const [m, data] = await Promise.all([
    bacaMasjid(db, sesi.masjidId),
    muatHalamanRuangan(db, sesi.masjidId),
  ])
  return (
    <RuanganClient
      namaMasjid={m?.nama ?? 'Masjid'}
      zona={zonaAtauBawaan(m?.zonaWaktu)}
      data={data}
    />
  )
}
