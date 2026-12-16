import { desc, eq } from 'drizzle-orm'
import { db } from '#/lib/db/client'
import { auditQris } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { QrisClient } from './QrisClient'

export const dynamic = 'force-dynamic'

export default async function QrisAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara')

  const [m, riwayat] = await Promise.all([
    bacaMasjid(db, sesi.masjidId),
    db
      .select()
      .from(auditQris)
      .where(eq(auditQris.masjidId, sesi.masjidId))
      .orderBy(desc(auditQris.waktu), desc(auditQris.id))
      .limit(5),
  ])

  const zona = zonaAtauBawaan(m?.zonaWaktu)

  return (
    <QrisClient
      awal={{
        qrisUrl: m?.qrisUrl ?? null,
        qrisPenerima: m?.qrisPenerima ?? null,
        qrisAjakan: m?.qrisAjakan ?? null,
        qrisTampil: m?.qrisTampil ?? false,
      }}
      auditAwal={riwayat.map((r) => ({
        id: r.id,
        qrisPenerima: r.qrisPenerima,
        qrisTampil: r.qrisTampil,
        olehNama: r.olehNama,
        waktuIso: r.waktu.toISOString(),
      }))}
      zona={zona}
    />
  )
}
