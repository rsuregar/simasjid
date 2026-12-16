'use client'

import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { TombolSalinWa } from '#/components/admin/TombolSalinWa'
import { formatPesanWaAcara } from '#/lib/admin/pesan-wa'
import type { DataHalamanKajianAdmin } from '#/lib/kajian/baca'
import {
  KATEGORI_KAJIAN,
  LABEL_KATEGORI_KAJIAN,
  LABEL_STATUS_ACARA,
  STATUS_ACARA,
  type KategoriKajian,
  type StatusAcara,
} from '#/lib/kajian/skema'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  hapusKajianArsipAction,
  simpanAcaraDaftarAction,
  simpanKajianArsipAction,
  ubahStatusPesertaAcaraAction,
} from './actions'

export function KajianAdminClient({ data }: { data: DataHalamanKajianAdmin }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)
  const [galatDialog, setGalatDialog] = useState<string | null>(null)

  // Modal Arsip Kajian
  const [bukaKajian, setBukaKajian] = useState(false)
  const [kId, setKId] = useState<number | undefined>(undefined)
  const [kJudul, setKJudul] = useState('')
  const [kPemateri, setKPemateri] = useState('')
  const [kKategori, setKKategori] = useState<KategoriKajian>('umum')
  const [kTanggal, setKTanggal] = useState(data.hariIni)
  const [kRingkasan, setKRingkasan] = useState('')
  const [kYoutube, setKYoutube] = useState('')
  const [kMateri, setKMateri] = useState('')
  const [kPublik, setKPublik] = useState(true)

  // Modal Pendaftaran Acara
  const [bukaAcara, setBukaAcara] = useState(false)
  const [aId, setAId] = useState<number | undefined>(undefined)
  const [aJudul, setAJudul] = useState('')
  const [aDeskripsi, setADeskripsi] = useState('')
  const [aTanggal, setATanggal] = useState(data.hariIni)
  const [aWaktu, setAWaktu] = useState('08.00 – 11.30 WITA')
  const [aLokasi, setALokasi] = useState('Ruang Utama Masjid')
  const [aKuota, setAKuota] = useState('100')
  const [aStatus, setAStatus] = useState<StatusAcara>('buka')
  const [aTv, setATv] = useState(true)

  const urlPublikKajian =
    data.masjidSlug === 'masjid-utama'
      ? '/kajian'
      : `/m/${data.masjidSlug}/kajian`

  function sukses(pesan: string) {
    setPesanGalat(null)
    setPesanStatus(pesan)
    setGalatDialog(null)
    router.refresh()
  }

  function gagal(pesan: string) {
    setPesanStatus(null)
    setPesanGalat(pesan)
  }

  function bukaModalKajian(item?: DataHalamanKajianAdmin['kajian'][number]) {
    setGalatDialog(null)
    if (item) {
      setKId(item.id)
      setKJudul(item.judul)
      setKPemateri(item.pemateri)
      setKKategori(item.kategori)
      setKTanggal(item.tanggal)
      setKRingkasan(item.ringkasan ?? '')
      setKYoutube(item.youtubeUrl ?? '')
      setKMateri(item.materiUrl ?? '')
      setKPublik(item.tampilPublik)
    } else {
      setKId(undefined)
      setKJudul('')
      setKPemateri('')
      setKKategori('umum')
      setKTanggal(data.hariIni)
      setKRingkasan('')
      setKYoutube('')
      setKMateri('')
      setKPublik(true)
    }
    setBukaKajian(true)
  }

  function bukaModalAcara(item?: DataHalamanKajianAdmin['acara'][number]) {
    setGalatDialog(null)
    if (item) {
      setAId(item.id)
      setAJudul(item.judul)
      setADeskripsi(item.deskripsi ?? '')
      setATanggal(item.tanggal)
      setAWaktu(item.waktuTeks)
      setALokasi(item.lokasi)
      setAKuota(item.kuota !== null ? String(item.kuota) : '')
      setAStatus(item.status)
      setATv(item.tampilDiTv)
    } else {
      setAId(undefined)
      setAJudul('')
      setADeskripsi('')
      setATanggal(data.hariIni)
      setAWaktu('08.00 – 11.30 WITA')
      setALokasi('Ruang Utama Masjid')
      setAKuota('100')
      setAStatus('buka')
      setATv(true)
    }
    setBukaAcara(true)
  }

  function kirimKajian(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanKajianArsipAction({
        id: kId,
        judul: kJudul,
        pemateri: kPemateri,
        kategori: kKategori,
        tanggal: kTanggal,
        ringkasan: kRingkasan || null,
        youtubeUrl: kYoutube || null,
        materiUrl: kMateri || null,
        tampilPublik: kPublik,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaKajian(false)
      sukses('Arsip kajian berhasil disimpan.')
    })
  }

  function kirimAcara(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanAcaraDaftarAction({
        id: aId,
        judul: aJudul,
        deskripsi: aDeskripsi || null,
        tanggal: aTanggal,
        waktuTeks: aWaktu,
        lokasi: aLokasi,
        kuota: aKuota.trim() === '' ? null : Number(aKuota),
        status: aStatus,
        tampilDiTv: aTv,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaAcara(false)
      sukses('Pendaftaran acara berhasil disimpan.')
    })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Kajian &amp; Pendaftaran Acara
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dokumentasikan rekaman YouTube &amp; materi kajian, serta buka
            pendaftaran (RSVP) kegiatan jamaah dengan batasan kuota otomatis.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
          <Button
            asChild
            variant="outline"
            className="min-h-11 flex-1 sm:flex-none"
          >
            <a href={urlPublikKajian} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" aria-hidden="true" />
              <span>Halaman Publik</span>
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="min-h-11 flex-1 sm:flex-none"
          >
            <a href="/admin/kajian/ekspor">
              <Download className="size-4" aria-hidden="true" />
              <span>CSV Peserta</span>
            </a>
          </Button>
        </div>
      </div>

      {pesanStatus && (
        <Alert role="status">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <AlertDescription>{pesanStatus}</AlertDescription>
        </Alert>
      )}
      {pesanGalat && (
        <Alert variant="destructive" role="alert">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>{pesanGalat}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="kajian" className="grid min-w-0 gap-5">
        <TabsList className="w-full max-w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="kajian" className="shrink-0 gap-1.5">
            <BookOpen className="size-4" aria-hidden="true" />
            <span>Arsip Kajian ({data.kajian.length})</span>
          </TabsTrigger>
          <TabsTrigger value="acara" className="shrink-0 gap-1.5">
            <Calendar className="size-4" aria-hidden="true" />
            <span>Acara RSVP ({data.acara.length})</span>
          </TabsTrigger>
          <TabsTrigger value="peserta" className="shrink-0 gap-1.5">
            <Users className="size-4" aria-hidden="true" />
            <span>Peserta ({data.peserta.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Arsip Kajian */}
        <TabsContent value="kajian" className="grid min-w-0 gap-4">
          <div className="flex justify-end">
            <Button
              type="button"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => bukaModalKajian()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah arsip kajian</span>
            </Button>
          </div>
          {data.kajian.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada arsip kajian tercatat.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {data.kajian.map((k) => (
                <Card key={k.id}>
                  <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">
                          {LABEL_KATEGORI_KAJIAN[k.kategori]}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {k.tanggal}
                        </span>
                        <Badge variant={k.tampilPublik ? 'secondary' : 'outline'}>
                          {k.tampilPublik ? 'Publik' : 'Draft'}
                        </Badge>
                      </div>
                      <p className="font-semibold text-foreground">{k.judul}</p>
                      <p className="text-sm text-muted-foreground">
                        {k.pemateri}
                      </p>
                      {k.ringkasan && (
                        <p className="text-xs text-muted-foreground">
                          {k.ringkasan}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-9"
                        onClick={() => bukaModalKajian(k)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="min-h-9 text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await hapusKajianArsipAction(k.id)
                            if (!res.ok) return gagal(res.error)
                            sukses('Arsip kajian dihapus.')
                          })
                        }}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Pendaftaran Acara */}
        <TabsContent value="acara" className="grid min-w-0 gap-4">
          <div className="flex justify-end">
            <Button
              type="button"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => bukaModalAcara()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Buka pendaftaran acara</span>
            </Button>
          </div>
          {data.acara.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada pendaftaran acara. Buat acara seperti Tabligh Akbar,
                Dauroh, atau Donor Darah masjid.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {data.acara.map((a) => (
                <Card key={a.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <CardTitle className="text-base">{a.judul}</CardTitle>
                          <Badge
                            variant={
                              a.status === 'buka' ? 'secondary' : 'outline'
                            }
                          >
                            {LABEL_STATUS_ACARA[a.status]}
                          </Badge>
                          {a.tampilDiTv && <Badge variant="outline">Slide TV</Badge>}
                        </div>
                        <CardDescription>
                          {a.tanggal} · {a.waktuTeks} · {a.lokasi}
                        </CardDescription>
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <TombolSalinWa
                          teks={formatPesanWaAcara({
                            judul: a.judul,
                            deskripsi: a.deskripsi,
                            tanggal: a.tanggal,
                            waktuTeks: a.waktuTeks,
                            lokasi: a.lokasi,
                            kuota: a.kuota,
                            terdaftar: a.terdaftar,
                          })}
                          label="Salin Undangan WA"
                          className="min-h-9"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="min-h-9"
                          onClick={() => bukaModalAcara(a)}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          <span>Ubah</span>
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    Terdaftar: <strong className="text-foreground">{a.terdaftar}</strong>
                    {a.kuota ? ` / ${a.kuota} kuota` : ' (kuota bebas)'} · Hadir:{' '}
                    <strong className="text-foreground">{a.hadir}</strong>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Tab 3: Peserta & Check-in */}
        <TabsContent value="peserta" className="grid min-w-0 gap-3">
          {data.peserta.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada jamaah yang mendaftar acara.
              </CardContent>
            </Card>
          ) : (
            data.peserta.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-bold">
                        {p.kodeDaftar}
                      </span>
                      <span className="font-semibold text-foreground">
                        {p.nama} ({p.jumlahOrang} org)
                      </span>
                      <Badge
                        variant={
                          p.status === 'hadir'
                            ? 'secondary'
                            : p.status === 'batal'
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        {p.status === 'hadir'
                          ? 'Hadir'
                          : p.status === 'batal'
                            ? 'Batal'
                            : 'Terdaftar'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {p.acaraJudul}
                      {p.kontak ? ` · ${p.kontak}` : ''}
                      {p.catatan ? ` · ${p.catatan}` : ''}
                    </p>
                  </div>
                  {p.status !== 'batal' && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.status !== 'hadir' && (
                        <Button
                          type="button"
                          size="sm"
                          className="min-h-9"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await ubahStatusPesertaAcaraAction(
                                p.id,
                                'hadir',
                              )
                              if (!res.ok) return gagal(res.error)
                              sukses(`${p.nama} ditandai hadir.`)
                            })
                          }}
                        >
                          Check-in Hadir
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="min-h-9 text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await ubahStatusPesertaAcaraAction(
                              p.id,
                              'batal',
                            )
                            if (!res.ok) return gagal(res.error)
                            sukses(`Pendaftaran ${p.nama} dibatalkan.`)
                          })
                        }}
                      >
                        Batalkan
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Kajian */}
      <Dialog open={bukaKajian} onOpenChange={setBukaKajian}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {kId ? 'Ubah Arsip Kajian' : 'Tambah Arsip Kajian'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimKajian} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="kj-judul">Judul kajian</Label>
              <Input
                id="kj-judul"
                required
                value={kJudul}
                onChange={(e) => setKJudul(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kj-pemateri">Pemateri / Ustadz</Label>
                <Input
                  id="kj-pemateri"
                  required
                  value={kPemateri}
                  onChange={(e) => setKPemateri(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Kategori</Label>
                <Select
                  value={kKategori}
                  onValueChange={(v) => setKKategori(v as KategoriKajian)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KATEGORI_KAJIAN.map((kat) => (
                      <SelectItem key={kat} value={kat}>
                        {LABEL_KATEGORI_KAJIAN[kat]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kj-tgl">Tanggal</Label>
                <Input
                  id="kj-tgl"
                  type="date"
                  required
                  value={kTanggal}
                  onChange={(e) => setKTanggal(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="kj-yt">Link YouTube (opsional)</Label>
                <Input
                  id="kj-yt"
                  type="url"
                  value={kYoutube}
                  onChange={(e) => setKYoutube(e.target.value)}
                  placeholder="https://youtu.be/..."
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kj-mat">Link Materi PDF / Slide (opsional)</Label>
              <Input
                id="kj-mat"
                type="url"
                value={kMateri}
                onChange={(e) => setKMateri(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kj-ring">Ringkasan kajian</Label>
              <Textarea
                id="kj-ring"
                rows={3}
                value={kRingkasan}
                onChange={(e) => setKRingkasan(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="kj-pub">Tampilkan di halaman publik</Label>
              <Switch
                id="kj-pub"
                checked={kPublik}
                onCheckedChange={setKPublik}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaKajian(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Acara */}
      <Dialog open={bukaAcara} onOpenChange={setBukaAcara}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {aId ? 'Ubah Pendaftaran Acara' : 'Buat Pendaftaran Acara'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimAcara} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="ac-judul">Nama acara</Label>
              <Input
                id="ac-judul"
                required
                value={aJudul}
                onChange={(e) => setAJudul(e.target.value)}
                placeholder="mis. Dauroh Fiqih Ramadan"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ac-desk">Deskripsi</Label>
              <Textarea
                id="ac-desk"
                rows={2}
                value={aDeskripsi}
                onChange={(e) => setADeskripsi(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="ac-tgl">Tanggal</Label>
                <Input
                  id="ac-tgl"
                  type="date"
                  required
                  value={aTanggal}
                  onChange={(e) => setATanggal(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ac-wkt">Waktu</Label>
                <Input
                  id="ac-wkt"
                  required
                  value={aWaktu}
                  onChange={(e) => setAWaktu(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="ac-lok">Lokasi</Label>
                <Input
                  id="ac-lok"
                  required
                  value={aLokasi}
                  onChange={(e) => setALokasi(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ac-kuota">Kuota (kosong = bebas)</Label>
                <Input
                  id="ac-kuota"
                  type="number"
                  min={1}
                  value={aKuota}
                  onChange={(e) => setAKuota(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select
                  value={aStatus}
                  onValueChange={(v) => setAStatus(v as StatusAcara)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_ACARA.map((st) => (
                      <SelectItem key={st} value={st}>
                        {LABEL_STATUS_ACARA[st]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label htmlFor="ac-tv" className="text-xs">
                  Tampilkan slide info di TV
                </Label>
                <Switch id="ac-tv" checked={aTv} onCheckedChange={setATv} />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaAcara(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan acara
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
