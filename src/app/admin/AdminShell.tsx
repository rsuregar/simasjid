'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { authClient } from '#/lib/auth/klien'
import type { Peran } from '#/lib/auth/peran'
import { Button } from '@/components/ui/button'

export type SesiAdminProps = {
  id: string
  nama: string
  email: string
  peran: string[]
}

export type RuteAdmin =
  | '/admin'
  | '/admin/petugas'
  | '/admin/agenda'
  | '/admin/tayangan'
  | '/admin/pengumuman'
  | '/admin/qris'
  | '/admin/jadwal'
  | '/admin/pengaturan'

type ItemMenu = {
  href: RuteAdmin
  label: string
  peran: readonly Peran[]
  exact?: boolean
}

const DAFTAR_MENU: readonly ItemMenu[] = [
  {
    href: '/admin',
    label: 'Beranda',
    peran: ['admin', 'editor', 'bendahara'],
    exact: true,
  },
  {
    href: '/admin/petugas',
    label: 'Petugas Jumat',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/agenda',
    label: 'Agenda',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/tayangan',
    label: 'Tayangan',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/pengumuman',
    label: 'Pengumuman',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/qris',
    label: 'QRIS',
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/jadwal',
    label: 'Jadwal',
    peran: ['admin'],
  },
  {
    href: '/admin/pengaturan',
    label: 'Pengaturan',
    peran: ['admin'],
  },
]

export function AdminShell({
  sesi,
  children,
}: {
  sesi: SesiAdminProps
  children: ReactNode
}) {
  const pathname = usePathname()
  const menuTerlihat = DAFTAR_MENU.filter((item) =>
    sesi.peran.some((p) => (item.peran as readonly string[]).includes(p)),
  )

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
          <div className="flex min-w-0 items-center gap-3">
            <span className="text-lg font-semibold tracking-tight">
              SiMasjid
            </span>
            <span className="truncate text-sm text-muted-foreground">
              {sesi.nama}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 min-w-11"
            onClick={() => void keluar()}
          >
            Keluar
          </Button>
        </div>
        <nav
          aria-label="Menu admin"
          className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 pb-2"
        >
          {menuTerlihat.map((item) => (
            <TautanMenu
              key={item.href}
              href={item.href}
              pathname={pathname}
              exact={item.exact}
            >
              {item.label}
            </TautanMenu>
          ))}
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
  href: RuteAdmin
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
          ? 'inline-flex min-h-11 items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
          : 'inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
      }
    >
      {children}
    </Link>
  )
}
