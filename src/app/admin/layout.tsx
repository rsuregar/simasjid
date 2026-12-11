import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { QueryProvider } from '#/components/QueryProvider'
import { ambilSesi } from '#/lib/auth/sesi'
import { AdminShell } from './AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) redirect('/masuk')

  return (
    <QueryProvider>
      <AdminShell
        sesi={{
          id: sesi.user.id,
          nama: sesi.user.name,
          email: sesi.user.email,
          peran: sesi.user.peran ?? [],
        }}
      >
        {children}
      </AdminShell>
    </QueryProvider>
  )
}
