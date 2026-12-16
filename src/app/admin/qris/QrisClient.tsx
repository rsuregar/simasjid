'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { SkemaQris } from '#/lib/admin/skema-m2'
import { unggahGambar } from '#/lib/upload/gambar-klien'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { Switch } from '@/components/ui/switch'
import { simpanQrisAction } from '../actions-m2'
import { formatWaktuZona } from '../format'

export type QrisAwal = {
  qrisUrl: string | null
  qrisPenerima: string | null
  qrisAjakan: string | null
  qrisTampil: boolean
}

export type AuditQrisItem = {
  id: number
  qrisPenerima: string | null
  qrisTampil: boolean
  olehNama: string | null
  waktuIso: string
}

type FormQrisState = {
  qrisUrl: string
  qrisPenerima: string
  qrisAjakan: string
  qrisTampil: boolean
}

type GalatRingkasan = { id: string; pesan: string }

function buatFormQris(data: QrisAwal): FormQrisState {
  return {
    qrisUrl: data.qrisUrl ?? '',
    qrisPenerima: data.qrisPenerima ?? '',
    qrisAjakan: data.qrisAjakan ?? '',
    qrisTampil: data.qrisTampil,
  }
}

function kePayloadQris(f: FormQrisState) {
  return {
    qrisUrl: f.qrisUrl || null,
    qrisPenerima: f.qrisPenerima || null,
    qrisAjakan: f.qrisAjakan || null,
    qrisTampil: f.qrisTampil,
  }
}

function idKolomQris(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'qrisUrl') return 'qris-file'
  if (k === 'qrisPenerima') return 'qris-penerima'
  if (k === 'qrisAjakan') return 'qris-ajakan'
  return 'form-qris'
}

