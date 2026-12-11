import { daftarPeringatan } from '#/lib/admin/peringatan'
import { wajibPeran } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const dynamic = 'force-dynamic'

async function muatDataBeranda() {
  const [m, peringatan] = await Promise.all([
    bacaMasjid(db),
    daftarPeringatan(db, Date.now()),
  ])
  return { namaMasjid: m?.nama ?? 'SiMasjid', peringatan }
}

export default async function BerandaAdminPage() {
  await wajibPeran('admin', 'bendahara', 'editor')
  const { namaMasjid, peringatan } = await muatDataBeranda()

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Beranda</h1>
        <p className="text-sm text-muted-foreground">{namaMasjid}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Status layar</h2>
          </CardTitle>
          <CardDescription>
            Pantau kondisi jadwal salat dan sinkronisasi Kemenag.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {peringatan.length === 0 ? (
            <p className="text-sm font-medium text-foreground">
              Semua siap tayang
            </p>
          ) : (
            peringatan.map((p) => (
              <Alert key={p.kode} variant="destructive">
                <AlertDescription>{p.pesan}</AlertDescription>
              </Alert>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              <h2 className="text-base font-semibold">Pratinjau layar TV</h2>
            </CardTitle>
            <CardDescription>
              Tampilan saat ini dalam rasio 16:9.
            </CardDescription>
          </div>
          <Button asChild>
            <a href="/tv" target="_blank" rel="noopener noreferrer">
              Buka layar TV
            </a>
          </Button>
        </CardHeader>
        <CardContent>
          <iframe
            src="/tv?pratinjau=1"
            title="Pratinjau layar TV"
            className="aspect-video w-full rounded-lg border bg-black"
          />
        </CardContent>
      </Card>
    </div>
  )
}
