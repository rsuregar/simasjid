import { db } from '#/lib/db/client'
import { muatHalamanKajianAdmin } from '#/lib/kajian/baca'
import { wajibPeranAtauRedirect } from '../akses'
import { KajianAdminClient } from './KajianAdminClient'

export const dynamic = 'force-dynamic'

async function muatData(masjidId: number) {
  return muatHalamanKajianAdmin(db, masjidId, Date.now())
}

export default async function KajianAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')
  const data = await muatData(sesi.masjidId)
  return <KajianAdminClient data={data} />
}