function periksaFormQris(f: FormQrisState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaQris.safeParse(kePayloadQris(f))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomQris(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

export function QrisClient({
  awal,
  auditAwal,
  zona,
}: {
  awal: QrisAwal
  auditAwal: AuditQrisItem[]
  zona: ZonaWaktu
}) {
  const router = useRouter()

  const [awalForm, setAwalForm] = useState<FormQrisState>(() =>
    buatFormQris(awal),
  )
  const [form, setForm] = useState<FormQrisState>(() => buatFormQris(awal))
  const audit = auditAwal

  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [mengunggah, setMengunggah] = useState(false)
  const [galatUpload, setGalatUpload] = useState<string | null>(null)
  const [menyimpan, setMenyimpan] = useState(false)
  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanRef = useRef<HTMLDivElement>(null)

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awalForm),
    [form, awalForm],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan pengaturan QRIS belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (failTick > 0) ringkasanRef.current?.focus()
  }, [failTick])

  function validasiKolom(id: string, nilai: FormQrisState) {
    const { kolom } = periksaFormQris(nilai)
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[id]) {
        salinan[id] = kolom[id]
      } else {
        delete salinan[id]
      }
      return salinan
    })
  }

  async function unggahBerkasQris(file: File) {
    setMengunggah(true)
    setGalatUpload(null)
    try {
      // Unggah berkas asli tanpa pemotongan atau kompresi agar kode QR tetap terbaca presisi.
      const url = await unggahGambar(file, 'qris', file.name)
      setForm((s) => ({ ...s, qrisUrl: url }))
      setGalatKolom((prev) => {
        const salinan = { ...prev }
        delete salinan['qris-file']
        return salinan
      })
    } catch (err) {
      setGalatUpload(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar QRIS',
      )
    } finally {
      setMengunggah(false)
    }
  }

  async function kirimQris(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpan || mengunggah) return

    const { kolom, ringkasan } = periksaFormQris(form)
    if (ringkasan.length > 0) {
      setGalatKolom(kolom)
      setRingkasanGalat(ringkasan)
      setStatusUmum('')
      setFailTick((n) => n + 1)
      return
    }

    setMenyimpan(true)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    try {
      const res = await simpanQrisAction(kePayloadQris(form))
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-qris', pesan: res.error }])
        setFailTick((n) => n + 1)
        return
      }

      const tersimpan: FormQrisState = {
        qrisUrl: res.masjid.qrisUrl ?? '',
        qrisPenerima: res.masjid.qrisPenerima ?? '',
        qrisAjakan: res.masjid.qrisAjakan ?? '',
        qrisTampil: res.masjid.qrisTampil,
      }
      setForm(tersimpan)
      setAwalForm(tersimpan)
      setStatusUmum('Pengaturan QRIS tersimpan')
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan QRIS'
      setRingkasanGalat([{ id: 'form-qris', pesan }])
      setFailTick((n) => n + 1)
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">QRIS infak</h1>
        <p className="text-sm text-muted-foreground">
          Unggah gambar QRIS asli masjid, atur nama penerima, dan kendalikan
          penayangannya di layar TV.
        </p>
      </div>

      <div role="status" aria-live="polite">
        {statusUmum && (
          <Alert>
            <AlertDescription>{statusUmum}</AlertDescription>
          </Alert>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Pengaturan QRIS masjid</h2>
          </CardTitle>
          <CardDescription>
            Gambar QRIS diunggah utuh tanpa pemotongan agar mudah dipindai
            jemaah.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-qris"
            onSubmit={kirimQris}
            noValidate
            className="grid gap-4"
          >
            {ringkasanGalat.length > 0 && (
              <Alert
                variant="destructive"
                ref={ringkasanRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertTitle>Periksa isian berikut</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {ringkasanGalat.map((g) => (
                      <li key={g.id}>
                        {g.id === 'form-qris' ? (
                          g.pesan
                        ) : (
                          <a href={`#${g.id}`} className="underline">
                            {g.pesan}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="qris-file">Gambar QRIS</Label>
              <Input
                id="qris-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="min-h-11 py-2"
                aria-invalid={Boolean(galatKolom['qris-file'] || galatUpload)}
                aria-describedby={
                  galatKolom['qris-file'] ? 'qris-file-galat' : undefined
                }
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void unggahBerkasQris(file)
                }}
              />
              <p className="text-xs text-muted-foreground">
                Format PNG, JPEG, atau WebP (maksimal 2 MB). Tidak dikompresi
                ulang di peramban.
              </p>
              {mengunggah && (
                <p role="status" className="text-xs font-medium">
                  Mengunggah gambar QRIS…
                </p>
              )}
              {(galatUpload || galatKolom['qris-file']) && (
                <p id="qris-file-galat" className="text-xs text-destructive">
                  {galatUpload || galatKolom['qris-file']}
                </p>
              )}

              {form.qrisUrl && (
                <div className="grid gap-3 pt-2 sm:max-w-xs">
                  <div className="rounded-lg border bg-white p-4 shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.qrisUrl}
                      alt={
                        form.qrisPenerima
                          ? `Kode QRIS ${form.qrisPenerima}`
                          : 'Pratinjau kode QRIS masjid'
                      }
                      className="mx-auto max-h-64 w-full object-contain"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={() =>
                      setForm((s) => ({
                        ...s,
                        qrisUrl: '',
                        qrisTampil: false,
                      }))
                    }
                  >
                    Hapus gambar QRIS
                  </Button>
                </div>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="qris-penerima">Nama penerima QRIS</Label>
              <Input
                id="qris-penerima"
                className="min-h-11"
                maxLength={120}
                placeholder="Contoh: DKM Masjid Al Akhyar"
                value={form.qrisPenerima}
                aria-invalid={Boolean(galatKolom['qris-penerima'])}
                aria-describedby={
                  galatKolom['qris-penerima']
                    ? 'qris-penerima-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setForm((s) => ({ ...s, qrisPenerima: val }))
                }}
                onBlur={() => validasiKolom('qris-penerima', form)}
              />
              {galatKolom['qris-penerima'] && (
                <p
                  id="qris-penerima-galat"
                  className="text-xs text-destructive"
                >
                  {galatKolom['qris-penerima']}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="qris-ajakan">Kalimat ajakan (opsional)</Label>
              <Input
                id="qris-ajakan"
                className="min-h-11"
                maxLength={160}
                placeholder="Contoh: Pindai QRIS untuk infak dan sedekah operasional masjid"
                value={form.qrisAjakan}
                aria-invalid={Boolean(galatKolom['qris-ajakan'])}
                aria-describedby={
                  galatKolom['qris-ajakan'] ? 'qris-ajakan-galat' : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setForm((s) => ({ ...s, qrisAjakan: val }))
                }}
                onBlur={() => validasiKolom('qris-ajakan', form)}
              />
              {galatKolom['qris-ajakan'] && (
                <p id="qris-ajakan-galat" className="text-xs text-destructive">
                  {galatKolom['qris-ajakan']}
                </p>
              )}
            </div>

            <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border p-3">
              <div className="grid gap-0.5">
                <Label htmlFor="qris-tampil">Tampilkan QRIS di TV</Label>
                <span className="text-xs text-muted-foreground">
                  Memerlukan gambar QRIS dan nama penerima yang terisi.
                </span>
              </div>
              <Switch
                id="qris-tampil"
                checked={form.qrisTampil}
                onCheckedChange={(checked) => {
                  const next = { ...form, qrisTampil: checked }
                  setForm(next)
                  validasiKolom('qris-file', next)
                  validasiKolom('qris-penerima', next)
                }}
              />
            </div>

            <div>
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpan}
              >
                {menyimpan ? 'Menyimpan…' : 'Simpan QRIS'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Riwayat perubahan QRIS</h2>
          </CardTitle>
          <CardDescription>
            Lima catatan pembaruan terakhir untuk transparansi bendahara.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {audit.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada riwayat perubahan QRIS.
            </p>
          ) : (
            <div className="grid gap-3">
              {audit.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="grid gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {item.qrisPenerima || 'Penerima belum diisi'}
                      </span>
                      <Badge
                        variant={item.qrisTampil ? 'default' : 'secondary'}
                      >
                        {item.qrisTampil ? 'Ditampilkan' : 'Disembunyikan'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Diubah oleh {item.olehNama || 'Pengurus'}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatWaktuZona(item.waktuIso, zona)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
