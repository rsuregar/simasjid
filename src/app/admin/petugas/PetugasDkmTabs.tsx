'use client'

import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ImagePlus,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Tv,
  Users,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { TombolSalinWa } from '#/components/admin/TombolSalinWa'
import { formatPesanWaPetugasHarian } from '#/lib/admin/pesan-wa'
import type { DataHalamanDkm } from '#/lib/dkm/baca'
import {
  LABEL_WAKTU_HARIAN,
  NAMA_HARI,
  WAKTU_HARIAN,
  type WaktuHarian,
} from '#/lib/dkm/skema'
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
import { PetugasClient, type PetugasJumatItem } from './PetugasClient'
import {
  aturTampilPetugasHarianTvAction,
  catatLogPiketAction,
  hapusKhususHarianAction,
  hapusPengurusDkmAction,
  hapusPiketMarbotAction,
  simpanKhususHarianAction,
  simpanPengurusDkmAction,
  simpanPiketMarbotAction,
  simpanPolaHarianAction,
} from './actions-dkm'

type SlotEdit = Record<WaktuHarian, { imam: string; muadzin: string }>

function slotKosong(): SlotEdit {
  return {
    subuh: { imam: '', muadzin: '' },
    dzuhur: { imam: '', muadzin: '' },
    ashar: { imam: '', muadzin: '' },
    maghrib: { imam: '', muadzin: '' },
    isya: { imam: '', muadzin: '' },
  }
}

function bangunSlotUntukHari(
  pola: DataHalamanDkm['pola'],
  hari: number,
): SlotEdit {
  const hasil = slotKosong()
  for (const r of pola) {
    if (r.hari === hari) {
      hasil[r.waktu] = { imam: r.imam ?? '', muadzin: r.muadzin ?? '' }
    }
  }
  return hasil
}

