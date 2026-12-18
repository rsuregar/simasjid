'use client'

import {
  BookOpen,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  ExternalLink,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  HelpCircle,
  Home,
  LogOut,
  Megaphone,
  Menu,
  MonitorPlay,
  MoreHorizontal,
  Package,
  QrCode,
  Radio,
  Settings,
  Target,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import type { ReactNode } from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { authClient } from '#/lib/auth/klien'
import type { Peran } from '#/lib/auth/peran'
import { BlurFade } from '@/components/ui/blur-fade'
import { Button } from '@/components/ui/button'
import { SelectNative } from '@/components/ui/native-select'
import { pilihMasjidAktifAction } from './actions-masjid'
import { TombolPerbaruiTv } from './TombolPerbaruiTv'

export type RingkasanMasjidShell = {
  id: number
  nama: string
  slug: string
}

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
  | '/admin/inventaris'
  | '/admin/ziswaf'
  | '/admin/donasi'
  | '/admin/kajian'
  | '/admin/jamaah'
  | '/admin/ruangan'
  | '/admin/jadwal'
  | '/admin/pengaturan'
  | '/admin/masjid'
  | '/admin/bantuan'

type GrupMenu = 'ringkasan' | 'konten' | 'keuangan' | 'operasional' | 'sistem'

type ItemMenu = {
  href: RuteAdmin
  label: string
  icon: LucideIcon
  peran: readonly Peran[]
  grup: GrupMenu
  exact?: boolean
}

const URUTAN_GRUP: readonly { id: GrupMenu; label: string }[] = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'konten', label: 'Layar & Konten TV' },
  { id: 'keuangan', label: 'Keuangan' },
  { id: 'operasional', label: 'Operasional & Aset' },
  { id: 'sistem', label: 'Sistem' },
]

const DAFTAR_MENU: readonly ItemMenu[] = [
  {
    href: '/admin',
    label: 'Beranda',
    icon: Home,
    peran: ['admin', 'editor', 'bendahara'],
    grup: 'ringkasan',
    exact: true,
  },
  {
    href: '/admin/petugas',
    label: 'Petugas Jumat',
    icon: Users,
    peran: ['admin', 'editor'],
    grup: 'konten',
  },
  {
    href: '/admin/agenda',
    label: 'Agenda',
    icon: CalendarDays,
    peran: ['admin', 'editor'],
    grup: 'konten',
  },
  {
    href: '/admin/tayangan',
    label: 'Tayangan',
    icon: MonitorPlay,
    peran: ['admin', 'editor'],
    grup: 'konten',
  },
  {
    href: '/admin/siaran',
    label: 'Siaran',
    icon: Radio,
    peran: ['admin', 'editor'],
    grup: 'konten',
  },
  {
    href: '/admin/pengumuman',
    label: 'Pengumuman',
    icon: Megaphone,
    peran: ['admin', 'editor'],
    grup: 'konten',
  },
  {
    href: '/admin/kas',
    label: 'Kas',
    icon: Wallet,
    peran: ['admin', 'bendahara'],
    grup: 'keuangan',
  },
  {
    href: '/admin/qris',
    label: 'QRIS',
    icon: QrCode,
    peran: ['admin', 'bendahara'],
    grup: 'keuangan',
  },
  {
    href: '/admin/inventaris',
    label: 'Inventaris',
    icon: Package,
    peran: ['admin', 'editor'],
    grup: 'operasional',
  },
  {
    href: '/admin/ziswaf',
    label: 'ZISWAF & Kurban',
    icon: HandHeart,
    peran: ['admin', 'bendahara'],
    grup: 'operasional',
  },
  {
    href: '/admin/donasi',
    label: 'Program Donasi',
    icon: Target,
    peran: ['admin', 'bendahara', 'editor'],
    grup: 'operasional',
  },
  {
    href: '/admin/kajian',
    label: 'Kajian & Acara',
    icon: GraduationCap,
    peran: ['admin', 'editor'],
    grup: 'operasional',
  },
  {
    href: '/admin/jamaah',
    label: 'Mustahik & Donatur',
    icon: HeartHandshake,
    peran: ['admin', 'bendahara'],
    grup: 'operasional',
  },
  {
    href: '/admin/ruangan',
    label: 'Booking Ruangan',
    icon: CalendarCheck,
    peran: ['admin', 'editor'],
    grup: 'operasional',
  },
  {
    href: '/admin/jadwal',
    label: 'Jadwal',
    icon: Clock,
    peran: ['admin'],
    grup: 'sistem',
  },
  {
    href: '/admin/pengaturan',
    label: 'Pengaturan',
    icon: Settings,
    peran: ['admin'],
    grup: 'sistem',
  },
  {
    href: '/admin/masjid',
    label: 'Kelola Masjid',
    icon: Building2,
    peran: ['owner'],
    grup: 'sistem',
  },
  {
    href: '/admin/bantuan',
    label: 'Bantuan',
    icon: BookOpen,
    peran: ['admin', 'editor', 'bendahara'],
    grup: 'sistem',
  },
]

