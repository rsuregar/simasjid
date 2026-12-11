import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { ambilSesiAdmin } from '#/lib/admin/aksi'
import { authClient } from '#/lib/auth/klien'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/admin')({
  beforeLoad: async () => {
    const sesi = await ambilSesiAdmin()
    if (!sesi) throw redirect({ to: '/masuk' })
    return { sesi }
  },
  component: TataLetakAdmin,
})

function TataLetakAdmin() {
  const { sesi } = Route.useRouteContext()
  const adalahAdmin = sesi.peran.includes('admin')

  async function keluar() {
    try {
      await authClient.signOut()
    } finally {
      window.location.assign('/masuk')
    }
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold tracking-tight">
              SiMasjid
            </span>
            <span className="text-sm text-muted-foreground">{sesi.nama}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void keluar()}
          >
            Keluar
          </Button>
        </div>
        <nav
          aria-label="Menu admin"
          className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 pb-2"
        >
          <TautanMenu to="/admin" exact>
            Beranda
          </TautanMenu>
          {adalahAdmin && (
            <>
              <TautanMenu to="/admin/jadwal">Jadwal</TautanMenu>
              <TautanMenu to="/admin/pengaturan">Pengaturan</TautanMenu>
            </>
          )}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}

function TautanMenu({
  to,
  exact = false,
  children,
}: {
  to: '/admin' | '/admin/jadwal' | '/admin/pengaturan'
  exact?: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      activeProps={{
        className:
          'rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
      }}
    >
      {children}
    </Link>
  )
}
