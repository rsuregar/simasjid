'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { authClient } from '#/lib/auth/klien'
import { Button } from '@/components/ui/button'

export type SesiAdminProps = {
  id: string
  nama: string
  email: string
  peran: string[]
}

export function AdminShell({
  sesi,
  children,
}: {
  sesi: SesiAdminProps
  children: ReactNode
}) {
  const pathname = usePathname()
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
          <TautanMenu href="/admin" pathname={pathname} exact>
            Beranda
          </TautanMenu>
          {adalahAdmin && (
            <>
              <TautanMenu href="/admin/jadwal" pathname={pathname}>
                Jadwal
              </TautanMenu>
              <TautanMenu href="/admin/pengaturan" pathname={pathname}>
                Pengaturan
              </TautanMenu>
            </>
          )}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
    </div>
  )
}

function TautanMenu({
  href,
  pathname,
  exact = false,
  children,
}: {
  href: '/admin' | '/admin/jadwal' | '/admin/pengaturan'
  pathname: string
  exact?: boolean
  children: ReactNode
}) {
  const aktif = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      className={
        aktif
          ? 'rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
          : 'rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
      }
    >
      {children}
    </Link>
  )
}
