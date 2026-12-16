import { daftarSiaran } from '#/lib/admin/aksi-m3'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { SiaranClient } from './SiaranClient'
import type { SiaranItem } from './SiaranClient'

export const dynamic = 'force-dynamic'

async function muatDataSiaran(masjidId: number) {
  const nowMsAwal = Date.now()
  const [m, daftar] = await Promise.all([
    bacaMasjid(db, masjidId),
    daftarSiaran(db, masjidId),
  ])
  const zona = zonaAtauBawaan(m?.zonaWaktu)
  return { daftar, zona, nowMsAwal }
}

export default async function SiaranAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')

  const { daftar, zona, nowMsAwal } = await muatDataSiaran(sesi.masjidId)

  const daftarAwal: SiaranItem[] = daftar.map((item) => ({
    id: item.id,
    jenis: item.jenis === 'murottal' ? 'murottal' : 'youtube',
    judul: item.judul,
    pemateri: item.pemateri,
    videoId: item.videoId,
    url: item.url,
    isSiaranLangsung: item.isSiaranLangsung,
    qari: item.qari,
    qariNama: item.qariNama,
    suratNomor: item.suratNomor,
    suratNama: item.suratNama,
    daftar: item.daftar ?? [],
    mulaiIso: item.mulai.toISOString(),
    selesaiIso: item.selesai.toISOString(),
    berulang:
      item.berulang === 'harian' || item.berulang === 'mingguan'
        ? item.berulang
        : 'tidak',
    berulangSampai: item.berulangSampai,
    aktif: item.aktif,
  }))

  return (
    <SiaranClient daftarAwal={daftarAwal} zona={zona} nowMsAwal={nowMsAwal} />
  )
}
