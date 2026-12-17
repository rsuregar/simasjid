import { db } from '#/lib/db/client'
import { muatHalamanJamaah } from '#/lib/jamaah/aksi'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { JamaahClient } from './JamaahClient'

export const dynamic = 'force-dynamic'

export default async function JamaahAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara')
  const [m, data] = await Promise.all([
    bacaMasjid(db, sesi.masjidId),
    muatHalamanJamaah(db, sesi.masjidId),
  ])
  return <JamaahClient namaMasjid={m?.nama ?? 'Masjid'} data={data} />
}
