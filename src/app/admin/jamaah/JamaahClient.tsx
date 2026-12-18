'use client'

import {
  HandHeart,
  HeartHandshake,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import {
  DAFTAR_ASNAF,
  LABEL_ASNAF,
  type DataHalamanJamaah,
  type JenisAsnaf,
} from '#/lib/jamaah/aksi'
import { formatRupiah } from '#/lib/kas/format'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SelectNative } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  hapusDonaturTetapAction,
  hapusMustahikAction,
  simpanDonaturTetapAction,
  simpanMustahikAction,
} from './actions'

export function JamaahClient({
  namaMasjid,
  data,
}: {
  namaMasjid: string
  data: DataHalamanJamaah
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)
  const [cariMustahik, setCariMustahik] = useState('')
  const [filterAsnaf, setFilterAsnaf] = useState<string>('semua')
  const [cariDonatur, setCariDonatur] = useState('')

  // Dialog Mustahik
  const [bukaMustahik, setBukaMustahik] = useState(false)
  const [mId, setMId] = useState<number | undefined>(undefined)
  const [mNama, setMNama] = useState('')
  const [mAsnaf, setMAsnaf] = useState<JenisAsnaf>('fakir')
  const [mAlamat, setMAlamat] = useState('')
  const [mKontak, setMKontak] = useState('')
  const [mTanggungan, setMTanggungan] = useState('1')
  const [mCatatan, setMCatatan] = useState('')
  const [mAktif, setMAktif] = useState(true)

  // Dialog Donatur Tetap
  const [bukaDonatur, setBukaDonatur] = useState(false)
  const [dId, setDId] = useState<number | undefined>(undefined)
  const [dNama, setDNama] = useState('')
  const [dKontak, setDKontak] = useState('')
  const [dNominal, setDNominal] = useState('100000')
  const [dPos, setDPos] = useState('Kas Umum')
  const [dTgl, setDTgl] = useState('5')
  const [dCatatan, setDCatatan] = useState('')
  const [dAktif, setDAktif] = useState(true)

  const mustahikTersaring = useMemo(() => {
    const q = cariMustahik.trim().toLowerCase()
    return data.mustahik.filter((m) => {
      if (filterAsnaf !== 'semua' && m.asnaf !== filterAsnaf) return false
      if (!q) return true
      return (
        m.nama.toLowerCase().includes(q) ||
        (m.alamat ?? '').toLowerCase().includes(q)
      )
    })
  }, [data.mustahik, cariMustahik, filterAsnaf])

  const donaturTersaring = useMemo(() => {
    const q = cariDonatur.trim().toLowerCase()
    if (!q) return data.donatur
    return data.donatur.filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        (d.posTujuan ?? '').toLowerCase().includes(q),
    )
  }, [data.donatur, cariDonatur])

  function bukaFormMustahik(item?: DataHalamanJamaah['mustahik'][number]) {
    setMId(item?.id)
    setMNama(item?.nama ?? '')
    setMAsnaf(item?.asnaf ?? 'fakir')
    setMAlamat(item?.alamat ?? '')
    setMKontak(item?.kontak ?? '')
    setMTanggungan(String(item?.jumlahTanggungan ?? 1))
    setMCatatan(item?.catatan ?? '')
    setMAktif(item?.aktif ?? true)
    setPesanGalat(null)
    setBukaMustahik(true)
  }

  function bukaFormDonatur(item?: DataHalamanJamaah['donatur'][number]) {
    setDId(item?.id)
    setDNama(item?.nama ?? '')
    setDKontak(item?.kontak ?? '')
    setDNominal(String(item?.nominalBulananRp ?? 100000))
    setDPos(item?.posTujuan ?? 'Kas Umum')
    setDTgl(String(item?.tanggalJatuhTempo ?? 5))
    setDCatatan(item?.catatan ?? '')
    setDAktif(item?.aktif ?? true)
    setPesanGalat(null)
    setBukaDonatur(true)
  }

  function kirimMustahik(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await simpanMustahikAction({
        id: mId,
        nama: mNama,
        asnaf: mAsnaf,
        alamat: mAlamat || null,
        kontak: mKontak || null,
        jumlahTanggungan: Number(mTanggungan) || 1,
        catatan: mCatatan || null,
        aktif: mAktif,
      })
      if (!res.ok) {
        setPesanGalat(res.error)
        return
      }
      setBukaMustahik(false)
      setPesanStatus('Data mustahik tersimpan.')
      router.refresh()
    })
  }

  function kirimDonatur(e: React.FormEvent) {
    e.preventDefault()
    startTransition(async () => {
      const res = await simpanDonaturTetapAction({
        id: dId,
        nama: dNama,
        kontak: dKontak || null,
        nominalBulananRp: Number(dNominal) || 0,
        posTujuan: dPos || null,
        tanggalJatuhTempo: Number(dTgl) || 5,
        catatan: dCatatan || null,
        aktif: dAktif,
      })
      if (!res.ok) {
        setPesanGalat(res.error)
        return
      }
      setBukaDonatur(false)
      setPesanStatus('Data donatur tetap tersimpan.')
      router.refresh()
    })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Mustahik &amp; Donatur Tetap
            </h1>
            <Badge variant="outline" className="gap-1 text-xs">
              <Lock className="size-3" aria-hidden="true" />
              Privat DKM
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Direktori internal penerima manfaat ZISWAF/Kurban dan donatur rutin
            bulanan {namaMasjid}. Data ini tidak pernah tampil di TV maupun
            portal publik.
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Mustahik Aktif
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {data.ringkasan.mustahikAktif} KK
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Jiwa Tanggungan
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {data.ringkasan.totalJiwaMustahik} jiwa
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Donatur Tetap Aktif
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {data.ringkasan.donaturAktif} orang
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Komitmen Bulanan
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold tabular-nums">
            {formatRupiah(data.ringkasan.komitmenBulananRp)}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="mustahik" className="grid min-w-0 gap-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="mustahik" className="gap-1.5">
            <HandHeart className="size-4" aria-hidden="true" />
            <span>Direktori Mustahik ({data.mustahik.length})</span>
          </TabsTrigger>
          <TabsTrigger value="donatur" className="gap-1.5">
            <HeartHandshake className="size-4" aria-hidden="true" />
            <span>Donatur Tetap ({data.donatur.length})</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mustahik" className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
                <Input
                  value={cariMustahik}
                  onChange={(e) => setCariMustahik(e.target.value)}
                  placeholder="Cari nama atau alamat…"
                  className="pl-9"
                />
              </div>
              <SelectNative
                aria-label="Filter asnaf"
                wrapperClassName="w-auto"
                value={filterAsnaf}
                onChange={(e) => setFilterAsnaf(e.target.value)}
                className="min-h-10"
              >
                <option value="semua">Semua asnaf</option>
                {DAFTAR_ASNAF.map((a) => (
                  <option key={a} value={a}>
                    {LABEL_ASNAF[a]}
                  </option>
                ))}
              </SelectNative>
            </div>
            <Button
              type="button"
              className="min-h-11"
              onClick={() => bukaFormMustahik()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Mustahik</span>
            </Button>
          </div>

          {mustahikTersaring.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada data mustahik yang cocok.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {mustahikTersaring.map((m) => (
                <Card key={m.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{m.nama}</p>
                        <Badge variant="secondary">
                          {LABEL_ASNAF[m.asnaf]}
                        </Badge>
                        <Badge variant="outline">
                          {m.jumlahTanggungan} jiwa
                        </Badge>
                        {!m.aktif && (
                          <Badge variant="destructive">Nonaktif</Badge>
                        )}
                      </div>
                      {(m.alamat || m.kontak) && (
                        <p className="text-xs text-muted-foreground">
                          {[m.alamat, m.kontak].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {m.catatan && (
                        <p className="text-xs text-muted-foreground">
                          {m.catatan}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => bukaFormMustahik(m)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await hapusMustahikAction(m.id)
                            if (!res.ok) setPesanGalat(res.error)
                            else {
                              setPesanStatus(`Mustahik "${m.nama}" dihapus.`)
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

        <TabsContent value="donatur" className="grid min-w-0 gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
              <Input
                value={cariDonatur}
                onChange={(e) => setCariDonatur(e.target.value)}
                placeholder="Cari donatur atau pos tujuan…"
                className="pl-9"
              />
            </div>
            <Button
              type="button"
              className="min-h-11"
              onClick={() => bukaFormDonatur()}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Tambah Donatur Tetap</span>
            </Button>
          </div>

          {donaturTersaring.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Belum ada data donatur tetap.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {donaturTersaring.map((d) => (
                <Card key={d.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{d.nama}</p>
                        <Badge variant="secondary" className="tabular-nums">
                          {formatRupiah(d.nominalBulananRp)} / bulan
                        </Badge>
                        {d.posTujuan && (
                          <Badge variant="outline">{d.posTujuan}</Badge>
                        )}
                        {!d.aktif && (
                          <Badge variant="destructive">Nonaktif</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Jatuh tempo tgl {d.tanggalJatuhTempo} tiap bulan
                        {d.kontak ? ` · ${d.kontak}` : ''}
                      </p>
                      {d.catatan && (
                        <p className="text-xs text-muted-foreground">
                          {d.catatan}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => bukaFormDonatur(d)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await hapusDonaturTetapAction(d.id)
                            if (!res.ok) setPesanGalat(res.error)
                            else {
                              setPesanStatus(`Donatur "${d.nama}" dihapus.`)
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

      {/* Dialog Mustahik */}
      <Dialog open={bukaMustahik} onOpenChange={setBukaMustahik}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mId ? 'Edit Data Mustahik' : 'Tambah Mustahik Baru'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimMustahik} className="grid gap-3">
            <div className="grid gap-1">
              <Label htmlFor="m-nama">Nama Kepala Keluarga / Penerima</Label>
              <Input
                id="m-nama"
                required
                value={mNama}
                onChange={(e) => setMNama(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label htmlFor="m-asnaf">Golongan Asnaf</Label>
                <SelectNative
                  id="m-asnaf"
                  value={mAsnaf}
                  onChange={(e) => setMAsnaf(e.target.value as JenisAsnaf)}
                  className="min-h-10"
                >
                  {DAFTAR_ASNAF.map((a) => (
                    <option key={a} value={a}>
                      {LABEL_ASNAF[a]}
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div className="grid gap-1">
                <Label htmlFor="m-jiwa">Jumlah Tanggungan (jiwa)</Label>
                <Input
                  id="m-jiwa"
                  type="number"
                  min={1}
                  max={30}
                  value={mTanggungan}
                  onChange={(e) => setMTanggungan(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="m-alamat">Alamat / RT-RW</Label>
              <Input
                id="m-alamat"
                value={mAlamat}
                onChange={(e) => setMAlamat(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="m-kontak">No. HP / WhatsApp (Opsional)</Label>
              <Input
                id="m-kontak"
                value={mKontak}
                onChange={(e) => setMKontak(e.target.value)}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="m-catatan">Catatan</Label>
              <Textarea
                id="m-catatan"
                rows={2}
                value={mCatatan}
                onChange={(e) => setMCatatan(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-2.5">
              <Label htmlFor="m-aktif">Status Aktif</Label>
              <Switch
                id="m-aktif"
                checked={mAktif}
                onCheckedChange={setMAktif}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaMustahik(false)}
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

      {/* Dialog Donatur Tetap */}
      <Dialog open={bukaDonatur} onOpenChange={setBukaDonatur}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dId ? 'Edit Donatur Tetap' : 'Tambah Donatur Tetap'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimDonatur} className="grid gap-3">
            <div className="grid gap-1">
              <Label htmlFor="d-nama">Nama Donatur</Label>
              <Input
                id="d-nama"
                required
                value={dNama}
                onChange={(e) => setDNama(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label htmlFor="d-nominal">Komitmen Bulanan (Rp)</Label>
                <Input
                  id="d-nominal"
                  type="number"
                  min={0}
                  step={10000}
                  value={dNominal}
                  onChange={(e) => setDNominal(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="d-tgl">Tanggal Jatuh Tempo (1–28)</Label>
                <Input
                  id="d-tgl"
                  type="number"
                  min={1}
                  max={28}
                  value={dTgl}
                  onChange={(e) => setDTgl(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label htmlFor="d-pos">Pos Tujuan</Label>
                <Input
                  id="d-pos"
                  value={dPos}
                  onChange={(e) => setDPos(e.target.value)}
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor="d-kontak">No. HP / WhatsApp</Label>
                <Input
                  id="d-kontak"
                  value={dKontak}
                  onChange={(e) => setDKontak(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="d-catatan">Catatan</Label>
              <Textarea
                id="d-catatan"
                rows={2}
                value={dCatatan}
                onChange={(e) => setDCatatan(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-2.5">
              <Label htmlFor="d-aktif">Status Aktif</Label>
              <Switch
                id="d-aktif"
                checked={dAktif}
                onCheckedChange={setDAktif}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaDonatur(false)}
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
