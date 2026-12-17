'use client'

import { AlertTriangle, Download, Upload } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function BackupRestoreCard({ namaMasjid }: { namaMasjid: string }) {
  const router = useRouter()
  const [berkasJson, setBerkasJson] = useState<{
    nama: string
    isi: unknown
  } | null>(null)
  const [konfirmasiTerbuka, setKonfirmasiTerbuka] = useState(false)
  const [memulihkan, setMemulihkan] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  async function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    setGalat(null)
    setStatus(null)
    if (!file) return
    try {
      const teks = await file.text()
      const parsed = JSON.parse(teks) as {
        versi?: number
        masjid?: { nama?: string }
      }
      if (!parsed || parsed.versi !== 1 || !parsed.masjid) {
        setGalat('Berkas bukan backup SiMasjid versi 1 yang valid.')
        return
      }
      setBerkasJson({ nama: file.name, isi: parsed })
      setKonfirmasiTerbuka(true)
    } catch {
      setGalat('Gagal membaca berkas JSON backup.')
    }
  }

  async function jalankanRestore() {
    if (!berkasJson || memulihkan) return
    setMemulihkan(true)
    setGalat(null)
    try {
      const res = await fetch('/api/admin/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(berkasJson.isi),
      })
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        error?: string
        dipulihkan?: Record<string, number>
      }
      if (!res.ok || !data.ok) {
        setGalat(data.error ?? 'Gagal memulihkan data backup.')
        setKonfirmasiTerbuka(false)
        return
      }
      const totalBaris = Object.values(data.dipulihkan ?? {}).reduce(
        (acc, n) => acc + n,
        0,
      )
      setStatus(
        `Backup "${berkasJson.nama}" berhasil dipulihkan (${totalBaris} baris data operasional).`,
      )
      setKonfirmasiTerbuka(false)
      setBerkasJson(null)
      router.refresh()
    } catch {
      setGalat('Terjadi gangguan jaringan saat memulihkan backup.')
      setKonfirmasiTerbuka(false)
    } finally {
      setMemulihkan(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          Backup &amp; Restore Data Masjid
        </CardTitle>
        <CardDescription>
          Unduh salinan penuh data operasional {namaMasjid} dalam format JSON
          untuk cadangan berkala atau migrasi antara Cloud dan SiMasjid Desktop.
          Akun login pengurus tidak ikut ditimpa saat pemulihan.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {galat && (
          <Alert variant="destructive">
            <AlertDescription>{galat}</AlertDescription>
          </Alert>
        )}
        {status && (
          <Alert>
            <AlertDescription>{status}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <Button asChild className="min-h-11">
            <a href="/api/admin/backup" download>
              <Download className="size-4" aria-hidden="true" />
              <span>Unduh Backup (.json)</span>
            </a>
          </Button>

          <div className="grid gap-1.5">
            <Label htmlFor="input-restore-json" className="text-xs">
              Pulihkan dari berkas backup (.json)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="input-restore-json"
                type="file"
                accept="application/json,.json"
                onChange={(e) => void pilihBerkas(e)}
                className="max-w-xs"
              />
            </div>
          </div>
        </div>
      </CardContent>

      <Dialog open={konfirmasiTerbuka} onOpenChange={setKonfirmasiTerbuka}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle
                className="size-5 text-destructive"
                aria-hidden="true"
              />
              <span>Konfirmasi Pemulihan Backup</span>
            </DialogTitle>
            <DialogDescription>
              Memulihkan berkas <strong>{berkasJson?.nama}</strong> akan
              mengganti seluruh data operasional masjid{' '}
              <strong>{namaMasjid}</strong> (pengaturan, kas, agenda, tayangan,
              petugas, inventaris, ZISWAF, donasi, kajian) secara atomik.
              Disarankan mengunduh backup kondisi sekarang terlebih dahulu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={memulihkan}
              onClick={() => setKonfirmasiTerbuka(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={memulihkan}
              onClick={() => void jalankanRestore()}
            >
              <Upload className="size-4" aria-hidden="true" />
              <span>{memulihkan ? 'Memulihkan…' : 'Ya, Pulihkan Data'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
