import { db } from '#/lib/db/client'
import { muatHalamanInventaris } from '#/lib/inventaris/baca'
import { wajibPeranAtauRedirect } from '../akses'
import { InventarisClient } from './InventarisClient'

export const dynamic = 'force-dynamic'

async function muatData(masjidId: number) {
  return muatHalamanInventaris(db, masjidId, Date.now())
}

export default async function InventarisAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')
  const data = await muatData(sesi.masjidId)
  return <InventarisClient data={data} />
}
