'use client'

import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  Search,
  Users,
  Video,
} from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import type { KajianPublikItem, TvAcaraDaftar } from '#/lib/kajian/publik'
import {
  KATEGORI_KAJIAN,
  LABEL_KATEGORI_KAJIAN,
  type KategoriKajian,
} from '#/lib/kajian/skema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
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
import { Textarea } from '@/components/ui/textarea'

export function KajianAcaraPublikView({
  namaMasjid,
  masjidSlug,
  berandaHref,
  kajian,
  acara,
}: {
  namaMasjid: string
  masjidSlug: string
  berandaHref: string
  kajian: KajianPublikItem[]
  acara: TvAcaraDaftar[]
}) {
  const [cari, setCari] = useState('')
  const [filterKat, setFilterKat] = useState<string>('semua')

  const [acaraAktif, setAcaraAktif] = useState<TvAcaraDaftar | null>(null)
  const [nama, setNama] = useState('')
  const [kontak, setKontak] = useState('')
  const [jumlahOrang, setJumlahOrang] = useState('1')
  const [catatan, setCatatan] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)
  const [suksesKode, setSuksesKode] = useState<{
    kodeDaftar: string
    acaraJudul: string
  } | null>(null)

  const kajianTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return kajian.filter((k) => {
      if (filterKat !== 'semua' && k.kategori !== filterKat) return false
      if (!q) return true
      return (
        k.judul.toLowerCase().includes(q) ||
        k.pemateri.toLowerCase().includes(q) ||
        (k.ringkasan?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [kajian, cari, filterKat])

  function bukaDaftar(a: TvAcaraDaftar) {
    setAcaraAktif(a)
    setNama('')
    setKontak('')
    setJumlahOrang('1')
    setCatatan('')
    setGalat(null)
    setSuksesKode(null)
  }

  async function kirimDaftar(e: React.FormEvent) {
    e.preventDefault()
    if (!acaraAktif) return
    setMengirim(true)
    setGalat(null)
    try {
      const res = await fetch('/api/publik/acara/daftar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masjidSlug,
          acaraId: acaraAktif.id,
          nama,
          kontak: kontak || null,
          jumlahOrang: Number(jumlahOrang) || 1,
          catatan: catatan || null,
        }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        kodeDaftar?: string
        error?: string
      }
      if (!res.ok || !json.ok || !json.kodeDaftar) {
        setGalat(json.error ?? 'Pendaftaran belum berhasil')
        return
      }
      setSuksesKode({
        kodeDaftar: json.kodeDaftar,
        acaraJudul: acaraAktif.judul,
      })
    } catch {
      setGalat('Gagal terhubung ke server. Silakan coba lagi.')
    } finally {
      setMengirim(false)
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <LogoSiMasjid size={34} />
            <div className="min-w-0">
              <p className="truncate font-serif text-lg font-bold">
                {namaMasjid}
              </p>
              <p className="text-xs text-sidebar-muted">
                Arsip Kajian &amp; Pendaftaran Kegiatan
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            className="min-h-10 border-sidebar-border bg-sidebar-hover text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
          >
            <Link href={berandaHref}>
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Kembali ke Beranda</span>
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6">
        {/* Bagian 1: Pendaftaran Kegiatan Jamaah */}
        {acara.length > 0 && (
          <section aria-labelledby="judul-pendaftaran-acara" className="grid gap-4">
            <h1
              id="judul-pendaftaran-acara"
              className="flex items-center gap-2 font-serif text-2xl font-bold text-foreground"
            >
              <Calendar className="size-5 text-primary" aria-hidden="true" />
              <span>Pendaftaran Kegiatan Jamaah</span>
            </h1>

            <div className="grid gap-4 md:grid-cols-2">
              {acara.map((a) => {
                const penuh = a.sisaKuota !== null && a.sisaKuota <= 0
                const bisaDaftar = a.status === 'buka' && !penuh
                return (
                  <Card key={a.id} className="border-primary/30">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant={bisaDaftar ? 'secondary' : 'outline'}>
                          {penuh
                            ? 'Kuota Penuh'
                            : a.status === 'buka'
                              ? 'Pendaftaran Dibuka'
                              : 'Ditutup'}
                        </Badge>
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {a.terdaftar}
                          {a.kuota ? ` / ${a.kuota}` : ''} terdaftar
                        </span>
                      </div>
                      <CardTitle className="pt-1 font-serif text-lg">
                        {a.judul}
                      </CardTitle>
                      {a.deskripsi && (
                        <CardDescription>{a.deskripsi}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="grid gap-3">
                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="size-3.5" aria-hidden="true" />
                          <span>
                            {formatTanggalPanjang(a.tanggal)} · {a.waktuTeks}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          <span>{a.lokasi}</span>
                        </p>
                        {a.sisaKuota !== null && (
                          <p className="flex items-center gap-1.5 font-medium text-primary">
                            <Users className="size-3.5" aria-hidden="true" />
                            <span>Sisa kuota: {a.sisaKuota} jamaah</span>
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        className="min-h-11 w-full"
                        disabled={!bisaDaftar}
                        onClick={() => bukaDaftar(a)}
                      >
                        {bisaDaftar ? 'Daftar Sekarang' : 'Pendaftaran Ditutup'}
                      </Button>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )}

        {/* Bagian 2: Arsip Kajian & Materi */}
        <section aria-labelledby="judul-arsip-kajian" className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="judul-arsip-kajian"
                className="flex items-center gap-2 font-serif text-2xl font-bold text-foreground"
              >
                <BookOpen className="size-5 text-primary" aria-hidden="true" />
                <span>Arsip Kajian &amp; Materi</span>
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Simak kembali rekaman kajian YouTube dan ringkasan materi masjid.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari judul atau pemateri…"
                aria-label="Cari arsip kajian"
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={filterKat === 'semua' ? 'default' : 'outline'}
              onClick={() => setFilterKat('semua')}
            >
              Semua ({kajian.length})
            </Button>
            {KATEGORI_KAJIAN.map((kat: KategoriKajian) => (
              <Button
                key={kat}
                type="button"
                size="sm"
                variant={filterKat === kat ? 'default' : 'outline'}
                onClick={() => setFilterKat(kat)}
              >
                {LABEL_KATEGORI_KAJIAN[kat]}
              </Button>
            ))}
          </div>

          {kajianTersaring.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                {kajian.length === 0
                  ? 'Belum ada arsip kajian yang dipublikasikan.'
                  : 'Tidak ada kajian yang cocok dengan pencarian Anda.'}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {kajianTersaring.map((k) => (
                <Card key={k.id} className="overflow-hidden">
                  {k.videoId && (
                    <a
                      href={
                        k.youtubeUrl ??
                        `https://www.youtube.com/watch?v=${k.videoId}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-video w-full overflow-hidden bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://i.ytimg.com/vi/${k.videoId}/hqdefault.jpg`}
                        alt={k.judul}
                        className="size-full object-cover transition-transform hover:scale-105"
                      />
                    </a>
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {LABEL_KATEGORI_KAJIAN[k.kategori]}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatTanggalPanjang(k.tanggal)}
                      </span>
                    </div>
                    <CardTitle className="font-serif text-lg">
                      {k.judul}
                    </CardTitle>
                    <CardDescription>{k.pemateri}</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    {k.ringkasan && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {k.ringkasan}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {k.youtubeUrl && (
                        <Button asChild size="sm" variant="default">
                          <a
                            href={k.youtubeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Video className="size-4" aria-hidden="true" />
                            <span>Tonton di YouTube</span>
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </Button>
                      )}
                      {k.materiUrl && (
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={k.materiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            <span>Unduh Materi</span>
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Dialog Pendaftaran Acara */}
      <Dialog
        open={acaraAktif !== null}
        onOpenChange={(open) => {
          if (!open) setAcaraAktif(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {suksesKode ? 'Pendaftaran Berhasil!' : acaraAktif?.judul}
            </DialogTitle>
            <DialogDescription>
              {suksesKode
                ? 'Simpan kode pendaftaran berikut untuk ditunjukkan saat registrasi di masjid.'
                : acaraAktif
                  ? `${formatTanggalPanjang(acaraAktif.tanggal)} · ${acaraAktif.waktuTeks} · ${acaraAktif.lokasi}`
                  : ''}
            </DialogDescription>
          </DialogHeader>

          {suksesKode ? (
            <div className="grid gap-4 py-2 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>
              <div className="rounded-xl border border-primary/30 bg-muted/50 p-4">
                <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Kode Registrasi Anda
                </p>
                <p className="mt-1 font-mono text-3xl font-bold tracking-widest text-primary">
                  {suksesKode.kodeDaftar}
                </p>
              </div>
              <Button
                type="button"
                className="min-h-11 w-full"
                onClick={() => setAcaraAktif(null)}
              >
                Selesai
              </Button>
            </div>
          ) : (
            <form onSubmit={kirimDaftar} className="grid gap-3.5">
              {galat && (
                <Alert variant="destructive" role="alert">
                  <AlertDescription>{galat}</AlertDescription>
                </Alert>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="rsvp-nama">Nama lengkap</Label>
                <Input
                  id="rsvp-nama"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama peserta"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="rsvp-kontak">No. WA (opsional)</Label>
                  <Input
                    id="rsvp-kontak"
                    value={kontak}
                    onChange={(e) => setKontak(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="rsvp-jml">Jumlah orang</Label>
                  <Input
                    id="rsvp-jml"
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={jumlahOrang}
                    onChange={(e) => setJumlahOrang(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rsvp-cat">Catatan (opsional)</Label>
                <Textarea
                  id="rsvp-cat"
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAcaraAktif(null)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={mengirim}>
                  {mengirim ? 'Mendaftarkan…' : 'Konfirmasi Daftar'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
