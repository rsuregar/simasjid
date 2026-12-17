import { daftarAgenda } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { AgendaClient } from './AgendaClient'

export const dynamic = 'force-dynamic'

async function muatDataAgenda(masjidId: number) {
  const nowMs = Date.now()
  const [m, daftar] = await Promise.all([
    bacaMasjid(db, masjidId),
    daftarAgenda(db, masjidId),
  ])
  const zona = zonaAtauBawaan(m?.zonaWaktu)
  return { namaMasjid: m?.nama ?? 'Masjid', nowMs, daftar, zona }
}

export default async function AgendaAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')

  const { namaMasjid, nowMs, daftar, zona } = await muatDataAgenda(
    sesi.masjidId,
  )

  return (
    <AgendaClient
      namaMasjid={namaMasjid}
      daftarAwal={daftar.map((item) => ({
        id: item.id,
        judul: item.judul,
        mulaiIso: item.mulai.toISOString(),
        selesaiIso: item.selesai ? item.selesai.toISOString() : null,
        pemateri: item.pemateri,
        tempat: item.tempat,
        catatan: item.catatan,
        tayangDiTv: item.tayangDiTv,
        berulang: item.berulang === 'mingguan' ? 'mingguan' : 'tidak',
        berulangSampai: item.berulangSampai,
      }))}
      zona={zona}
      nowMsAwal={nowMs}
    />
  )
}
