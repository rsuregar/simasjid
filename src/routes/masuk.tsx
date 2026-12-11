import { useEffect, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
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

export const Route = createFileRoute('/masuk')({ component: Masuk })

const PESAN_SALAH = 'Email atau kata sandi salah'
const PESAN_BATAS = 'Terlalu banyak percobaan. Coba lagi dalam 1 menit'
const PESAN_GANGGUAN = 'Terjadi gangguan. Coba lagi sebentar lagi'

function pesanDariStatus(status: number | undefined): string {
  if (status === 429) return PESAN_BATAS
  if (!status || status >= 500) return PESAN_GANGGUAN
  return PESAN_SALAH
}

function Masuk() {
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Masuk ke SiMasjid</CardTitle>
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
                className="focus-visible:ring-destructive/40 outline-none focus-visible:ring-2"
              >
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
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={memproses}>
              Masuk
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
