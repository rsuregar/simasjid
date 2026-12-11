'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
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
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Pemulihan akses admin</CardTitle>
          <CardDescription>
            Atur ulang kata sandi admin dengan token pemulihan dari server.
            Hapus PEMULIHAN_TOKEN setelah selesai.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={kirim} className="grid gap-4">
            {(galat || selesai) && (
              <Alert
                variant={galat ? 'destructive' : 'default'}
                ref={kotakPesan}
                tabIndex={-1}
                className="outline-none focus-visible:ring-2"
              >
                <AlertDescription>
                  {galat ?? (
                    <>
                      Kata sandi diatur ulang.{' '}
                      <Link href="/masuk" className="underline">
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
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={memproses}>
              Atur ulang kata sandi
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
