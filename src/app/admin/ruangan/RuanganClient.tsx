'use client'

import {
  Building2,
  CalendarCheck,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import {
  LABEL_STATUS_BOOKING,
  type DataHalamanRuangan,
  type StatusBooking,
} from '#/lib/ruangan/aksi'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  dariDatetimeLocal,
  formatWaktuZona,
  keNilaiDatetimeLocal,
  singkatanZona,
} from '../format'
import {
  hapusRuanganAction,
  simpanBookingRuanganAction,
  simpanRuanganAction,
  ubahStatusBookingAction,
} from './actions'

export function RuanganClient({
  namaMasjid,
  zona,
  data,
}: {
  namaMasjid: string
  zona: ZonaWaktu
  data: DataHalamanRuangan
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)

  // Dialog Ruangan
  const [bukaRuang, setBukaRuang] = useState(false)
  const [rId, setRId] = useState<number | undefined>(undefined)
  const [rNama, setRNama] = useState('')
  const [rKapasitas, setRKapasitas] = useState('100')
  const [rFasilitas, setRFasilitas] = useState('')
  const [rAktif, setRAktif] = useState(true)

  // Dialog Booking
  const [bukaBooking, setBukaBooking] = useState(false)
  const [bId, setBId] = useState<number | undefined>(undefined)
  const [bRuangId, setBRuangId] = useState<string>(
    String(data.ruangan[0]?.id ?? ''),
  )
  const [bJudul, setBJudul] = useState('')
  const [bPj, setBPj] = useState('')
  const [bKontak, setBKontak] = useState('')
  const [bMulai, setBMulai] = useState('')
  const [bSelesai, setBSelesai] = useState('')
  const [bStatus, setBStatus] = useState<StatusBooking>('disetujui')
  const [bCatatan, setBCatatan] = useState('')

  function bukaFormRuang(item?: DataHalamanRuangan['ruangan'][number]) {
    setRId(item?.id)
    setRNama(item?.nama ?? '')
    setRKapasitas(String(item?.kapasitas ?? 100))
    setRFasilitas(item?.fasilitas ?? '')
    setRAktif(item?.aktif ?? true)
    setPesanGalat(null)
    setBukaRuang(true)
  }

  function bukaFormBooking(item?: DataHalamanRuangan['booking'][number]) {
    setBId(item?.id)
    setBRuangId(String(item?.ruanganId ?? data.ruangan[0]?.id ?? ''))
    setBJudul(item?.judulAcara ?? '')
    setBPj(item?.penanggungJawab ?? '')
    setBKontak(item?.kontak ?? '')
    setBMulai(item ? keNilaiDatetimeLocal(item.mulaiIso, zona) : '')
    setBSelesai(item ? keNilaiDatetimeLocal(item.selesaiIso, zona) : '')
    setBStatus(item?.status ?? 'disetujui')
    setBCatatan(item?.catatan ?? '')
    setPesanGalat(null)
    setBukaBooking(true)
  }

  function kirimRuang(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await simpanRuanganAction({
        id: rId,
        nama: rNama,
        kapasitas: Number(rKapasitas) || 50,
        fasilitas: rFasilitas || null,
        aktif: rAktif,
      })
      if (!res.ok) {
        setPesanGalat(res.error)
        return
      }
      setBukaRuang(false)
      setPesanStatus('Data ruangan tersimpan.')
      router.refresh()
    })
  }

  function kirimBooking(e: React.FormEvent) {
    e.preventDefault()
    const mulaiIso = dariDatetimeLocal(bMulai, zona)
    const selesaiIso = dariDatetimeLocal(bSelesai, zona)
    if (!mulaiIso || !selesaiIso) {
      setPesanGalat('Waktu mulai dan waktu selesai wajib diisi.')
      return
    }
    startTransition(async () => {
      const res = await simpanBookingRuanganAction({
        id: bId,
        ruanganId: Number(bRuangId),
        judulAcara: bJudul,
        penanggungJawab: bPj,
        kontak: bKontak || null,
        mulaiIso,
        selesaiIso,
        status: bStatus,
        catatan: bCatatan || null,
      })
      if (!res.ok) {
        setPesanGalat(res.error)
        return
      }
      setBukaBooking(false)
      setPesanStatus(
        res.peringatanAgenda
          ? `Booking tersimpan. ${res.peringatanAgenda}`
          : 'Jadwal booking ruangan tersimpan.',
      )
      router.refresh()
    })
  }

  function gantiStatus(id: number, statusBaru: StatusBooking) {
    startTransition(async () => {
      const res = await ubahStatusBookingAction(id, statusBaru)
      if (!res.ok) {
        setPesanGalat(res.error)
        return
      }
      setPesanStatus(
        `Status booking diperbarui menjadi ${LABEL_STATUS_BOOKING[statusBaru]}.`,
      )
      router.refresh()
    })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Booking Ruangan &amp; Fasilitas
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola peminjaman aula, ruang serbaguna, atau akad nikah di{' '}
            {namaMasjid} dengan deteksi bentrok jadwal otomatis (
            {singkatanZona(zona)}).
          </p>
        </div>
      </div>

      {pesanStatus && (
        <Alert>
          <AlertDescription>{pesanStatus}</AlertDescription>
        </Alert>
      )}
      {pesanGalat && (
        <Alert variant="destructive">
          <AlertDescription>{pesanGalat}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="booking" className="grid min-w-0 gap-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="booking" className="gap-1.5">
            <CalendarCheck className="size-4" aria-hidden="true" />
            <span>Jadwal Booking ({data.booking.length})</span>
          </TabsTrigger>
          <TabsTrigger value="ruangan" className="gap-1.5">
            <Building2 className="size-4" aria-hidden="true" />
            <span>Daftar Ruangan ({data.ruangan.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="booking" className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              className="min-h-11"
              disabled={data.ruangan.length === 0}
              onClick={() => bukaFormBooking()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Booking</span>
            </Button>
          </div>

          {data.ruangan.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Tambahkan minimal 1 ruangan terlebih dahulu pada tab{' '}
                <strong>Daftar Ruangan</strong> sebelum membuat jadwal booking.
              </CardContent>
            </Card>
          ) : data.booking.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada jadwal peminjaman ruangan.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {data.booking.map((b) => (
                <Card key={b.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{b.judulAcara}</p>
                        <Badge variant="outline">{b.ruanganNama}</Badge>
                        <Badge
                          variant={
                            b.status === 'disetujui'
                              ? 'default'
                              : b.status === 'diajukan'
                                ? 'secondary'
                                : 'destructive'
                          }
                        >
                          {LABEL_STATUS_BOOKING[b.status]}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {formatWaktuZona(b.mulaiIso, zona)} –{' '}
                        {formatWaktuZona(b.selesaiIso, zona)}{' '}
                        {singkatanZona(zona)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PJ: {b.penanggungJawab}
                        {b.kontak ? ` · ${b.kontak}` : ''}
                      </p>
                      {b.catatan && (
                        <p className="text-xs text-muted-foreground">
                          {b.catatan}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {b.status === 'diajukan' && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending}
                          onClick={() => gantiStatus(b.id, 'disetujui')}
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>Setujui</span>
                        </Button>
                      )}
                      {(b.status === 'diajukan' ||
                        b.status === 'disetujui') && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => gantiStatus(b.id, 'batal')}
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          <span>Batalkan</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => bukaFormBooking(b)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="ruangan" className="grid min-w-0 gap-4">
          <div className="flex justify-end">
            <Button
              type="button"
              className="min-h-11"
              onClick={() => bukaFormRuang()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Ruangan</span>
            </Button>
          </div>

          {data.ruangan.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada ruangan terdaftar (mis. Aula Serbaguna, Ruang Rapat
                DKM, Pendopo Akad Nikah).
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.ruangan.map((r) => (
                <Card key={r.id}>
                  <CardContent className="flex items-start justify-between gap-3 py-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{r.nama}</p>
                        <Badge variant="secondary">
                          Kapasitas {r.kapasitas}
                        </Badge>
                        {!r.aktif && (
                          <Badge variant="destructive">Nonaktif</Badge>
                        )}
                      </div>
                      {r.fasilitas && (
                        <p className="text-xs text-muted-foreground">
                          {r.fasilitas}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => bukaFormRuang(r)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await hapusRuanganAction(r.id)
                            if (!res.ok) setPesanGalat(res.error)
                            else {
                              setPesanStatus(`Ruangan "${r.nama}" dihapus.`)
                              router.refresh()
                            }
                          })
                        }
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Ruangan */}
      <Dialog open={bukaRuang} onOpenChange={setBukaRuang}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {rId ? 'Edit Ruangan' : 'Tambah Ruangan Baru'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimRuang} className="grid gap-3">
            <div className="grid gap-1">
              <Label htmlFor="r-nama">Nama Ruangan / Fasilitas</Label>
              <Input
                id="r-nama"
                required
                placeholder="Mis. Aula Serbaguna Lantai 2"
                value={rNama}
                onChange={(e) => setRNama(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="r-kapasitas">Kapasitas (orang)</Label>
              <Input
                id="r-kapasitas"
                type="number"
                min={1}
                value={rKapasitas}
                onChange={(e) => setRKapasitas(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="r-fasilitas">Fasilitas</Label>
              <Textarea
                id="r-fasilitas"
                rows={2}
                placeholder="AC, Sound system, proyektor, 50 kursi…"
                value={rFasilitas}
                onChange={(e) => setRFasilitas(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-2.5">
              <Label htmlFor="r-aktif">Tersedia untuk booking</Label>
              <Switch
                id="r-aktif"
                checked={rAktif}
                onCheckedChange={setRAktif}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaRuang(false)}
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

      {/* Dialog Booking */}
      <Dialog open={bukaBooking} onOpenChange={setBukaBooking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bId ? 'Edit Jadwal Booking' : 'Tambah Booking Ruangan'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimBooking} className="grid gap-3">
            <div className="grid gap-1">
              <Label htmlFor="b-ruang">Ruangan</Label>
              <select
                id="b-ruang"
                value={bRuangId}
                onChange={(e) => setBRuangId(e.target.value)}
                className="min-h-10 rounded-md border border-input bg-card px-3 text-sm"
              >
                {data.ruangan.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.nama} (kapasitas {r.kapasitas})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="b-judul">Nama Acara / Kegiatan</Label>
              <Input
                id="b-judul"
                required
                placeholder="Mis. Akad Nikah Bpk. Ahmad"
                value={bJudul}
                onChange={(e) => setBJudul(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label htmlFor="b-pj">Penanggung Jawab</Label>
                <Input
                  id="b-pj"
                  required
                  value={bPj}
                  onChange={(e) => setBPj(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="b-kontak">Kontak / WA</Label>
                <Input
                  id="b-kontak"
                  value={bKontak}
                  onChange={(e) => setBKontak(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1">
                <Label htmlFor="b-mulai">Waktu Mulai</Label>
                <Input
                  id="b-mulai"
                  type="datetime-local"
                  required
                  value={bMulai}
                  onChange={(e) => setBMulai(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="b-selesai">Waktu Selesai</Label>
                <Input
                  id="b-selesai"
                  type="datetime-local"
                  required
                  value={bSelesai}
                  onChange={(e) => setBSelesai(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="b-status">Status</Label>
              <select
                id="b-status"
                value={bStatus}
                onChange={(e) => setBStatus(e.target.value as StatusBooking)}
                className="min-h-10 rounded-md border border-input bg-card px-3 text-sm"
              >
                <option value="disetujui">Disetujui</option>
                <option value="diajukan">Menunggu Persetujuan</option>
                <option value="ditolak">Ditolak</option>
                <option value="batal">Dibatalkan</option>
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="b-catatan">Catatan</Label>
              <Textarea
                id="b-catatan"
                rows={2}
                value={bCatatan}
                onChange={(e) => setBCatatan(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaBooking(false)}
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
    </div>
  )
}
