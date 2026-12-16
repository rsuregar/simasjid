import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { QueryProvider } from '#/components/QueryProvider'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { AdminShell } from './AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) redirect('/masuk')

  const konteks = await bacaKonteksAdmin(db, sesi)
  const peranEfektif = konteks
    ? Array.from(
        new Set([
          ...konteks.peranDiMasjid,
          ...(konteks.adalahOwnerGlobal ? ['owner'] : []),
        ]),
      )
    : (sesi.user.peran ?? [])

  return (
    <QueryProvider>
      <AdminShell
        sesi={{
          id: sesi.user.id,
          nama: sesi.user.name,
          email: sesi.user.email,
          peran: peranEfektif,
        }}
        namaMasjid={konteks?.masjid.nama}
        masjidAktif={
          konteks
            ? {
                id: konteks.masjid.id,
                nama: konteks.masjid.nama,
                slug: konteks.masjid.slug,
              }
            : undefined
        }
        daftarMasjid={
          konteks?.daftarMasjid.map((d) => ({
            id: d.masjid.id,
            nama: d.masjid.nama,
            slug: d.masjid.slug,
          })) ?? []
        }
      >
        {children}
      </AdminShell>
    </QueryProvider>
  )
}
