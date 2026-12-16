import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { QueryProvider } from '#/components/QueryProvider'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { AdminShell } from './AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) redirect('/masuk')
  const masjid = await bacaMasjid(db)

  return (
    <QueryProvider>
      <AdminShell
        sesi={{
          id: sesi.user.id,
          nama: sesi.user.name,
          email: sesi.user.email,
          peran: sesi.user.peran ?? [],
        }}
        namaMasjid={masjid?.nama}
      >
        {children}
      </AdminShell>
    </QueryProvider>
  )
}
