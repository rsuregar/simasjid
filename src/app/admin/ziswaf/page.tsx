import { db } from '#/lib/db/client'
import { muatHalamanZiswaf } from '#/lib/ziswaf/baca'
import { wajibPeranAtauRedirect } from '../akses'
import { ZiswafClient } from './ZiswafClient'

export const dynamic = 'force-dynamic'

async function muatData(masjidId: number) {
  return muatHalamanZiswaf(db, masjidId, Date.now())
}

export default async function ZiswafAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara')
  const data = await muatData(sesi.masjidId)
  return <ZiswafClient data={data} />
}
