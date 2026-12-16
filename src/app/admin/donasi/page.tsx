import { punyaPeran } from '#/lib/auth/peran'
import { db } from '#/lib/db/client'
import { muatHalamanDonasi } from '#/lib/donasi/baca'
import { wajibPeranAtauRedirect } from '../akses'
import { DonasiClient } from './DonasiClient'

export const dynamic = 'force-dynamic'

async function muatData(masjidId: number) {
  return muatHalamanDonasi(db, masjidId, Date.now())
}

export default async function DonasiAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara', 'editor')
  const data = await muatData(sesi.masjidId)
  const peranAktif = sesi.konteks?.peranDiMasjid ?? sesi.user.peran ?? []
  const bisaKelola = punyaPeran(
    { peran: peranAktif, nonaktifPada: null },
    'admin',
    'bendahara',
  )
  return <DonasiClient data={data} bisaKelola={bisaKelola} />
}
