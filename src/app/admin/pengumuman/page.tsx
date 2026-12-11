import { daftarPengumuman } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { PengumumanClient } from './PengumumanClient'

export const dynamic = 'force-dynamic'

async function muatDataPengumuman() {
  const nowMs = Date.now()
  const [m, daftar] = await Promise.all([
    bacaMasjid(db),
    daftarPengumuman(db, nowMs),
  ])

  const zona = zonaAtauBawaan(m?.zonaWaktu)
  return { nowMs, daftar, zona }
}

export default async function PengumumanAdminPage() {
  await wajibPeranAtauRedirect('admin', 'editor')

  const { nowMs, daftar, zona } = await muatDataPengumuman()

  return (
    <PengumumanClient
      daftarAwal={daftar.map((item) => ({
        id: item.id,
        jenis: item.jenis as 'darurat' | 'duka',
        judul: item.judul,
        isi: item.isi,
        namaAlmarhum: item.namaAlmarhum,
        keteranganDuka: item.keteranganDuka,
        mulaiIso: item.mulai.toISOString(),
        selesaiIso: item.selesai.toISOString(),
        dihentikanPadaIso: item.dihentikanPada
          ? item.dihentikanPada.toISOString()
          : null,
      }))}
      zona={zona}
      nowMsAwal={nowMs}
    />
  )
}
