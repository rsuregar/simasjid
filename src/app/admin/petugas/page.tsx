import { daftarPetugasJumat } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { muatHalamanDkm } from '#/lib/dkm/baca'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import { wajibPeranAtauRedirect } from '../akses'
import { empatJumatBerikutnya, zonaAtauBawaan } from '../format'
import { PetugasDkmTabs } from './PetugasDkmTabs'

export const dynamic = 'force-dynamic'

async function muatDataPetugas(masjidId: number) {
  const nowMs = Date.now()
  const [m, daftar, dkm] = await Promise.all([
    bacaMasjid(db, masjidId),
    daftarPetugasJumat(db, masjidId),
    muatHalamanDkm(db, masjidId, nowMs),
  ])

  const zona = zonaAtauBawaan(m?.zonaWaktu)
  const hariIni = tanggalDiZona(nowMs, zona)
  const jumatBerikutnya = empatJumatBerikutnya(nowMs, zona)
  return {
    namaMasjid: m?.nama ?? 'Masjid',
    daftar,
    hariIni,
    jumatBerikutnya,
    dkm,
  }
}

export default async function PetugasAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')

  const { namaMasjid, daftar, hariIni, jumatBerikutnya, dkm } =
    await muatDataPetugas(sesi.masjidId)

  return (
    <PetugasDkmTabs
      namaMasjid={namaMasjid}
      daftarJumat={daftar.map((item) => ({
        id: item.id,
        tanggal: item.tanggal,
        khatib: item.khatib,
        imam: item.imam,
        muadzin: item.muadzin,
        tema: item.tema,
      }))}
      jumatBerikutnya={jumatBerikutnya}
      hariIni={hariIni}
      dkm={dkm}
    />
  )
}