export function PetugasDkmTabs({
  namaMasjid = 'Masjid',
  daftarJumat,
  jumatBerikutnya,
  hariIni,
  dkm,
}: {
  namaMasjid?: string
  daftarJumat: PetugasJumatItem[]
  jumatBerikutnya: string[]
  hariIni: string
  dkm: DataHalamanDkm
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)

  // State tab Harian
  const [hariAktif, setHariAktif] = useState<number>(1) // Senin
  const [slotsHari, setSlotsHari] = useState<SlotEdit>(() =>
    bangunSlotUntukHari(dkm.pola, 1),
  )

  // Dialog Jadwal Khusus (override)
  const [bukaKhusus, setBukaKhusus] = useState(false)
  const [kTanggal, setKTanggal] = useState(hariIni)
  const [kWaktu, setKWaktu] = useState<WaktuHarian>('maghrib')
  const [kImam, setKImam] = useState('')
  const [kMuadzin, setKMuadzin] = useState('')
  const [kCatatan, setKCatatan] = useState('')
  const [galatDialog, setGalatDialog] = useState<string | null>(null)

  // Dialog Piket Marbot
  const [bukaPiket, setBukaPiket] = useState(false)
  const [piketEditId, setPiketEditId] = useState<number | undefined>(undefined)
  const [pNama, setPNama] = useState('')
  const [pHari, setPHari] = useState<string>('semua')
  const [pShift, setPShift] = useState('Pagi')
  const [pArea, setPArea] = useState('')
  const [pCatatan, setPCatatan] = useState('')

  // Dialog Pengurus DKM
  const [bukaDkm, setBukaDkm] = useState(false)
  const [dkmEditId, setDkmEditId] = useState<number | undefined>(undefined)
  const [dNama, setDNama] = useState('')
  const [dJabatan, setDJabatan] = useState('')
  const [dBidang, setDBidang] = useState('')
  const [dPeriode, setDPeriode] = useState('')
  const [dFotoUrl, setDFotoUrl] = useState('')
  const [dUrutan, setDUrutan] = useState('0')
  const [dPublik, setDPublik] = useState(true)
  const [unggahFoto, setUnggahFoto] = useState(false)

  const jumlahSlotTerisiPerHari = useMemo(() => {
    const map = new Map<number, number>()
    for (const r of dkm.pola) {
      if (r.imam || r.muadzin) {
        map.set(r.hari, (map.get(r.hari) ?? 0) + 1)
      }
    }
    return map
  }, [dkm.pola])

  function pilihHari(hari: number) {
    setHariAktif(hari)
    setSlotsHari(bangunSlotUntukHari(dkm.pola, hari))
  }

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

  function simpanPolaHariIni(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await simpanPolaHarianAction({
        hari: hariAktif,
        slots: WAKTU_HARIAN.map((w) => ({
          waktu: w,
          imam: slotsHari[w].imam || null,
          muadzin: slotsHari[w].muadzin || null,
        })),
      })
      if (!res.ok) return gagal(res.error)
      sukses(`Pola petugas hari ${NAMA_HARI[hariAktif]} disimpan.`)
    })
  }

  function kirimKhusus(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanKhususHarianAction({
        tanggal: kTanggal,
        waktu: kWaktu,
        imam: kImam || null,
        muadzin: kMuadzin || null,
        catatan: kCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaKhusus(false)
      setKImam('')
      setKMuadzin('')
      setKCatatan('')
      sukses('Jadwal pengganti tanggal khusus disimpan.')
    })
  }

  function bukaModalPiket(item?: DataHalamanDkm['piket'][number]) {
    setGalatDialog(null)
    if (item) {
      setPiketEditId(item.id)
      setPNama(item.namaPetugas)
      setPHari(item.hari === null ? 'semua' : String(item.hari))
      setPShift(item.shift)
      setPArea(item.area)
      setPCatatan(item.catatan ?? '')
    } else {
      setPiketEditId(undefined)
      setPNama('')
      setPHari('semua')
      setPShift('Pagi')
      setPArea('')
      setPCatatan('')
    }
    setBukaPiket(true)
  }

  function kirimPiket(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanPiketMarbotAction({
        id: piketEditId,
        namaPetugas: pNama,
        hari: pHari === 'semua' ? null : Number(pHari),
        shift: pShift,
        area: pArea,
        catatan: pCatatan || null,
        aktif: true,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaPiket(false)
      sukses('Jadwal piket marbot disimpan.')
    })
  }

  function bukaModalDkm(item?: DataHalamanDkm['pengurus'][number]) {
    setGalatDialog(null)
    if (item) {
      setDkmEditId(item.id)
      setDNama(item.nama)
      setDJabatan(item.jabatan)
      setDBidang(item.bidang ?? '')
      setDPeriode(item.periode ?? '')
      setDFotoUrl(item.fotoUrl ?? '')
      setDUrutan(String(item.urutan))
      setDPublik(item.tampilPublik)
    } else {
      setDkmEditId(undefined)
      setDNama('')
      setDJabatan('')
      setDBidang('')
      setDPeriode('')
      setDFotoUrl('')
      setDUrutan(String(dkm.pengurus.length))
      setDPublik(true)
    }
    setBukaDkm(true)
  }

  async function unggahFotoDkm(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUnggahFoto(true)
    setGalatDialog(null)
    try {
      const fd = new FormData()
      fd.set('kategori', 'dkm')
      fd.set('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = (await res.json()) as {
        ok?: boolean
        url?: string
        error?: string
      }
      if (!res.ok || !json.ok || !json.url) {
        setGalatDialog(json.error ?? 'Gagal mengunggah foto pengurus')
        return
      }
      setDFotoUrl(json.url)
    } catch {
      setGalatDialog('Gagal mengunggah foto pengurus')
    } finally {
      setUnggahFoto(false)
      e.target.value = ''
    }
  }

  function kirimDkm(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await simpanPengurusDkmAction({
        id: dkmEditId,
        nama: dNama,
        jabatan: dJabatan,
        bidang: dBidang || null,
        periode: dPeriode || null,
        fotoUrl: dFotoUrl || null,
        urutan: Number(dUrutan) || 0,
        tampilPublik: dPublik,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaDkm(false)
      sukses('Data pengurus DKM disimpan.')
    })
  }

  return (
    <div className="grid min-w-0 gap-5">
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

      <Tabs defaultValue="jumat" className="grid min-w-0 gap-5">
        <TabsList className="w-full max-w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger
            value="jumat"
            className="shrink-0 gap-1.5 px-2.5 sm:px-3"
          >
            <Users className="size-4" aria-hidden="true" />
            <span>Jumat</span>
          </TabsTrigger>
          <TabsTrigger
            value="harian"
            className="shrink-0 gap-1.5 px-2.5 sm:px-3"
          >
            <CalendarClock className="size-4" aria-hidden="true" />
            <span>Imam &amp; Muadzin</span>
          </TabsTrigger>
          <TabsTrigger
            value="piket"
            className="shrink-0 gap-1.5 px-2.5 sm:px-3"
          >
            <ClipboardCheck className="size-4" aria-hidden="true" />
            <span>Piket Marbot</span>
          </TabsTrigger>
          <TabsTrigger value="dkm" className="shrink-0 gap-1.5 px-2.5 sm:px-3">
            <Users className="size-4" aria-hidden="true" />
            <span>Struktur DKM ({dkm.pengurus.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Petugas Jumat (komponen eksisting) */}
        <TabsContent value="jumat" className="min-w-0">
          <PetugasClient
            namaMasjid={namaMasjid}
            daftarAwal={daftarJumat}
            jumatBerikutnya={jumatBerikutnya}
            hariIni={hariIni}
          />
        </TabsContent>

        {/* Tab 2: Imam & Muadzin Harian */}
        <TabsContent value="harian" className="grid min-w-0 gap-5">
          <Card className="min-w-0">
            <CardContent className="flex min-w-0 flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-foreground">
                  Jadwal Imam Rawatib &amp; Muadzin Harian
                </h2>
                <p className="text-xs text-muted-foreground">
                  Atur pola mingguan sekali; layar TV &amp; portal publik akan
                  otomatis menampilkan jadwal hari berjalan.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                <Tv
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Label htmlFor="tv-harian" className="cursor-pointer text-xs">
                  Tampil di TV
                </Label>
                <Switch
                  id="tv-harian"
                  checked={dkm.tampilkanPetugasHarianTv}
                  disabled={isPending}
                  onCheckedChange={(val) => {
                    startTransition(async () => {
                      const res = await aturTampilPetugasHarianTvAction(val)
                      if (!res.ok) return gagal(res.error)
                      sukses(
                        val
                          ? 'Slide Petugas Salat Hari Ini diaktifkan di TV.'
                          : 'Slide Petugas Salat Hari Ini disembunyikan dari TV.',
                      )
                    })
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle className="text-base">Pola Mingguan</CardTitle>
              <CardDescription>
                Pilih hari lalu isi nama Imam dan Muadzin untuk 5 waktu salat.
              </CardDescription>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {NAMA_HARI.map((nama, idx) => (
                  <Button
                    key={nama}
                    type="button"
                    size="sm"
                    variant={hariAktif === idx ? 'default' : 'outline'}
                    className="min-h-9"
                    onClick={() => pilihHari(idx)}
                  >
                    <span>{nama}</span>
                    {(jumlahSlotTerisiPerHari.get(idx) ?? 0) > 0 && (
                      <span className="ml-1 text-[10px] opacity-80">
                        ({jumlahSlotTerisiPerHari.get(idx)})
                      </span>
                    )}
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={simpanPolaHariIni} className="grid gap-3">
                {WAKTU_HARIAN.map((w) => (
                  <div
                    key={w}
                    className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[110px_1fr_1fr] sm:items-center"
                  >
                    <span className="text-sm font-semibold text-foreground">
                      {LABEL_WAKTU_HARIAN[w]}
                    </span>
                    <Input
                      aria-label={`Imam ${LABEL_WAKTU_HARIAN[w]}`}
                      value={slotsHari[w].imam}
                      onChange={(e) =>
                        setSlotsHari((s) => ({
                          ...s,
                          [w]: { ...s[w], imam: e.target.value },
                        }))
                      }
                      placeholder="Nama Imam"
                    />
                    <Input
                      aria-label={`Muadzin ${LABEL_WAKTU_HARIAN[w]}`}
                      value={slotsHari[w].muadzin}
                      onChange={(e) =>
                        setSlotsHari((s) => ({
                          ...s,
                          [w]: { ...s[w], muadzin: e.target.value },
                        }))
                      }
                      placeholder="Nama Muadzin"
                    />
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <TombolSalinWa
                    teks={formatPesanWaPetugasHarian({
                      hari: hariAktif,
                      slots: WAKTU_HARIAN.map((w) => ({
                        waktu: w,
                        imam: slotsHari[w].imam || null,
                        muadzin: slotsHari[w].muadzin || null,
                      })),
                    })}
                    label="Salin Jadwal WA"
                    className="min-h-11 w-full sm:w-auto"
                  />
                  <Button
                    type="submit"
                    className="min-h-11 w-full sm:w-auto"
                    disabled={isPending}
                  >
                    Simpan pola hari {NAMA_HARI[hariAktif]}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Pengganti Tanggal Khusus ({dkm.khusus.length})
                </CardTitle>
                <CardDescription>
                  Menimpa pola mingguan hanya untuk tanggal dan waktu tertentu
                  (mis. imam tamu).
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10"
                onClick={() => {
                  setGalatDialog(null)
                  setBukaKhusus(true)
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Tambah pengganti</span>
              </Button>
            </CardHeader>
            <CardContent className="grid gap-2">
              {dkm.khusus.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  Belum ada jadwal pengganti khusus mendatang.
                </p>
              ) : (
                dkm.khusus.map((k) => (
                  <div
                    key={k.id}
                    className="flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{k.tanggal}</Badge>
                        <Badge variant="secondary">
                          {LABEL_WAKTU_HARIAN[k.waktu]}
                        </Badge>
                      </div>
                      <p className="text-sm text-foreground">
                        Imam: <strong>{k.imam || '—'}</strong> · Muadzin:{' '}
                        <strong>{k.muadzin || '—'}</strong>
                      </p>
                      {k.catatan && (
                        <p className="text-xs text-muted-foreground">
                          {k.catatan}
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-9 self-end text-muted-foreground hover:text-destructive sm:self-center"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await hapusKhususHarianAction(k.id)
                          if (!res.ok) return gagal(res.error)
                          sukses('Jadwal pengganti dihapus.')
                        })
                      }}
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      <span>Hapus</span>
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Piket Marbot (Privat Internal) */}
        <TabsContent value="piket" className="grid min-w-0 gap-4">
          <Alert>
            <Lock className="size-4" aria-hidden="true" />
            <AlertDescription>
              Jadwal &amp; checklist piket marbot bersifat{' '}
              <strong>internal DKM</strong> dan tidak pernah ditampilkan di
              layar TV maupun portal publik.
            </AlertDescription>
          </Alert>

          <div className="flex justify-end">
            <Button
              type="button"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => bukaModalPiket()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah jadwal piket</span>
            </Button>
          </div>

          {dkm.piket.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada jadwal piket marbot. Tambahkan tugas kebersihan ruang
                utama, tempat wudhu, atau halaman masjid.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {dkm.piket.map((p) => (
                <Card key={p.id} className="min-w-0">
                  <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">
                          {p.namaPetugas}
                        </span>
                        <Badge variant="outline">
                          {p.hari === null ? 'Setiap Hari' : NAMA_HARI[p.hari]}{' '}
                          · {p.shift}
                        </Badge>
                        {p.selesaiHariIni && (
                          <Badge variant="secondary">
                            Selesai hari ini ({hariIni})
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Area: {p.area}
                      </p>
                      {p.catatan && (
                        <p className="text-xs text-muted-foreground">
                          {p.catatan}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={p.selesaiHariIni ? 'secondary' : 'default'}
                        className="min-h-10"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await catatLogPiketAction({
                              piketId: p.id,
                              tanggal: hariIni,
                              selesai: !p.selesaiHariIni,
                            })
                            if (!res.ok) return gagal(res.error)
                            sukses(
                              !p.selesaiHariIni
                                ? `Piket ${p.namaPetugas} ditandai selesai hari ini.`
                                : `Status piket ${p.namaPetugas} dikembalikan belum selesai.`,
                            )
                          })
                        }}
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>
                          {p.selesaiHariIni ? 'Selesai' : 'Tandai selesai'}
                        </span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="min-h-10"
                        onClick={() => bukaModalPiket(p)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="min-h-10 text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await hapusPiketMarbotAction(p.id)
                            if (!res.ok) return gagal(res.error)
                            sukses('Jadwal piket dihapus.')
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

        {/* Tab 4: Struktur Pengurus DKM */}
        <TabsContent value="dkm" className="grid min-w-0 gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Pengurus yang ditandai <strong>Tampil Publik</strong> akan muncul
              di bagian Struktur Pengurus DKM pada portal jamaah.
            </p>
            <Button
              type="button"
              className="min-h-11 w-full sm:w-auto"
              onClick={() => bukaModalDkm()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah pengurus</span>
            </Button>
          </div>

          {dkm.pengurus.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada data pengurus DKM tercatat.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {dkm.pengurus.map((d) => (
                <Card key={d.id} className="min-w-0">
                  <CardContent className="flex items-start justify-between gap-3 pt-5">
                    <div className="flex min-w-0 items-center gap-3">
                      {d.fotoUrl ? (
                        <div className="size-12 shrink-0 overflow-hidden rounded-full border bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={d.fotoUrl}
                            alt={d.nama}
                            className="size-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border bg-muted text-sm font-bold text-muted-foreground">
                          {d.nama.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-semibold text-foreground">
                          {d.nama}
                        </p>
                        <p className="truncate text-xs font-medium text-primary">
                          {d.jabatan}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[d.bidang, d.periode, `Urutan ${d.urutan}`]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <Badge
                          variant={d.tampilPublik ? 'secondary' : 'outline'}
                          className="mt-1"
                        >
                          {d.tampilPublik ? 'Publik' : 'Internal'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Ubah ${d.nama}`}
                        onClick={() => bukaModalDkm(d)}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Hapus ${d.nama}`}
                        className="text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            const res = await hapusPengurusDkmAction(d.id)
                            if (!res.ok) return gagal(res.error)
                            sukses('Data pengurus dihapus.')
                          })
                        }}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Jadwal Khusus */}
      <Dialog open={bukaKhusus} onOpenChange={setBukaKhusus}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Pengganti Tanggal Khusus</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimKhusus} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kh-tgl">Tanggal</Label>
                <Input
                  id="kh-tgl"
                  type="date"
                  required
                  value={kTanggal}
                  onChange={(e) => setKTanggal(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Waktu</Label>
                <Select
                  value={kWaktu}
                  onValueChange={(v) => setKWaktu(v as WaktuHarian)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WAKTU_HARIAN.map((w) => (
                      <SelectItem key={w} value={w}>
                        {LABEL_WAKTU_HARIAN[w]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kh-imam">Imam pengganti</Label>
              <Input
                id="kh-imam"
                value={kImam}
                onChange={(e) => setKImam(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kh-muadzin">Muadzin pengganti</Label>
              <Input
                id="kh-muadzin"
                value={kMuadzin}
                onChange={(e) => setKMuadzin(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kh-cat">Catatan (opsional)</Label>
              <Input
                id="kh-cat"
                value={kCatatan}
                onChange={(e) => setKCatatan(e.target.value)}
                placeholder="mis. Imam tamu Safari Dakwah"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaKhusus(false)}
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

      {/* Dialog Piket Marbot */}
      <Dialog open={bukaPiket} onOpenChange={setBukaPiket}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {piketEditId ? 'Ubah Jadwal Piket' : 'Tambah Jadwal Piket Marbot'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimPiket} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="pk-nama">Nama petugas / marbot</Label>
              <Input
                id="pk-nama"
                required
                value={pNama}
                onChange={(e) => setPNama(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Hari</Label>
                <Select value={pHari} onValueChange={setPHari}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semua">Setiap Hari</SelectItem>
                    {NAMA_HARI.map((n, i) => (
                      <SelectItem key={n} value={String(i)}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pk-shift">Shift</Label>
                <Input
                  id="pk-shift"
                  required
                  value={pShift}
                  onChange={(e) => setPShift(e.target.value)}
                  placeholder="Pagi / Sore / Harian"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pk-area">Area tugas</Label>
              <Input
                id="pk-area"
                required
                value={pArea}
                onChange={(e) => setPArea(e.target.value)}
                placeholder="mis. Ruang Utama, Tempat Wudhu & Sound"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="pk-cat">Catatan</Label>
              <Input
                id="pk-cat"
                value={pCatatan}
                onChange={(e) => setPCatatan(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaPiket(false)}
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

      {/* Dialog Pengurus DKM */}
      <Dialog open={bukaDkm} onOpenChange={setBukaDkm}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dkmEditId ? 'Ubah Pengurus DKM' : 'Tambah Pengurus DKM'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimDkm} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="dkm-nama">Nama lengkap</Label>
              <Input
                id="dkm-nama"
                required
                value={dNama}
                onChange={(e) => setDNama(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="dkm-jab">Jabatan</Label>
                <Input
                  id="dkm-jab"
                  required
                  value={dJabatan}
                  onChange={(e) => setDJabatan(e.target.value)}
                  placeholder="Ketua DKM"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dkm-bid">Bidang (opsional)</Label>
                <Input
                  id="dkm-bid"
                  value={dBidang}
                  onChange={(e) => setDBidang(e.target.value)}
                  placeholder="Sie Ibadah"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="dkm-per">Periode</Label>
                <Input
                  id="dkm-per"
                  value={dPeriode}
                  onChange={(e) => setDPeriode(e.target.value)}
                  placeholder="2025–2028"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="dkm-urut">Urutan tampil</Label>
                <Input
                  id="dkm-urut"
                  type="number"
                  min={0}
                  value={dUrutan}
                  onChange={(e) => setDUrutan(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dkm-foto">Foto (opsional, maks. 1 MB)</Label>
              <div className="flex flex-wrap items-center gap-3">
                {dFotoUrl && (
                  <div className="size-12 overflow-hidden rounded-full border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={dFotoUrl}
                      alt="Pratinjau pengurus"
                      className="size-full object-cover"
                    />
                  </div>
                )}
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
                  <ImagePlus className="size-4" aria-hidden="true" />
                  <span>{unggahFoto ? 'Mengunggah…' : 'Pilih foto'}</span>
                  <input
                    id="dkm-foto"
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    className="sr-only"
                    disabled={unggahFoto}
                    onChange={unggahFotoDkm}
                  />
                </label>
                {dFotoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setDFotoUrl('')}
                  >
                    Hapus
                  </Button>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="dkm-pub" className="text-sm">
                Tampilkan di portal publik
              </Label>
              <Switch
                id="dkm-pub"
                checked={dPublik}
                onCheckedChange={setDPublik}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaDkm(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || unggahFoto}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
