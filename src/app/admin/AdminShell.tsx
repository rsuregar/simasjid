'use client'

import {
  CalendarDays,
  Clock,
  Home,
  Megaphone,
  MonitorPlay,
  QrCode,
  Radio,
  Settings,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { authClient } from '#/lib/auth/klien'
import type { Peran } from '#/lib/auth/peran'
import { BlurFade } from '@/components/ui/blur-fade'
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
  | '/admin/siaran'
  | '/admin/pengumuman'
  | '/admin/kas'
  | '/admin/qris'
  | '/admin/jadwal'
  | '/admin/pengaturan'

type ItemMenu = {
  href: RuteAdmin
  label: string
  icon: LucideIcon
  peran: readonly Peran[]
  exact?: boolean
}

const DAFTAR_MENU: readonly ItemMenu[] = [
  {
    href: '/admin',
    label: 'Beranda',
    icon: Home,
    peran: ['admin', 'editor', 'bendahara'],
    exact: true,
  },
  {
    href: '/admin/petugas',
    label: 'Petugas Jumat',
    icon: Users,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/agenda',
    label: 'Agenda',
    icon: CalendarDays,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/tayangan',
    label: 'Tayangan',
    icon: MonitorPlay,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/siaran',
    label: 'Siaran',
    icon: Radio,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/pengumuman',
    label: 'Pengumuman',
    icon: Megaphone,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/kas',
    label: 'Kas',
    icon: Wallet,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/qris',
    label: 'QRIS',
    icon: QrCode,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/jadwal',
    label: 'Jadwal',
    icon: Clock,
    peran: ['admin'],
  },
  {
    href: '/admin/pengaturan',
    label: 'Pengaturan',
    icon: Settings,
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
  const reducedMotion = Boolean(useReducedMotion())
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
          className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 py-1.5"
        >
          {menuTerlihat.map((item) => (
            <TautanMenu
              key={item.href}
              href={item.href}
              icon={item.icon}
              pathname={pathname}
              exact={item.exact}
              reducedMotion={reducedMotion}
            >
              {item.label}
            </TautanMenu>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        {reducedMotion ? (
          children
        ) : (
          <BlurFade delay={0.04} duration={0.25}>
            {children}
          </BlurFade>
        )}
      </main>
    </div>
  )
}

function TautanMenu({
  href,
  icon: Icon,
  pathname,
  exact = false,
  reducedMotion,
  children,
}: {
  href: RuteAdmin
  icon: LucideIcon
  pathname: string
  exact?: boolean
  reducedMotion: boolean
  children: ReactNode
}) {
  const aktif = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      href={href}
      aria-current={aktif ? 'page' : undefined}
      className={
        aktif
          ? 'relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
          : 'relative inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
      }
    >
      {aktif &&
        (reducedMotion ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-lg bg-primary"
          />
        ) : (
          <motion.span
            layoutId="admin-nav-pill"
            aria-hidden="true"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-lg bg-primary"
          />
        ))}
      <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
      <span className="relative z-10">{children}</span>
    </Link>
  )
}