function anchorBantuanUntukPath(pathname: string): string {
  if (pathname === '/admin') return '#beranda'
  const segmen = pathname.replace(/^\/admin\//, '').split('/')[0]
  switch (segmen) {
    case 'petugas':
    case 'agenda':
    case 'tayangan':
    case 'siaran':
    case 'pengumuman':
    case 'kas':
    case 'qris':
    case 'inventaris':
    case 'ziswaf':
    case 'donasi':
    case 'kajian':
    case 'jadwal':
    case 'pengaturan':
      return `#${segmen}`
    default:
      return '#beranda'
  }
}

const PRIORITAS_BILAH_BAWAH: readonly RuteAdmin[] = [
  '/admin',
  '/admin/kas',
  '/admin/tayangan',
  '/admin/agenda',
  '/admin/qris',
  '/admin/petugas',
]

const LABEL_PERAN: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin Takmir',
  bendahara: 'Bendahara',
  editor: 'Editor Konten',
}

function ringkasanPeran(peran: string[]): string {
  if (peran.includes('owner')) return 'Owner'
  const terpetakan = peran.map((p) => LABEL_PERAN[p] ?? p)
  return terpetakan.length > 0 ? terpetakan.join(' · ') : 'Pengurus'
}

export function AdminShell({
  sesi,
  namaMasjid,
  masjidAktif,
  daftarMasjid = [],
  children,
}: {
  sesi: SesiAdminProps
  namaMasjid?: string
  masjidAktif?: RingkasanMasjidShell
  daftarMasjid?: RingkasanMasjidShell[]
  children: ReactNode
}) {
  const pathname = usePathname() ?? '/admin'
  const router = useRouter()
  const [sedangGantiMasjid, mulaiGantiMasjid] = useTransition()
  const reducedMotion = Boolean(useReducedMotion())
  const [pathDrawerTerbuka, setPathDrawerTerbuka] = useState<string | null>(
    null,
  )
  const menuTerbuka = pathDrawerTerbuka === pathname

  const adalahOwner = sesi.peran.includes('owner')
  const menuTerlihat = DAFTAR_MENU.filter(
    (item) =>
      (adalahOwner && item.peran.includes('owner')) ||
      (!item.peran.every((p) => p === 'owner') && adalahOwner) ||
      sesi.peran.some((p) => (item.peran as readonly string[]).includes(p)),
  )

  const urlTv =
    masjidAktif && masjidAktif.id !== 1 ? `/tv/${masjidAktif.slug}` : '/tv'

  function gantiMasjidAktif(masjidIdBaru: number) {
    mulaiGantiMasjid(async () => {
      const res = await pilihMasjidAktifAction(masjidIdBaru)
      if (res.ok) {
        setPathDrawerTerbuka(null)
        router.refresh()
      }
    })
  }

  const pintasanSeluler = PRIORITAS_BILAH_BAWAH.map((href) =>
    menuTerlihat.find((m) => m.href === href),
  )
    .filter((item): item is ItemMenu => Boolean(item))
    .slice(0, 4)

  const sembunyiBilahBawah = pathname.startsWith('/admin/kas')

  useEffect(() => {
    if (!menuTerbuka) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setPathDrawerTerbuka(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuTerbuka])

  async function keluar() {
    try {
      await authClient.signOut()
    } finally {
      window.location.assign('/masuk')
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground md:flex">
      {menuTerbuka && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setPathDrawerTerbuka(null)}
        />
      )}

      <aside
        id="admin-sidebar"
        aria-label="Menu samping admin"
        className={
          menuTerbuka
            ? 'fixed inset-y-0 left-0 z-50 flex w-68 max-w-[85vw] flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl print:hidden md:sticky md:top-0 md:z-20 md:h-screen md:w-[248px] md:shrink-0 md:shadow-none'
            : 'hidden print:hidden md:sticky md:top-0 md:z-20 md:flex md:h-screen md:w-[248px] md:shrink-0 md:flex-col md:overflow-hidden md:border-r md:border-sidebar-border md:bg-sidebar md:text-sidebar-foreground'
        }
      >
        <div className="flex items-center justify-between gap-2.5 border-b border-sidebar-border px-4 py-4">
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brass"
          >
            <LogoSiMasjid size={34} />
            <div className="min-w-0">
              <p className="font-serif text-base leading-tight font-bold tracking-tight text-sidebar-foreground">
                SiMasjid
              </p>
              <p className="truncate text-xs text-sidebar-muted">
                {namaMasjid ?? 'Panel Pengurus'}
              </p>
            </div>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Tutup menu"
            className="min-h-11 min-w-11 text-sidebar-foreground hover:bg-sidebar-hover hover:text-white md:hidden"
            onClick={() => setPathDrawerTerbuka(null)}
          >
            <X className="size-5" aria-hidden="true" />
          </Button>
        </div>

        {daftarMasjid.length > 1 && masjidAktif && (
          <div className="border-b border-sidebar-border px-3 py-2.5">
            <label
              htmlFor="pemilih-masjid-aktif"
              className="mb-1 block text-[10px] font-semibold tracking-wider text-sidebar-muted uppercase"
            >
              Masjid aktif ({daftarMasjid.length})
            </label>
            <SelectNative
              id="pemilih-masjid-aktif"
              aria-label="Pilih masjid aktif"
              value={masjidAktif.id}
              disabled={sedangGantiMasjid}
              onChange={(e) => gantiMasjidAktif(Number(e.target.value))}
              className="min-h-10 rounded-lg border-sidebar-border bg-[#153527] py-1.5 pr-9 pl-3 text-xs font-medium text-sidebar-foreground focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-brass/40"
              iconClassName="right-3 size-3.5 text-sidebar-muted peer-hover:text-sidebar-foreground peer-focus-visible:text-brass"
            >
              {daftarMasjid.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </SelectNative>
          </div>
        )}

        <nav
          aria-label="Menu admin"
          className="scrollbar-sidebar flex-1 space-y-5 overflow-y-auto px-3 py-4"
        >
          {URUTAN_GRUP.map((grup) => {
            const items = menuTerlihat.filter((i) => i.grup === grup.id)
            if (items.length === 0) return null
            return (
              <div key={grup.id} className="space-y-1">
                <p className="px-2.5 text-[11px] font-semibold tracking-wider text-sidebar-muted uppercase">
                  {grup.label}
                </p>
                <div className="grid gap-1">
                  {items.map((item) => (
                    <TautanMenu
                      key={item.href}
                      href={item.href}
                      icon={item.icon}
                      aktif={
                        item.exact
                          ? pathname === item.href
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`)
                      }
                      reducedMotion={reducedMotion}
                      onKlik={() => setPathDrawerTerbuka(null)}
                    >
                      {item.label}
                    </TautanMenu>
                  ))}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="mt-auto flex min-w-0 shrink-0 flex-col gap-3 border-t border-sidebar-border p-3">
          <div className="min-w-0 rounded-lg border border-sidebar-border bg-[#153527] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-sidebar-foreground">
              <span
                aria-hidden="true"
                className="inline-block size-2 rounded-full bg-emerald-400"
              />
              <span>TV Siap Tayang</span>
            </div>
            <a
              href={urlTv}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 inline-flex min-h-9 w-full items-center justify-between text-xs font-medium text-[#E8C476] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
            >
              <span>Buka layar TV</span>
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            {(adalahOwner ||
              sesi.peran.includes('admin') ||
              sesi.peran.includes('editor')) && (
              <>
                <TombolPerbaruiTv
                  varian="sidebar"
                  className="mt-1 border-t border-sidebar-border/60 pt-1"
                />
                <Link
                  href="/remote"
                  className="mt-1 inline-flex min-h-9 w-full items-center justify-between border-t border-sidebar-border/60 pt-1 text-xs font-medium text-sidebar-muted underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                >
                  <span>Buka Remote TV</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          <div className="flex min-w-0 items-center justify-between gap-2 px-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-sidebar-foreground">
                {sesi.nama}
              </p>
              <p className="truncate text-xs text-sidebar-muted">
                {ringkasanPeran(sesi.peran)}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0 border-sidebar-border bg-transparent px-3 text-sidebar-foreground hover:bg-sidebar-hover hover:text-white"
              onClick={() => void keluar()}
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-sidebar-border bg-sidebar px-4 py-2.5 text-sidebar-foreground print:hidden md:hidden">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
            <LogoSiMasjid size={32} />
            <div className="min-w-0">
              <span className="block font-serif text-base leading-tight font-bold tracking-tight">
                SiMasjid
              </span>
              <span className="block truncate text-xs text-sidebar-muted">
                {namaMasjid ?? sesi.nama}
              </span>
            </div>
          </Link>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 border-sidebar-border bg-sidebar-hover px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
            aria-expanded={menuTerbuka}
            aria-controls="admin-sidebar"
            onClick={() =>
              setPathDrawerTerbuka((v) => (v === pathname ? null : pathname))
            }
          >
            <Menu className="size-4" aria-hidden="true" />
            <span>Menu</span>
          </Button>
        </header>

        <main
          className={
            sembunyiBilahBawah
              ? 'min-w-0 flex-1 pb-6'
              : 'min-w-0 flex-1 pb-24 md:pb-8'
          }
        >
          <div className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
            {pathname !== '/admin/bantuan' && (
              <div className="mb-3 flex justify-end print:hidden">
                <Link
                  href={`/admin/bantuan${anchorBantuanUntukPath(pathname)}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <HelpCircle className="size-3.5" aria-hidden="true" />
                  <span>Cara kerja</span>
                </Link>
              </div>
            )}
            <BlurFade delay={0.04} duration={0.25} className="min-w-0">
              {children}
            </BlurFade>
          </div>
        </main>

        {!sembunyiBilahBawah && (
          <footer
            aria-label="Navigasi cepat seluler"
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur print:hidden md:hidden"
          >
            <div className="mx-auto flex max-w-md items-stretch justify-around px-1 py-1">
              {pintasanSeluler.map((item) => {
                const Icon = item.icon
                const aktif = item.exact
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={aktif ? 'page' : undefined}
                    className={
                      aktif
                        ? 'flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg bg-accent px-2.5 py-1.5 text-[11px] font-semibold text-primary'
                        : 'flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                    }
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span className="max-w-16 truncate">
                      {item.label === 'Petugas Jumat' ? 'Petugas' : item.label}
                    </span>
                  </Link>
                )
              })}
              <button
                type="button"
                onClick={() => setPathDrawerTerbuka(pathname)}
                className="flex min-h-11 min-w-14 flex-col items-center justify-center gap-0.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <MoreHorizontal className="size-4" aria-hidden="true" />
                <span>Lainnya</span>
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}

function TautanMenu({
  href,
  icon: Icon,
  aktif,
  reducedMotion,
  onKlik,
  children,
}: {
  href: RuteAdmin
  icon: LucideIcon
  aktif: boolean
  reducedMotion: boolean
  onKlik: () => void
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onKlik}
      aria-current={aktif ? 'page' : undefined}
      className={
        aktif
          ? 'relative inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-white outline-none focus-visible:ring-2 focus-visible:ring-brass'
          : 'relative inline-flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-sidebar-muted outline-none transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-brass'
      }
    >
      {aktif &&
        (reducedMotion ? (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-lg bg-sidebar-accent"
          />
        ) : (
          <motion.span
            layoutId="admin-nav-pill"
            aria-hidden="true"
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-lg bg-sidebar-accent"
          />
        ))}
      {aktif && (
        <span
          aria-hidden="true"
          className="relative z-10 h-5 w-1 shrink-0 rounded-full bg-brass"
        />
      )}
      <Icon aria-hidden="true" className="relative z-10 size-4 shrink-0" />
      <span className="relative z-10">{children}</span>
    </Link>
  )
}
