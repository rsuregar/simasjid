import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { muatHalamanZiswaf } from '#/lib/ziswaf/baca'
import { wajibPeranAtauRedirect } from '../akses'
import { ZiswafClient } from './ZiswafClient'

export const dynamic = 'force-dynamic'

async function muatData(masjidId: number) {
  const [data, masjid] = await Promise.all([
    muatHalamanZiswaf(db, masjidId, Date.now()),
    bacaMasjid(db, masjidId),
  ])
  return { data, namaMasjid: masjid?.nama ?? 'Masjid' }
}

export default async function ZiswafAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara')
  const { data, namaMasjid } = await muatData(sesi.masjidId)
  return <ZiswafClient data={data} namaMasjid={namaMasjid} />
}
