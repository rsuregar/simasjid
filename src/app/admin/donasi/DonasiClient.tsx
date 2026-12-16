'use client'

import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Tv,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { TombolSalinWa } from '#/components/admin/TombolSalinWa'
import { formatPesanWaDonasi } from '#/lib/admin/pesan-wa'
import type {
  DataHalamanDonasi,
  ProgramDonasiAdminView,
} from '#/lib/donasi/baca'
import {
  LABEL_MODE_HITUNG_DONASI,
  LABEL_STATUS_DONASI,
  MODE_HITUNG_DONASI,
  STATUS_DONASI,
  type ModeHitungDonasi,
  type StatusDonasi,
} from '#/lib/donasi/skema'
import { formatRupiah } from '#/lib/kas/format'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  arsipkanProgramDonasiAction,
  aturTampilDonasiAction,
  simpanProgramDonasiAction,
} from './actions'

type FormDonasiState = {
  id?: number
  judul: string
  deskripsi: string
  targetRp: string
  danaAwalRp: string
  kasPosId: string
  modeHitung: ModeHitungDonasi
  qrisUrl: string
  qrisPenerima: string
  qrisAjakan: string
  mulaiTanggal: string
  targetTanggal: string
  status: StatusDonasi
  tampilDiTv: boolean
  sorotTv: boolean
  urutan: string
}

function formKosong(hariIni: string, urutan: number): FormDonasiState {
  return {
    judul: '',
    deskripsi: '',
    targetRp: '50000000',
    danaAwalRp: '0',
    kasPosId: 'manual',
    modeHitung: 'total_masuk',
    qrisUrl: '',
    qrisPenerima: '',
    qrisAjakan: '',
    mulaiTanggal: hariIni,
    targetTanggal: '',
    status: 'aktif',
    tampilDiTv: true,
    sorotTv: false,
    urutan: String(urutan),
  }
}

function dariProgram(p: ProgramDonasiAdminView): FormDonasiState {
  return {
    id: p.id,
    judul: p.judul,
    deskripsi: p.deskripsi ?? '',
    targetRp: String(p.targetRp),
    danaAwalRp: String(p.danaAwalRp),
    kasPosId: p.kasPosId ? String(p.kasPosId) : 'manual',
    modeHitung: p.modeHitung,
    qrisUrl: p.qrisUrl ?? '',
    qrisPenerima: p.qrisPenerima ?? '',
    qrisAjakan: p.qrisAjakan ?? '',
    mulaiTanggal: p.mulaiTanggal,
    targetTanggal: p.targetTanggal ?? '',
    status: p.status,
    tampilDiTv: p.tampilDiTv,
    sorotTv: p.sorotTv,
    urutan: String(p.urutan),
  }
}

