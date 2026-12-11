import { redirect } from 'next/navigation'
import { bacaJadwal7Hari } from '#/lib/admin/aksi'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { JadwalClient } from './JadwalClient'

export const dynamic = 'force-dynamic'

async function muatDataJadwal() {
  const [m, jadwal7Hari] = await Promise.all([
    bacaMasjid(db),
    bacaJadwal7Hari(db, Date.now()),
  ])
  if (!m) throw new Error('Masjid belum diatur')
  return { m, jadwal7Hari }
}

export default async function JadwalAdminPage() {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) redirect('/masuk')
  if (!sesi.user.peran?.includes('admin')) redirect('/admin')

  const { m, jadwal7Hari } = await muatDataJadwal()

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
