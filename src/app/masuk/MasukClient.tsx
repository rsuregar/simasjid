'use client'

import Link from 'next/link'
import { ArrowLeft, AlertCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { authClient } from '#/lib/auth/klien'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PESAN_SALAH = 'Email atau kata sandi salah'
const PESAN_BATAS = 'Terlalu banyak percobaan. Coba lagi dalam 1 menit'
const PESAN_GANGGUAN = 'Terjadi gangguan. Coba lagi sebentar lagi'

function pesanDariStatus(status: number | undefined): string {
  if (status === 429) return PESAN_BATAS
  if (!status || status >= 500) return PESAN_GANGGUAN
  return PESAN_SALAH
}

export function MasukClient() {
  const [email, setEmail] = useState('')
  const [kataSandi, setKataSandi] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [memproses, setMemproses] = useState(false)
  const kotakGalat = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (galat) kotakGalat.current?.focus()
  }, [galat])

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    setMemproses(true)
    setGalat(null)
    try {
      const { error } = await authClient.signIn.email({
        email,
        password: kataSandi,
      })
      if (error) {
        setGalat(pesanDariStatus(error.status))
        return
      }
      // Muat penuh agar halaman admin membaca cookie sesi yang baru.
      window.location.assign('/admin')
    } catch {
      setGalat(PESAN_GANGGUAN)
    } finally {
      setMemproses(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      <aside
        aria-label="Informasi SiMasjid"
        className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:col-span-5 lg:flex"
      >
        <div className="flex items-center gap-3">
          <LogoSiMasjid size={40} />
          <span className="font-serif text-xl font-bold tracking-tight">
            SiMasjid
          </span>
          <span className="rounded-full border border-sidebar-border bg-[#153527] px-3 py-0.5 text-xs font-medium text-sidebar-muted">
            Open Source · MIT
          </span>
        </div>

        <div className="space-y-6">
          <p className="font-serif text-3xl leading-tight font-bold text-sidebar-foreground">
            Kelola jadwal salat, layar TV, dan transparansi kas masjid dalam
            satu tempat.
          </p>
          <p className="text-sm leading-relaxed text-sidebar-muted">
            Panel operasional ringan untuk admin takmir, editor konten TV, dan
            bendahara masjid.
          </p>
          <div className="rounded-xl border border-brass/35 bg-[#153527] p-4">
            <p className="text-sm font-semibold text-[#E8C476]">
              Terintegrasi dengan tampilan layar TV masjid
            </p>
            <p className="mt-1 text-xs leading-relaxed text-sidebar-muted">
              Sinkronisasi jadwal Kemenag otomatis, dukungan TV siap luring, dan
              buku kas berjejak audit pembatalan.
            </p>
          </div>
        </div>

        <div>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#E8C476] underline-offset-4 hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Lihat beranda masjid</span>
          </Link>
        </div>
      </aside>

      <main className="flex items-center justify-center p-4 sm:p-8 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <LogoSiMasjid size={36} />
              <span className="font-serif text-lg font-bold tracking-tight">
                SiMasjid
              </span>
            </div>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Beranda</span>
            </Link>
          </div>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>
                <h1 className="font-serif text-2xl font-bold tracking-tight">
                  Masuk ke SiMasjid
                </h1>
              </CardTitle>
              <CardDescription>
                Khusus pengurus masjid yang memiliki akun.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={kirim} className="grid gap-4">
                {galat && (
                  <Alert
                    variant="destructive"
                    ref={kotakGalat}
                    tabIndex={-1}
                    className="outline-none focus-visible:ring-2 focus-visible:ring-destructive/40"
                  >
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertDescription>{galat}</AlertDescription>
                  </Alert>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    required
                    className="min-h-11"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="kata-sandi">Kata sandi</Label>
                  <Input
                    id="kata-sandi"
                    type="password"
                    autoComplete="current-password"
                    required
                    className="min-h-11"
                    value={kataSandi}
                    onChange={(e) => setKataSandi(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  className="mt-1 min-h-11 w-full"
                  disabled={memproses}
                >
                  {memproses ? 'Memproses…' : 'Masuk'}
                </Button>
              </form>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Lupa kata sandi? Minta admin masjid Anda mengatur ulang lewat
                Pengaturan → Pengurus.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
