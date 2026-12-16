import { bacaJadwal7Hari } from '#/lib/admin/aksi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { JadwalClient } from './JadwalClient'

export const dynamic = 'force-dynamic'

async function muatDataJadwal(masjidId: number) {
  const [m, jadwal7Hari] = await Promise.all([
    bacaMasjid(db, masjidId),
    bacaJadwal7Hari(db, Date.now(), masjidId),
  ])
  if (!m) throw new Error('Masjid belum diatur')
  return { m, jadwal7Hari }
}

export default async function JadwalAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin')

  const { m, jadwal7Hari } = await muatDataJadwal(sesi.masjidId)

  return (
    <JadwalClient
      masjid={{
        koreksiMenit: m.koreksiMenit,
        iqamahMenit: m.iqamahMenit,
        durasiSalatMenit: m.durasiSalatMenit,
        durasiJumatMenit: m.durasiJumatMenit,
        koreksiHijriah: m.koreksiHijriah,
      }}
      jadwal7HariAwal={jadwal7Hari}
    />
  )
}
