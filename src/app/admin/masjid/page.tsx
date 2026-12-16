import { count, eq } from 'drizzle-orm'
import { db } from '#/lib/db/client'
import { penggunaMasjid } from '#/lib/db/schema'
import { wajibPeranAtauRedirect } from '../akses'
import { MasjidOwnerClient } from './MasjidOwnerClient'

export const dynamic = 'force-dynamic'

export default async function MasjidOwnerPage() {
  const sesi = await wajibPeranAtauRedirect('owner')

  const milikOwner = (sesi.konteks?.daftarMasjid ?? []).filter(
    (d) => d.adalahOwner,
  )
  const daftarRingkasan = await Promise.all(
    milikOwner.map(async ({ masjid }) => {
      const [{ jumlah }] = await db
        .select({ jumlah: count() })
        .from(penggunaMasjid)
        .where(eq(penggunaMasjid.masjidId, masjid.id))
      return {
        id: masjid.id,
        slug: masjid.slug,
        nama: masjid.nama,
        alamat: masjid.alamat,
        provinsi: masjid.provinsi,
        kabkota: masjid.kabkota,
        zonaWaktu: masjid.zonaWaktu,
        jumlahPengurus: jumlah,
      }
    }),
  )

  return (
    <MasjidOwnerClient
      daftarMasjid={daftarRingkasan}
      masjidAktifId={sesi.masjidId}
    />
  )
}
