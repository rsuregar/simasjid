import { useEffect, useRef, useState } from 'react'
import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { KATA_SANDI_MINIMAL } from '#/lib/auth/peran'
import {
  pesanPemulihanAman,
  tokenPemulihanValid,
} from '#/lib/auth/pesan-pemulihan'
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

const pemulihanAktif = createServerFn({ method: 'GET' }).handler(async () =>
  tokenPemulihanValid(process.env.PEMULIHAN_TOKEN),
)

const ajukanPemulihan = createServerFn({ method: 'POST' })
  .validator(
    z.object({ token: z.string(), userId: z.string(), kataSandi: z.string() }),
  )
  .handler(async ({ data }) => {
    const { jalankanPemulihan, pembatasPemulihan, tundaNyata } =
      await import('#/lib/auth/pemulihan')
    const { aturKataSandi, cariPeran } = await import('#/lib/auth/auth')
    try {
      await jalankanPemulihan(data, {
        tokenEnv: process.env.PEMULIHAN_TOKEN,
        cariPeran,
        aturKataSandi,
        pembatas: pembatasPemulihan,
        tunda: tundaNyata,
      })
    } catch (err) {
      const aman = pesanPemulihanAman(err)
      if (!(err instanceof Error) || err.message !== aman)
        console.error('[pemulihan] galat tak terduga', err)
      throw new Error(aman)
    }
  })

export const Route = createFileRoute('/pemulihan')({
  // Tanpa PEMULIHAN_TOKEN halaman ini dianggap tidak ada.
  beforeLoad: async () => {
    if (!(await pemulihanAktif())) throw notFound()
  },
  component: Pemulihan,
})

function Pemulihan() {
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
      await ajukanPemulihan({ data: { token, userId, kataSandi } })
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
                      <Link to="/masuk" className="underline">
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
