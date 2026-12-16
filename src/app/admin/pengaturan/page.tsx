import { redirect } from 'next/navigation'
import type { KecepatanTicker } from '#/lib/admin/skema'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'
import type { NamaTema } from '#/lib/tv/snapshot'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { PengaturanClient } from './PengaturanClient'

export const dynamic = 'force-dynamic'

async function muatDataPengaturan() {
  const nowMsAwal = Date.now()
  const [m, snapshotPratinjau] = await Promise.all([
    bacaMasjid(db),
    buatSnapshot(db, nowMsAwal),
  ])
  if (!m) throw new Error('Masjid belum diatur')
  return { m, snapshotPratinjau, nowMsAwal }
}

export default async function PengaturanAdminPage() {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) redirect('/masuk')
  if (!sesi.user.peran?.includes('admin')) redirect('/admin')

  const { m, snapshotPratinjau, nowMsAwal } = await muatDataPengaturan()

  return (
    <PengaturanClient
      awal={{
        nama: m.nama,
        alamat: m.alamat,
        provinsi: m.provinsi,
        kabkota: m.kabkota,
        lat: m.lat,
        lng: m.lng,
        zonaWaktu: m.zonaWaktu as ZonaWaktu,
        tema: m.tema as NamaTema,
        fotoLatarUrl: m.fotoLatarUrl,
        temaThumbnails: m.temaThumbnails ?? {},
        bunyiPengingat:
          (m.bunyiPengingat as 'mati' | 'bip' | 'nada' | undefined) ?? 'mati',
        suaraPengumuman: Boolean(m.suaraPengumuman),
        kecepatanTicker:
          (m.kecepatanTicker as KecepatanTicker | undefined) ?? 'sedang',
        tampilkanKasPublik: m.tampilkanKasPublik,
      }}
      snapshotPratinjau={snapshotPratinjau}
      nowMsAwal={nowMsAwal}
    />
  )
}
