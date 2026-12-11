import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

const statusSetup = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('#/lib/db/client')
  const { sudahSetup } = await import('#/lib/setup/setup')
  return sudahSetup(db)
})

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    if (!(await statusSetup())) throw redirect({ to: '/setup' })
    // Rute /admin menyusul; href dipakai agar tidak bergantung pada tipe rute.
    throw redirect({ href: '/admin' })
  },
})
