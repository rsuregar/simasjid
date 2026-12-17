import { bacaJadwal7Hari } from '#/lib/admin/aksi'
import { db } from '#/lib/db/client'
import { bacaKartuRamadan } from '#/lib/jadwal/ramadan-kartu'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { JadwalClient } from './JadwalClient'
import { RamadanKartu } from './RamadanKartu'

export const dynamic = 'force-dynamic'

async function muatDataJadwal(masjidId: number) {
  const [m, jadwal7Hari, kartuRamadan] = await Promise.all([
    bacaMasjid(db, masjidId),
    bacaJadwal7Hari(db, Date.now(), masjidId),
    bacaKartuRamadan(db, Date.now(), masjidId),
  ])
  if (!m) throw new Error('Masjid belum diatur')
  return { m, jadwal7Hari, kartuRamadan }
}

export default async function JadwalAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin')

  const { m, jadwal7Hari, kartuRamadan } = await muatDataJadwal(sesi.masjidId)

  return (
    <div className="grid gap-6">
      <RamadanKartu data={kartuRamadan} />
      <JadwalClient
        masjid={{
          koreksiMenit: m.koreksiMenit,
          iqamahMenit: m.iqamahMenit,
          durasiSalatMenit: m.durasiSalatMenit,
          durasiJumatMenit: m.durasiJumatMenit,
          koreksiHijriah: m.koreksiHijriah,
          ramadanSelisihHari: m.ramadanSelisihHari,
        }}
        jadwal7HariAwal={jadwal7Hari}
      />
    </div>
  )
}
