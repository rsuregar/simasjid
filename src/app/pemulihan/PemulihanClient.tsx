'use client'

import { AlertCircle, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { KATA_SANDI_MINIMAL } from '#/lib/auth/peran'
import { pesanPemulihanAman } from '#/lib/auth/pesan-pemulihan'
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
import { ajukanPemulihanAction } from './actions'

export function PemulihanClient() {
  const [token, setToken] = useState('')
  const [userId, setUserId] = useState('')
  const [kataSandi, setKataSandi] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [selesai, setSelesai] = useState(false)
  const [memproses, setMemproses] = useState(false)
  const kotakPesan = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (galat || selesai) kotakPesan.current?.focus()
  }, [galat, selesai])

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    setMemproses(true)
    setGalat(null)
    try {
      const res = await ajukanPemulihanAction({ token, userId, kataSandi })
      if (!res.ok) {
        setGalat(res.error)
        return
      }
      setSelesai(true)
      setToken('')
      setKataSandi('')
    } catch (err) {
      setGalat(pesanPemulihanAman(err))
    } finally {
      setMemproses(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-center gap-2.5">
          <LogoSiMasjid size={36} />
          <span className="font-serif text-lg font-bold tracking-tight">
            SiMasjid
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              <h1 className="font-serif text-2xl font-bold tracking-tight">
                Pemulihan akses admin
              </h1>
            </CardTitle>
            <CardDescription>
              Atur ulang kata sandi admin dengan token pemulihan dari server.
              Hapus PEMULIHAN_TOKEN setelah selesai.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={kirim} className="grid gap-4">
              {(galat || selesai) && (
                <Alert
                  variant={galat ? 'destructive' : 'success'}
                  ref={kotakPesan}
                  tabIndex={-1}
                  className="outline-none focus-visible:ring-2"
                >
                  {galat ? (
                    <AlertCircle className="size-4" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  )}
                  <AlertDescription>
                    {galat ?? (
                      <>
                        Kata sandi diatur ulang.{' '}
                        <Link
                          href="/masuk"
                          className="font-medium underline underline-offset-4"
                        >
                          Masuk sekarang
                        </Link>
                      </>
                    )}
                  </AlertDescription>
                </Alert>
              )}
              <div className="grid gap-2">
                <Label htmlFor="token">Token pemulihan</Label>
                <Input
                  id="token"
                  type="password"
                  autoComplete="off"
                  required
                  className="min-h-11"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="user-id">ID pengguna admin</Label>
                <Input
                  id="user-id"
                  autoComplete="off"
                  required
                  className="min-h-11"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="kata-sandi-baru">Kata sandi baru</Label>
                <Input
                  id="kata-sandi-baru"
                  type="password"
                  autoComplete="new-password"
                  minLength={KATA_SANDI_MINIMAL}
                  required
                  className="min-h-11"
                  value={kataSandi}
                  onChange={(e) => setKataSandi(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="min-h-11 w-full"
                disabled={memproses}
              >
                Atur ulang kata sandi
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
