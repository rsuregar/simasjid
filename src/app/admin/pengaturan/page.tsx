import { daftarPengurusMasjid } from '#/lib/admin/pengurus'
import type { KecepatanTicker } from '#/lib/admin/skema'
import type { SesiDenganMasjid } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'
import type { NamaTema } from '#/lib/tv/snapshot'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { wajibPeranAtauRedirect } from '../akses'
import { BackupRestoreCard } from './BackupRestoreCard'
import { PengaturanClient } from './PengaturanClient'
import { PengurusMasjidCard } from './PengurusMasjidCard'
import { UbahSandiSayaCard } from './UbahSandiSayaCard'

export const dynamic = 'force-dynamic'

async function muatDataPengaturan(sesi: SesiDenganMasjid) {
  const masjidId = sesi.masjidId
  const nowMsAwal = Date.now()
  const [m, snapshotPratinjau, pengurus] = await Promise.all([
    bacaMasjid(db, masjidId),
    buatSnapshot(db, nowMsAwal, masjidId),
    daftarPengurusMasjid(db, masjidId, {
      id: sesi.user.id,
      peran: sesi.user.peran ?? [],
      nonaktifPada: sesi.user.nonaktifPada ?? null,
      masjidId,
    }),
  ])
  if (!m) throw new Error('Masjid belum diatur')
  return { m, snapshotPratinjau, pengurus, nowMsAwal }
}

export default async function PengaturanAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin')

  const { m, snapshotPratinjau, pengurus, nowMsAwal } =
    await muatDataPengaturan(sesi)

  return (
    <div className="space-y-8">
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
          tampilkanKasSorotan: m.tampilkanKasSorotan,
          tampilkanTerjemahanMurottal: m.tampilkanTerjemahanMurottal,
          murottalPutarKarousel: m.murottalPutarKarousel,
          audioTarhimUrl: m.audioTarhimUrl ?? null,
          audioTarhimMenitSebelum: m.audioTarhimMenitSebelum ?? 10,
          audioTarhimWaktu: m.audioTarhimWaktu ?? ['subuh', 'maghrib'],
        }}
        snapshotPratinjau={snapshotPratinjau}
        nowMsAwal={nowMsAwal}
      />
      <PengurusMasjidCard
        namaMasjid={m.nama}
        pengurusAwal={pengurus}
        userIdAktif={sesi.user.id}
      />
      <UbahSandiSayaCard />
      <BackupRestoreCard namaMasjid={m.nama} />
    </div>
  )
}