export function DonasiClient({
  data,
  bisaKelola,
}: {
  data: DataHalamanDonasi
  bisaKelola: boolean
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)

  const [bukaForm, setBukaForm] = useState(false)
  const [form, setForm] = useState<FormDonasiState>(() =>
    formKosong(data.hariIni, data.program.length),
  )
  const [unggahQris, setUnggahQris] = useState(false)
  const [galatDialog, setGalatDialog] = useState<string | null>(null)

  const programAktif = data.program.filter((p) => p.status !== 'arsip')
  const programArsip = data.program.filter((p) => p.status === 'arsip')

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

  function bukaTambah() {
    setGalatDialog(null)
    setForm(formKosong(data.hariIni, programAktif.length))
    setBukaForm(true)
  }

  function bukaEdit(p: ProgramDonasiAdminView) {
    setGalatDialog(null)
    setForm(dariProgram(p))
    setBukaForm(true)
  }

  async function unggahGambarQris(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUnggahQris(true)
    setGalatDialog(null)
    try {
      const fd = new FormData()
      fd.set('kategori', 'qris')
      fd.set('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = (await res.json()) as {
        ok?: boolean
        url?: string
        error?: string
      }
      if (!res.ok || !json.ok || !json.url) {
        setGalatDialog(json.error ?? 'Gagal mengunggah gambar QRIS')
        return
      }
      setForm((s) => ({ ...s, qrisUrl: json.url! }))
    } catch {
      setGalatDialog('Gagal mengunggah gambar QRIS')
    } finally {
      setUnggahQris(false)
      e.target.value = ''
    }
  }

  function kirimSimpan(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanProgramDonasiAction({
        id: form.id,
        judul: form.judul,
        deskripsi: form.deskripsi || null,
        targetRp: Number(form.targetRp) || 0,
        danaAwalRp: Number(form.danaAwalRp) || 0,
        kasPosId: form.kasPosId === 'manual' ? null : Number(form.kasPosId),
        modeHitung: form.modeHitung,
        qrisUrl: form.qrisUrl || null,
        qrisPenerima: form.qrisPenerima || null,
        qrisAjakan: form.qrisAjakan || null,
        mulaiTanggal: form.mulaiTanggal,
        targetTanggal: form.targetTanggal || null,
        status: form.status,
        tampilDiTv: form.tampilDiTv,
        sorotTv: form.sorotTv,
        urutan: Number(form.urutan) || 0,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaForm(false)
      sukses(
        form.id
          ? 'Program donasi diperbarui.'
          : 'Program donasi baru berhasil dibuat.',
      )
    })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Program Donasi &amp; Pembangunan
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tampilkan target penggalangan dana di layar TV &amp; portal jamaah.
            Tautkan ke Pos Kas agar progres otomatis bertambah setiap bendahara
            mencatat pemasukan.
          </p>
        </div>
        {bisaKelola && (
          <Button
            type="button"
            className="min-h-11 w-full sm:w-auto sm:shrink-0"
            onClick={bukaTambah}
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Buat program</span>
          </Button>
        )}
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

      {programAktif.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Target
              className="size-10 text-muted-foreground/60"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-foreground">
                Belum ada program donasi aktif
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Buat program (mis. Renovasi Tempat Wudhu, Pengadaan AC, atau
                Wakaf Karpet) lalu tautkan ke Pos Kas.
              </p>
            </div>
            {bisaKelola && (
              <Button
                type="button"
                className="min-h-11"
                onClick={bukaTambah}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Buat program pertama</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid min-w-0 gap-4">
          {programAktif.map((p) => (
            <Card key={p.id} className="min-w-0">
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-lg">{p.judul}</CardTitle>
                      <Badge
                        variant={
                          p.status === 'tercapai' ? 'secondary' : 'outline'
                        }
                      >
                        {LABEL_STATUS_DONASI[p.status]}
                      </Badge>
                      {p.kasPosNama && (
                        <Badge variant="outline">Pos: {p.kasPosNama}</Badge>
                      )}
                    </div>
                    {p.deskripsi && (
                      <CardDescription>{p.deskripsi}</CardDescription>
                    )}
                  </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <TombolSalinWa
                        teks={formatPesanWaDonasi(p)}
                        label="Salin WA"
                        className="min-h-9"
                      />
                      {bisaKelola && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="min-h-9"
                            onClick={() => bukaEdit(p)}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            <span>Ubah</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-9 text-muted-foreground hover:text-destructive"
                            disabled={isPending}
                            onClick={() => {
                              startTransition(async () => {
                                const res = await arsipkanProgramDonasiAction(
                                  p.id,
                                )
                                if (!res.ok) return gagal(res.error)
                                sukses(`Program "${p.judul}" diarsipkan.`)
                              })
                            }}
                          >
                            <Archive className="size-3.5" aria-hidden="true" />
                            <span>Arsipkan</span>
                          </Button>
                        </>
                      )}
                    </div>
                </div>
              </CardHeader>

              <CardContent className="grid min-w-0 gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-xl font-bold text-foreground tabular-nums">
                      {formatRupiah(p.terkumpulRp)}{' '}
                      <span className="text-sm font-normal text-muted-foreground">
                        / {formatRupiah(p.targetRp)}
                      </span>
                    </span>
                    <span className="text-sm font-bold text-primary tabular-nums">
                      {p.persenAktual}%
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${p.persenBar}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Mulai: {p.mulaiTanggal}
                    {p.targetTanggal ? ` · Target: ${p.targetTanggal}` : ''} ·
                    Dana awal: {formatRupiah(p.danaAwalRp)} · QRIS:{' '}
                    {p.qrisUrl
                      ? 'Khusus program'
                      : data.punyaQrisMasjid
                        ? 'Mengikuti QRIS masjid'
                        : 'Belum ada'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t pt-3">
                  <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                    <Tv
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Label
                      htmlFor={`tv-donasi-${p.id}`}
                      className="cursor-pointer text-xs font-medium"
                    >
                      Slide TV
                    </Label>
                    <Switch
                      id={`tv-donasi-${p.id}`}
                      checked={p.tampilDiTv}
                      disabled={isPending}
                      onCheckedChange={(val) => {
                        startTransition(async () => {
                          const res = await aturTampilDonasiAction({
                            id: p.id,
                            tampilDiTv: val,
                            ...(val ? {} : { sorotTv: false }),
                          })
                          if (!res.ok) return gagal(res.error)
                          sukses('Pengaturan slide TV diperbarui.')
                        })
                      }}
                    />
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                    <Sparkles
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Label
                      htmlFor={`sorot-donasi-${p.id}`}
                      className="cursor-pointer text-xs font-medium"
                    >
                      Sorotan Layar Penuh
                    </Label>
                    <Switch
                      id={`sorot-donasi-${p.id}`}
                      checked={p.sorotTv}
                      disabled={isPending || !p.tampilDiTv}
                      onCheckedChange={(val) => {
                        startTransition(async () => {
                          const res = await aturTampilDonasiAction({
                            id: p.id,
                            sorotTv: val,
                          })
                          if (!res.ok) return gagal(res.error)
                          sukses(
                            val
                              ? 'Program ikut bergantian di layar sorotan penuh TV.'
                              : 'Sorotan layar penuh dimatikan untuk program ini.',
                          )
                        })
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {programArsip.length > 0 && (
        <Card className="min-w-0 opacity-80">
          <CardHeader>
            <CardTitle className="text-base">
              Program Diarsipkan ({programArsip.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {programArsip.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
              >
                <span className="font-medium">{p.judul}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatRupiah(p.terkumpulRp)} / {formatRupiah(p.targetRp)} (
                  {p.persenAktual}%)
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Dialog Tambah / Ubah Program Donasi */}
      <Dialog open={bukaForm} onOpenChange={setBukaForm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {form.id ? 'Ubah Program Donasi' : 'Buat Program Donasi Baru'}
            </DialogTitle>
            <DialogDescription>
              Tautkan ke Pos Kas agar angka terkumpul selalu sinkron otomatis
              dengan pembukuan bendahara.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimSimpan} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="dn-judul">Judul program</Label>
              <Input
                id="dn-judul"
                required
                value={form.judul}
                onChange={(e) =>
                  setForm((s) => ({ ...s, judul: e.target.value }))
                }
                placeholder="mis. Renovasi Tempat Wudhu & Toilet"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="dn-desk">Deskripsi singkat (opsional)</Label>
              <Textarea
                id="dn-desk"
                rows={2}
                value={form.deskripsi}
                onChange={(e) =>
                  setForm((s) => ({ ...s, deskripsi: e.target.value }))
                }
                placeholder="Tampil di kartu TV dan portal jamaah"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="dn-target">Target dana (Rp)</Label>
                <Input
                  id="dn-target"
                  type="number"
                  min={1000}
                  required
                  value={form.targetRp}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, targetRp: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dn-awal">Dana awal sebelum SiMasjid (Rp)</Label>
                <Input
                  id="dn-awal"
                  type="number"
                  min={0}
                  required
                  value={form.danaAwalRp}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, danaAwalRp: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Tautkan ke Pos Kas</Label>
                <Select
                  value={form.kasPosId}
                  onValueChange={(v) => setForm((s) => ({ ...s, kasPosId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">
                      Tanpa tautan pos (manual)
                    </SelectItem>
                    {data.daftarPos.map((pos) => (
                      <SelectItem key={pos.id} value={String(pos.id)}>
                        {pos.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Mode hitung pos kas</Label>
                <Select
                  value={form.modeHitung}
                  disabled={form.kasPosId === 'manual'}
                  onValueChange={(v) =>
                    setForm((s) => ({
                      ...s,
                      modeHitung: v as ModeHitungDonasi,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODE_HITUNG_DONASI.map((m) => (
                      <SelectItem key={m} value={m}>
                        {LABEL_MODE_HITUNG_DONASI[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="dn-mulai">Mulai tanggal</Label>
                <Input
                  id="dn-mulai"
                  type="date"
                  required
                  value={form.mulaiTanggal}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, mulaiTanggal: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dn-tgl-target">Target tanggal</Label>
                <Input
                  id="dn-tgl-target"
                  type="date"
                  value={form.targetTanggal}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, targetTanggal: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) =>
                    setForm((s) => ({ ...s, status: v as StatusDonasi }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_DONASI.map((st) => (
                      <SelectItem key={st} value={st}>
                        {LABEL_STATUS_DONASI[st]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="dn-qris">
                QRIS khusus program (opsional — kosongkan untuk pakai QRIS
                masjid)
              </Label>
              <div className="flex flex-wrap items-center gap-3">
                {form.qrisUrl && (
                  <div className="size-14 overflow-hidden rounded-lg border bg-white p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={form.qrisUrl}
                      alt="QRIS program"
                      className="size-full object-contain"
                    />
                  </div>
                )}
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
                  <ImagePlus className="size-4" aria-hidden="true" />
                  <span>{unggahQris ? 'Mengunggah…' : 'Unggah QRIS'}</span>
                  <input
                    id="dn-qris"
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    className="sr-only"
                    disabled={unggahQris}
                    onChange={unggahGambarQris}
                  />
                </label>
                {form.qrisUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((s) => ({ ...s, qrisUrl: '' }))}
                  >
                    Pakai QRIS masjid
                  </Button>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaForm(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || unggahQris}>
                {isPending ? 'Menyimpan…' : 'Simpan program'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
