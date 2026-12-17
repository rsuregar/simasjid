'use client'

import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  CheckCircle2,
  Download,
  ImagePlus,
  Package,
  Pencil,
  Plus,
  Search,
  Wrench,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { TombolSalinWa } from '#/components/admin/TombolSalinWa'
import { formatPesanWaPengingatInventaris } from '#/lib/admin/pesan-wa'
import type {
  BarangInventarisView,
  DataHalamanInventaris,
  PeminjamanInventarisView,
} from '#/lib/inventaris/baca'
import {
  KATEGORI_INVENTARIS,
  KONDISI_INVENTARIS,
  LABEL_KATEGORI_INVENTARIS,
  LABEL_KONDISI_INVENTARIS,
  LABEL_STATUS_PINJAM,
  LABEL_SUMBER_INVENTARIS,
  SUMBER_INVENTARIS,
  type KategoriInventaris,
  type KondisiInventaris,
  type SumberInventaris,
} from '#/lib/inventaris/skema'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  arsipkanBarangInventarisAction,
  aturWakafPublikAction,
  batalPeminjamanAction,
  catatPeminjamanAction,
  catatPerawatanAction,
  kembalikanPeminjamanAction,
  simpanBarangInventarisAction,
} from './actions'

type FormBarangState = {
  id?: number
  kode: string
  nama: string
  kategori: KategoriInventaris
  jumlah: string
  satuan: string
  kondisi: KondisiInventaris
  lokasi: string
  sumber: SumberInventaris
  tanggalPerolehan: string
  nilaiEstimasi: string
  fotoUrl: string
  catatan: string
}

function formBarangKosong(): FormBarangState {
  return {
    kode: '',
    nama: '',
    kategori: 'elektronik',
    jumlah: '1',
    satuan: 'unit',
    kondisi: 'baik',
    lokasi: '',
    sumber: 'kas',
    tanggalPerolehan: '',
    nilaiEstimasi: '',
    fotoUrl: '',
    catatan: '',
  }
}

function dariBarangKeForm(b: BarangInventarisView): FormBarangState {
  return {
    id: b.id,
    kode: b.kode,
    nama: b.nama,
    kategori: b.kategori,
    jumlah: String(b.jumlah),
    satuan: b.satuan,
    kondisi: b.kondisi,
    lokasi: b.lokasi,
    sumber: b.sumber,
    tanggalPerolehan: b.tanggalPerolehan ?? '',
    nilaiEstimasi: b.nilaiEstimasi !== null ? String(b.nilaiEstimasi) : '',
    fotoUrl: b.fotoUrl ?? '',
    catatan: b.catatan ?? '',
  }
}

function badgeKondisiKelas(kondisi: KondisiInventaris): string {
  switch (kondisi) {
    case 'baik':
      return 'border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] text-[var(--semantic-masuk-fg)]'
    case 'perlu_perbaikan':
      return 'border-[var(--semantic-warning-border)] bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)]'
    case 'rusak':
    case 'hilang':
      return 'border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger-fg)]'
  }
}

export function InventarisClient({ data }: { data: DataHalamanInventaris }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [cari, setCari] = useState('')
  const [filterKategori, setFilterKategori] = useState<string>('semua')
  const [filterKondisi, setFilterKondisi] = useState<string>('semua')
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)

  // Modal Tambah/Edit Barang
  const [bukaBarang, setBukaBarang] = useState(false)
  const [formBarang, setFormBarang] =
    useState<FormBarangState>(formBarangKosong)
  const [mengunggahFoto, setMengunggahFoto] = useState(false)
  const [galatBarang, setGalatBarang] = useState<string | null>(null)

  // Modal Arsipkan Barang
  const [targetArsip, setTargetArsip] = useState<BarangInventarisView | null>(
    null,
  )

  // Modal Catat Peminjaman
  const [bukaPinjam, setBukaPinjam] = useState(false)
  const [pinjamBarangId, setPinjamBarangId] = useState<string>('')
  const [peminjamNama, setPeminjamNama] = useState('')
  const [peminjamKontak, setPeminjamKontak] = useState('')
  const [pinjamJumlah, setPinjamJumlah] = useState('1')
  const [tanggalPinjam, setTanggalPinjam] = useState(data.hariIni)
  const [jatuhTempo, setJatuhTempo] = useState('')
  const [keperluan, setKeperluan] = useState('')
  const [galatPinjam, setGalatPinjam] = useState<string | null>(null)

  // Modal Kembalikan Barang
  const [targetKembali, setTargetKembali] =
    useState<PeminjamanInventarisView | null>(null)
  const [kondisiKembali, setKondisiKembali] =
    useState<KondisiInventaris>('baik')
  const [perbaruiKondisiBarang, setPerbaruiKondisiBarang] = useState(false)
  const [catatanKembali, setCatatanKembali] = useState('')
  const [galatKembali, setGalatKembali] = useState<string | null>(null)

  // Modal Catat Perawatan / Servis
  const [bukaRawat, setBukaRawat] = useState(false)
  const [rawatBarangId, setRawatBarangId] = useState<string>('')
  const [rawatJudul, setRawatJudul] = useState('')
  const [tanggalServis, setTanggalServis] = useState(data.hariIni)
  const [jadwalBerikutnya, setJadwalBerikutnya] = useState('')
  const [rawatBiaya, setRawatBiaya] = useState('')
  const [rawatPelaksana, setRawatPelaksana] = useState('')
  const [rawatCatatan, setRawatCatatan] = useState('')
  const [galatRawat, setGalatRawat] = useState<string | null>(null)

  const barangTersaring = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return data.barang.filter((b) => {
      if (filterKategori !== 'semua' && b.kategori !== filterKategori) {
        return false
      }
      if (filterKondisi !== 'semua' && b.kondisi !== filterKondisi) {
        return false
      }
      if (!q) return true
      return (
        b.nama.toLowerCase().includes(q) ||
        b.kode.toLowerCase().includes(q) ||
        b.lokasi.toLowerCase().includes(q)
      )
    })
  }, [data.barang, cari, filterKategori, filterKondisi])

  const barangBisaDipinjam = useMemo(
    () =>
      data.barang.filter(
        (b) =>
          b.tersedia > 0 && b.kondisi !== 'rusak' && b.kondisi !== 'hilang',
      ),
    [data.barang],
  )

  const barangTerpilihPinjam = useMemo(
    () => barangBisaDipinjam.find((b) => String(b.id) === pinjamBarangId),
    [barangBisaDipinjam, pinjamBarangId],
  )

  function bukaModalTambahBarang() {
    setFormBarang(formBarangKosong())
    setGalatBarang(null)
    setBukaBarang(true)
  }

  function bukaModalEditBarang(b: BarangInventarisView) {
    setFormBarang(dariBarangKeForm(b))
    setGalatBarang(null)
    setBukaBarang(true)
  }

  function bukaModalPinjam(barang?: BarangInventarisView) {
    const awal = barang ?? barangBisaDipinjam[0]
    setPinjamBarangId(awal ? String(awal.id) : '')
    setPeminjamNama('')
    setPeminjamKontak('')
    setPinjamJumlah('1')
    setTanggalPinjam(data.hariIni)
    setJatuhTempo('')
    setKeperluan('')
    setGalatPinjam(null)
    setBukaPinjam(true)
  }

  function bukaModalKembalikan(p: PeminjamanInventarisView) {
    setTargetKembali(p)
    setKondisiKembali('baik')
    setPerbaruiKondisiBarang(false)
    setCatatanKembali('')
    setGalatKembali(null)
  }

  function bukaModalPerawatan(barang?: BarangInventarisView) {
    const awal = barang ?? data.barang[0]
    setRawatBarangId(awal ? String(awal.id) : '')
    setRawatJudul('')
    setTanggalServis(data.hariIni)
    setJadwalBerikutnya('')
    setRawatBiaya('')
    setRawatPelaksana('')
    setRawatCatatan('')
    setGalatRawat(null)
    setBukaRawat(true)
  }

  async function unggahFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setMengunggahFoto(true)
    setGalatBarang(null)
    try {
      const fd = new FormData()
      fd.set('kategori', 'inventaris')
      fd.set('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = (await res.json()) as {
        ok?: boolean
        url?: string
        error?: string
      }
      if (!res.ok || !json.ok || !json.url) {
        setGalatBarang(json.error ?? 'Gagal mengunggah foto barang')
        return
      }
      setFormBarang((s) => ({ ...s, fotoUrl: json.url! }))
    } catch {
      setGalatBarang('Gagal terhubung saat mengunggah foto')
    } finally {
      setMengunggahFoto(false)
      e.target.value = ''
    }
  }

  function kirimSimpanBarang(e: React.FormEvent) {
    e.preventDefault()
    setGalatBarang(null)
    const jumlahNum = Number(formBarang.jumlah)
    const nilaiRaw = formBarang.nilaiEstimasi.trim()
    const nilaiEstimasi = nilaiRaw === '' ? null : Number(nilaiRaw)
    startTransition(async () => {
      const res = await simpanBarangInventarisAction({
        id: formBarang.id,
        kode: formBarang.kode || null,
        nama: formBarang.nama,
        kategori: formBarang.kategori,
        jumlah: jumlahNum,
        satuan: formBarang.satuan || 'unit',
        kondisi: formBarang.kondisi,
        lokasi: formBarang.lokasi,
        sumber: formBarang.sumber,
        tanggalPerolehan: formBarang.tanggalPerolehan || null,
        nilaiEstimasi,
        fotoUrl: formBarang.fotoUrl || null,
        catatan: formBarang.catatan || null,
      })
      if (!res.ok) {
        setGalatBarang(res.error)
        return
      }
      setBukaBarang(false)
      setPesanGalat(null)
      setPesanStatus(
        formBarang.id
          ? 'Data barang inventaris diperbarui.'
          : 'Barang baru berhasil ditambahkan ke inventaris.',
      )
      router.refresh()
    })
  }

  function konfirmasiArsip() {
    if (!targetArsip) return
    const id = targetArsip.id
    startTransition(async () => {
      const res = await arsipkanBarangInventarisAction(id)
      setTargetArsip(null)
      if (!res.ok) {
        setPesanGalat(res.error)
        setPesanStatus(null)
        return
      }
      setPesanGalat(null)
      setPesanStatus('Barang berhasil diarsipkan.')
      router.refresh()
    })
  }

  function kirimPeminjaman(e: React.FormEvent) {
    e.preventDefault()
    setGalatPinjam(null)
    startTransition(async () => {
      const res = await catatPeminjamanAction({
        barangId: Number(pinjamBarangId),
        peminjamNama,
        peminjamKontak: peminjamKontak || null,
        jumlah: Number(pinjamJumlah),
        tanggalPinjam,
        jatuhTempoKembali: jatuhTempo || null,
        keperluan: keperluan || null,
      })
      if (!res.ok) {
        setGalatPinjam(res.error)
        return
      }
      setBukaPinjam(false)
      setPesanGalat(null)
      setPesanStatus('Peminjaman barang berhasil dicatat.')
      router.refresh()
    })
  }

  function kirimKembalikan(e: React.FormEvent) {
    e.preventDefault()
    if (!targetKembali) return
    setGalatKembali(null)
    const id = targetKembali.id
    startTransition(async () => {
      const res = await kembalikanPeminjamanAction({
        id,
        kondisiKembali,
        perbaruiKondisiBarang,
        catatanKembali: catatanKembali || null,
      })
      if (!res.ok) {
        setGalatKembali(res.error)
        return
      }
      setTargetKembali(null)
      setPesanGalat(null)
      setPesanStatus('Pengembalian barang telah dicatat.')
      router.refresh()
    })
  }

  function batalkanPinjaman(id: number) {
    startTransition(async () => {
      const res = await batalPeminjamanAction(id)
      if (!res.ok) {
        setPesanGalat(res.error)
        setPesanStatus(null)
        return
      }
      setPesanGalat(null)
      setPesanStatus('Catatan peminjaman dibatalkan.')
      router.refresh()
    })
  }

  function kirimPerawatan(e: React.FormEvent) {
    e.preventDefault()
    setGalatRawat(null)
    const biayaRaw = rawatBiaya.trim()
    startTransition(async () => {
      const res = await catatPerawatanAction({
        barangId: Number(rawatBarangId),
        judul: rawatJudul,
        tanggalServis,
        jadwalBerikutnya: jadwalBerikutnya || null,
        biaya: biayaRaw === '' ? null : Number(biayaRaw),
        pelaksana: rawatPelaksana || null,
        catatan: rawatCatatan || null,
      })
      if (!res.ok) {
        setGalatRawat(res.error)
        return
      }
      setBukaRawat(false)
      setPesanGalat(null)
      setPesanStatus('Catatan perawatan barang berhasil disimpan.')
      router.refresh()
    })
  }

  const { ringkasan } = data
  const jumlahWakaf = data.barang.filter((b) => b.sumber === 'wakaf').length

  function ubahWakafPublik(nilai: boolean) {
    startTransition(async () => {
      const res = await aturWakafPublikAction(nilai)
      if (!res.ok) {
        setPesanGalat(res.error)
        setPesanStatus(null)
        return
      }
      setPesanGalat(null)
      setPesanStatus(
        nilai
          ? 'Ringkasan aset wakaf kini tampil di portal publik jamaah (tanpa nilai & data peminjam).'
          : 'Ringkasan aset wakaf disembunyikan dari portal publik.',
      )
      router.refresh()
    })
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Inventaris &amp; Aset Masjid
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Catat barang milik masjid &amp; wakaf, peminjaman warga, serta
            jadwal perawatan berkala.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:shrink-0">
          <Button asChild variant="outline" className="min-h-11 flex-1 sm:flex-none">
            <a href="/admin/inventaris/ekspor">
              <Download className="size-4" aria-hidden="true" />
              <span>Ekspor CSV</span>
            </a>
          </Button>
          <Button
            type="button"
            onClick={bukaModalTambahBarang}
            className="min-h-11 flex-1 sm:flex-none"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah barang</span>
          </Button>
        </div>
      </div>

      <Card className="border-primary/20 bg-muted/25">
        <CardContent className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Label
              htmlFor="sakelar-wakaf-publik"
              className="text-sm font-semibold text-foreground"
            >
              Tampilkan ringkasan aset wakaf di portal publik ({jumlahWakaf}{' '}
              aset wakaf)
            </Label>
            <p className="text-xs text-muted-foreground">
              Hanya menampilkan kode, nama, jumlah, kondisi, dan lokasi — nilai
              estimasi, catatan, dan data peminjam tetap privat.
            </p>
          </div>
          <Switch
            id="sakelar-wakaf-publik"
            checked={data.tampilkanWakafPublik}
            disabled={isPending}
            onCheckedChange={ubahWakafPublik}
          />
        </CardContent>
      </Card>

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

      {(ringkasan.pinjamanTerlambat > 0 || ringkasan.servisJatuhTempo > 0) && (
        <Alert variant="warning">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {ringkasan.pinjamanTerlambat > 0 && (
                <span>
                  <strong>{ringkasan.pinjamanTerlambat}</strong> peminjaman
                  melewati jatuh tempo pengembalian.
                </span>
              )}
              {ringkasan.servisJatuhTempo > 0 && (
                <span>
                  <strong>{ringkasan.servisJatuhTempo}</strong> barang mendekati
                  atau melewati jadwal perawatan berkala.
                </span>
              )}
            </div>
            <TombolSalinWa
              teks={formatPesanWaPengingatInventaris({
                pinjamanTerlambat: data.peminjaman
                  .filter((p) => p.terlambat)
                  .map((p) => ({
                    barangNama: p.barangNama,
                    peminjamNama: p.peminjamNama,
                    jatuhTempoKembali: p.jatuhTempoKembali,
                  })),
                servisJatuhTempo: data.perawatan
                  .filter((r) => r.jatuhTempo)
                  .map((r) => ({
                    barangNama: r.barangNama,
                    judul: r.judul,
                    jadwalBerikutnya: r.jadwalBerikutnya,
                  })),
              })}
              label="Salin Pengingat WA"
              className="min-h-9 shrink-0 bg-background"
            />
          </AlertDescription>
        </Alert>
      )}

      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-5">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardDescription>Total Aset</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {ringkasan.totalUnit}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {ringkasan.totalJenis} jenis barang aktif
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Kondisi Baik</CardDescription>
            <CardTitle className="text-2xl text-[var(--semantic-masuk-fg)] tabular-nums">
              {ringkasan.unitBaik}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Siap digunakan
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Perlu Perhatian</CardDescription>
            <CardTitle className="text-2xl text-[var(--semantic-warning-fg)] tabular-nums">
              {ringkasan.unitPerluPerhatian}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Perlu perbaikan / rusak / hilang
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sedang Dipinjam</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {ringkasan.sedangDipinjam}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {ringkasan.pinjamanAktif} transaksi aktif
            {ringkasan.pinjamanTerlambat > 0
              ? ` · ${ringkasan.pinjamanTerlambat} terlambat`
              : ''}
          </CardContent>
        </Card>
        <Card className="col-span-2 min-w-0 lg:col-span-1">
          <CardHeader className="pb-2">
            <CardDescription>Estimasi Nilai</CardDescription>
            <CardTitle className="break-words text-xl tabular-nums">
              {formatRupiah(ringkasan.totalNilaiEstimasi)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Akumulasi aset tercatat
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="aset" className="grid min-w-0 gap-5">
        <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="w-full max-w-full justify-start overflow-x-auto sm:w-fit">
            <TabsTrigger value="aset" className="shrink-0 gap-1.5 px-2.5 sm:px-3">
              <Package className="size-4" aria-hidden="true" />
              <span>Aset ({data.barang.length})</span>
            </TabsTrigger>
            <TabsTrigger value="peminjaman" className="shrink-0 gap-1.5 px-2.5 sm:px-3">
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              <span>Pinjam ({ringkasan.pinjamanAktif})</span>
            </TabsTrigger>
            <TabsTrigger value="perawatan" className="shrink-0 gap-1.5 px-2.5 sm:px-3">
              <Wrench className="size-4" aria-hidden="true" />
              <span>Rawat ({data.perawatan.length})</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex w-full flex-wrap gap-2 lg:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 flex-1 sm:flex-none"
              disabled={barangBisaDipinjam.length === 0}
              onClick={() => bukaModalPinjam()}
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              <span>Catat peminjaman</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-10 flex-1 sm:flex-none"
              disabled={data.barang.length === 0}
              onClick={() => bukaModalPerawatan()}
            >
              <Wrench className="size-4" aria-hidden="true" />
              <span>Catat perawatan</span>
            </Button>
          </div>
        </div>

        <TabsContent value="aset" className="grid min-w-0 gap-4">
          <Card className="min-w-0">
            <CardContent className="grid min-w-0 gap-3 pt-6 sm:grid-cols-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={cari}
                  onChange={(e) => setCari(e.target.value)}
                  placeholder="Cari nama, kode, atau lokasi…"
                  aria-label="Cari barang inventaris"
                  className="pl-9"
                />
              </div>

              <Select value={filterKategori} onValueChange={setFilterKategori}>
                <SelectTrigger aria-label="Filter kategori">
                  <SelectValue placeholder="Semua kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semua">Semua kategori</SelectItem>
                  {KATEGORI_INVENTARIS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {LABEL_KATEGORI_INVENTARIS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterKondisi} onValueChange={setFilterKondisi}>
                <SelectTrigger aria-label="Filter kondisi">
                  <SelectValue placeholder="Semua kondisi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="semua">Semua kondisi</SelectItem>
                  {KONDISI_INVENTARIS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {LABEL_KONDISI_INVENTARIS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {barangTersaring.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Package
                  className="size-10 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    {data.barang.length === 0
                      ? 'Belum ada barang inventaris tercatat'
                      : 'Tidak ada barang yang cocok dengan filter'}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {data.barang.length === 0
                      ? 'Mulai catat AC, sound system, karpet, perlengkapan jenazah, atau barang wakaf masjid.'
                      : 'Ubah kata kunci pencarian atau filter kategori/kondisi.'}
                  </p>
                </div>
                {data.barang.length === 0 && (
                  <Button
                    type="button"
                    onClick={bukaModalTambahBarang}
                    className="min-h-11"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    <span>Tambah barang pertama</span>
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid min-w-0 gap-3">
              {barangTersaring.map((b) => (
                <Card key={b.id} data-testid={`barang-${b.kode}`} className="min-w-0">
                  <CardContent className="flex min-w-0 flex-col gap-4 pt-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                      {b.fotoUrl ? (
                        <div className="size-16 shrink-0 overflow-hidden rounded-lg border bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={b.fotoUrl}
                            alt={b.nama}
                            className="size-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border bg-muted/60 text-muted-foreground">
                          <Package className="size-6" aria-hidden="true" />
                        </div>
                      )}

                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                            {b.kode}
                          </span>
                          <h2 className="text-base font-semibold text-foreground">
                            {b.nama}
                          </h2>
                          <Badge
                            variant="outline"
                            className={badgeKondisiKelas(b.kondisi)}
                          >
                            {LABEL_KONDISI_INVENTARIS[b.kondisi]}
                          </Badge>
                          {b.servisJatuhTempo && (
                            <Badge
                              variant="outline"
                              className="border-[var(--semantic-warning-border)] bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)]"
                            >
                              Jadwal servis {b.servisBerikutnya}
                            </Badge>
                          )}
                        </div>

                        <p className="text-sm text-muted-foreground">
                          {LABEL_KATEGORI_INVENTARIS[b.kategori]}
                          {b.lokasi ? ` · ${b.lokasi}` : ''} ·{' '}
                          {LABEL_SUMBER_INVENTARIS[b.sumber]}
                          {b.nilaiEstimasi !== null
                            ? ` · ${formatRupiah(b.nilaiEstimasi)}`
                            : ''}
                        </p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Stok: {b.tersedia}/{b.jumlah} {b.satuan} tersedia
                          </span>
                          {b.sedangDipinjam > 0 && (
                            <span className="font-medium text-[var(--semantic-warning-fg)]">
                              {b.sedangDipinjam} {b.satuan} dipinjam
                            </span>
                          )}
                          {b.servisTerakhir && (
                            <span>Servis terakhir: {b.servisTerakhir}</span>
                          )}
                          {b.tanggalPerolehan && (
                            <span>Perolehan: {b.tanggalPerolehan}</span>
                          )}
                        </div>
                        {b.catatan && (
                          <p className="text-xs text-muted-foreground">
                            {b.catatan}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-10"
                        disabled={
                          b.tersedia <= 0 ||
                          b.kondisi === 'rusak' ||
                          b.kondisi === 'hilang'
                        }
                        onClick={() => bukaModalPinjam(b)}
                      >
                        <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                        <span>Pinjam</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-10"
                        onClick={() => bukaModalPerawatan(b)}
                      >
                        <Wrench className="size-3.5" aria-hidden="true" />
                        <span>Servis</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-10"
                        onClick={() => bukaModalEditBarang(b)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Ubah</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-10 text-muted-foreground hover:text-destructive"
                        onClick={() => setTargetArsip(b)}
                      >
                        <Archive className="size-3.5" aria-hidden="true" />
                        <span>Arsipkan</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="peminjaman" className="grid gap-3">
          {data.peminjaman.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <ArrowLeftRight
                  className="size-10 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="font-semibold text-foreground">
                  Belum ada catatan peminjaman barang
                </p>
                <p className="text-sm text-muted-foreground">
                  Catat peminjaman tenda, sound portable, atau perlengkapan
                  jenazah agar mudah dipantau pengembaliannya.
                </p>
              </CardContent>
            </Card>
          ) : (
            data.peminjaman.map((p) => (
              <Card key={p.id}>
                <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                        {p.barangKode}
                      </span>
                      <span className="font-semibold text-foreground">
                        {p.barangNama} ({p.jumlah} {p.barangSatuan})
                      </span>
                      <Badge
                        variant={
                          p.terlambat
                            ? 'destructive'
                            : p.status === 'dipinjam'
                              ? 'outline'
                              : 'secondary'
                        }
                      >
                        {p.terlambat
                          ? 'Terlambat'
                          : LABEL_STATUS_PINJAM[p.status]}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Peminjam: <strong className="text-foreground">{p.peminjamNama}</strong>
                      {p.peminjamKontak ? ` (${p.peminjamKontak})` : ''}
                      {p.keperluan ? ` · ${p.keperluan}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Pinjam: {p.tanggalPinjam}
                      {p.jatuhTempoKembali
                        ? ` · Target kembali: ${p.jatuhTempoKembali}`
                        : ''}
                      {p.kondisiKembali
                        ? ` · Kondisi kembali: ${LABEL_KONDISI_INVENTARIS[p.kondisiKembali]}`
                        : ''}
                      {p.catatanKembali ? ` (${p.catatanKembali})` : ''}
                    </p>
                  </div>

                  {p.status === 'dipinjam' && (
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="min-h-10"
                        disabled={isPending}
                        onClick={() => bukaModalKembalikan(p)}
                      >
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        <span>Tandai kembali</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="min-h-10 text-muted-foreground"
                        disabled={isPending}
                        onClick={() => batalkanPinjaman(p.id)}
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

        <TabsContent value="perawatan" className="grid gap-3">
          {data.perawatan.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Wrench
                  className="size-10 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="font-semibold text-foreground">
                  Belum ada riwayat perawatan berkala
                </p>
                <p className="text-sm text-muted-foreground">
                  Catat jadwal cuci AC, servis sound system, atau perawatan
                  karpet untuk mendapat pengingat otomatis di Beranda.
                </p>
              </CardContent>
            </Card>
          ) : (
            data.perawatan.map((r) => (
              <Card key={r.id}>
                <CardContent className="flex flex-col gap-2 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                        {r.barangKode}
                      </span>
                      <span className="font-semibold text-foreground">
                        {r.judul}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        · {r.barangNama}
                      </span>
                      {r.jatuhTempo && (
                        <Badge
                          variant="outline"
                          className="border-[var(--semantic-warning-border)] bg-[var(--semantic-warning-bg)] text-[var(--semantic-warning-fg)]"
                        >
                          Perlu servis ulang ({r.jadwalBerikutnya})
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Tanggal servis: {r.tanggalServis}
                      {r.jadwalBerikutnya
                        ? ` · Jadwal berikutnya: ${r.jadwalBerikutnya}`
                        : ''}
                      {r.pelaksana ? ` · Pelaksana: ${r.pelaksana}` : ''}
                      {r.biaya !== null ? ` · Biaya: ${formatRupiah(r.biaya)}` : ''}
                    </p>
                    {r.catatan && (
                      <p className="text-xs text-muted-foreground">
                        {r.catatan}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Tambah / Ubah Barang */}
      <Dialog open={bukaBarang} onOpenChange={setBukaBarang}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {formBarang.id ? 'Ubah Barang Inventaris' : 'Tambah Barang Inventaris'}
            </DialogTitle>
            <DialogDescription>
              Kosongkan kode barang untuk penomoran otomatis (mis. INV-001).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimSimpanBarang} className="grid gap-4">
            {galatBarang && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatBarang}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-kode">Kode (opsional)</Label>
                <Input
                  id="inv-kode"
                  value={formBarang.kode}
                  onChange={(e) =>
                    setFormBarang((s) => ({ ...s, kode: e.target.value }))
                  }
                  placeholder="INV-001"
                />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="inv-nama">Nama barang</Label>
                <Input
                  id="inv-nama"
                  required
                  value={formBarang.nama}
                  onChange={(e) =>
                    setFormBarang((s) => ({ ...s, nama: e.target.value }))
                  }
                  placeholder="mis. AC Split Daikin 2 PK"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-kategori">Kategori</Label>
                <Select
                  value={formBarang.kategori}
                  onValueChange={(v) =>
                    setFormBarang((s) => ({
                      ...s,
                      kategori: v as KategoriInventaris,
                    }))
                  }
                >
                  <SelectTrigger id="inv-kategori">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KATEGORI_INVENTARIS.map((k) => (
                      <SelectItem key={k} value={k}>
                        {LABEL_KATEGORI_INVENTARIS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-kondisi">Kondisi</Label>
                <Select
                  value={formBarang.kondisi}
                  onValueChange={(v) =>
                    setFormBarang((s) => ({
                      ...s,
                      kondisi: v as KondisiInventaris,
                    }))
                  }
                >
                  <SelectTrigger id="inv-kondisi">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {KONDISI_INVENTARIS.map((k) => (
                      <SelectItem key={k} value={k}>
                        {LABEL_KONDISI_INVENTARIS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-jumlah">Jumlah</Label>
                <Input
                  id="inv-jumlah"
                  type="number"
                  min={1}
                  required
                  value={formBarang.jumlah}
                  onChange={(e) =>
                    setFormBarang((s) => ({ ...s, jumlah: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-satuan">Satuan</Label>
                <Input
                  id="inv-satuan"
                  required
                  value={formBarang.satuan}
                  onChange={(e) =>
                    setFormBarang((s) => ({ ...s, satuan: e.target.value }))
                  }
                  placeholder="unit / buah / set"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-sumber">Sumber</Label>
                <Select
                  value={formBarang.sumber}
                  onValueChange={(v) =>
                    setFormBarang((s) => ({
                      ...s,
                      sumber: v as SumberInventaris,
                    }))
                  }
                >
                  <SelectTrigger id="inv-sumber">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUMBER_INVENTARIS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {LABEL_SUMBER_INVENTARIS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="inv-lokasi">Lokasi / ruangan</Label>
                <Input
                  id="inv-lokasi"
                  value={formBarang.lokasi}
                  onChange={(e) =>
                    setFormBarang((s) => ({ ...s, lokasi: e.target.value }))
                  }
                  placeholder="Ruang Utama"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-tanggal">Tgl. perolehan</Label>
                <Input
                  id="inv-tanggal"
                  type="date"
                  value={formBarang.tanggalPerolehan}
                  onChange={(e) =>
                    setFormBarang((s) => ({
                      ...s,
                      tanggalPerolehan: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="inv-nilai">Estimasi nilai (Rp)</Label>
                <Input
                  id="inv-nilai"
                  type="number"
                  min={0}
                  value={formBarang.nilaiEstimasi}
                  onChange={(e) =>
                    setFormBarang((s) => ({
                      ...s,
                      nilaiEstimasi: e.target.value,
                    }))
                  }
                  placeholder="0"
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="inv-foto">Foto barang (opsional, maks. 1 MB)</Label>
              <div className="flex flex-wrap items-center gap-3">
                {formBarang.fotoUrl && (
                  <div className="size-14 overflow-hidden rounded-lg border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formBarang.fotoUrl}
                      alt="Pratinjau barang"
                      className="size-full object-cover"
                    />
                  </div>
                )}
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
                  <ImagePlus className="size-4" aria-hidden="true" />
                  <span>{mengunggahFoto ? 'Mengunggah…' : 'Pilih gambar'}</span>
                  <input
                    id="inv-foto"
                    type="file"
                    accept="image/webp,image/jpeg,image/png"
                    className="sr-only"
                    disabled={mengunggahFoto}
                    onChange={unggahFoto}
                  />
                </label>
                {formBarang.fotoUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFormBarang((s) => ({ ...s, fotoUrl: '' }))}
                  >
                    Hapus foto
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="inv-catatan">Catatan</Label>
              <Textarea
                id="inv-catatan"
                rows={2}
                value={formBarang.catatan}
                onChange={(e) =>
                  setFormBarang((s) => ({ ...s, catatan: e.target.value }))
                }
                placeholder="Nomor seri, garansi, atau keterangan tambahan"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaBarang(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || mengunggahFoto}>
                {isPending ? 'Menyimpan…' : 'Simpan barang'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Arsipkan Barang */}
      <Dialog
        open={targetArsip !== null}
        onOpenChange={(open) => {
          if (!open) setTargetArsip(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Arsipkan barang inventaris?</DialogTitle>
            <DialogDescription>
              Barang <strong>{targetArsip?.nama}</strong> ({targetArsip?.kode})
              akan disembunyikan dari daftar aktif, sementara riwayat peminjaman
              dan perawatannya tetap tersimpan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setTargetArsip(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={konfirmasiArsip}
            >
              {isPending ? 'Mengarsipkan…' : 'Arsipkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Catat Peminjaman */}
      <Dialog open={bukaPinjam} onOpenChange={setBukaPinjam}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Catat Peminjaman Barang</DialogTitle>
            <DialogDescription>
              Stok barang otomatis berkurang sampai pengembalian dicatat.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimPeminjaman} className="grid gap-4">
            {galatPinjam && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatPinjam}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="pinjam-barang">Barang</Label>
              <Select value={pinjamBarangId} onValueChange={setPinjamBarangId}>
                <SelectTrigger id="pinjam-barang">
                  <SelectValue placeholder="Pilih barang tersedia" />
                </SelectTrigger>
                <SelectContent>
                  {barangBisaDipinjam.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.kode} · {b.nama} (tersedia {b.tersedia} {b.satuan})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="pinjam-nama">Nama peminjam</Label>
                <Input
                  id="pinjam-nama"
                  required
                  value={peminjamNama}
                  onChange={(e) => setPeminjamNama(e.target.value)}
                  placeholder="mis. Bpk. Ahmad (RT 03)"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pinjam-kontak">Kontak / WA (opsional)</Label>
                <Input
                  id="pinjam-kontak"
                  value={peminjamKontak}
                  onChange={(e) => setPeminjamKontak(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="pinjam-jumlah">Jumlah</Label>
                <Input
                  id="pinjam-jumlah"
                  type="number"
                  min={1}
                  max={barangTerpilihPinjam?.tersedia ?? 1}
                  required
                  value={pinjamJumlah}
                  onChange={(e) => setPinjamJumlah(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pinjam-tgl">Tgl. pinjam</Label>
                <Input
                  id="pinjam-tgl"
                  type="date"
                  required
                  value={tanggalPinjam}
                  onChange={(e) => setTanggalPinjam(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="pinjam-tempo">Target kembali</Label>
                <Input
                  id="pinjam-tempo"
                  type="date"
                  value={jatuhTempo}
                  onChange={(e) => setJatuhTempo(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="pinjam-keperluan">Keperluan (opsional)</Label>
              <Input
                id="pinjam-keperluan"
                value={keperluan}
                onChange={(e) => setKeperluan(e.target.value)}
                placeholder="mis. Pengajian warga / pengurusan jenazah"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaPinjam(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || !pinjamBarangId}>
                {isPending ? 'Menyimpan…' : 'Simpan peminjaman'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Kembalikan Barang */}
      <Dialog
        open={targetKembali !== null}
        onOpenChange={(open) => {
          if (!open) setTargetKembali(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Pengembalian Barang</DialogTitle>
            <DialogDescription>
              {targetKembali?.barangNama} ({targetKembali?.jumlah}{' '}
              {targetKembali?.barangSatuan}) oleh {targetKembali?.peminjamNama}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimKembalikan} className="grid gap-4">
            {galatKembali && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatKembali}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="kembali-kondisi">Kondisi saat kembali</Label>
              <Select
                value={kondisiKembali}
                onValueChange={(v) =>
                  setKondisiKembali(v as KondisiInventaris)
                }
              >
                <SelectTrigger id="kembali-kondisi">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KONDISI_INVENTARIS.map((k) => (
                    <SelectItem key={k} value={k}>
                      {LABEL_KONDISI_INVENTARIS[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="grid gap-0.5">
                <Label htmlFor="kembali-perbarui">
                  Perbarui kondisi barang utama
                </Label>
                <span className="text-xs text-muted-foreground">
                  Aktifkan bila kondisi barang berubah (mis. perlu perbaikan).
                </span>
              </div>
              <Switch
                id="kembali-perbarui"
                checked={perbaruiKondisiBarang}
                onCheckedChange={setPerbaruiKondisiBarang}
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="kembali-catatan">Catatan pengembalian</Label>
              <Textarea
                id="kembali-catatan"
                rows={2}
                value={catatanKembali}
                onChange={(e) => setCatatanKembali(e.target.value)}
                placeholder="Opsional"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTargetKembali(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Menyimpan…' : 'Simpan pengembalian'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Catat Perawatan / Servis */}
      <Dialog open={bukaRawat} onOpenChange={setBukaRawat}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Catat Perawatan / Servis Barang</DialogTitle>
            <DialogDescription>
              Isi jadwal servis berikutnya untuk memunculkan pengingat otomatis
              di Beranda Admin 7 hari sebelumnya.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimPerawatan} className="grid gap-4">
            {galatRawat && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatRawat}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="rawat-barang">Barang</Label>
              <Select value={rawatBarangId} onValueChange={setRawatBarangId}>
                <SelectTrigger id="rawat-barang">
                  <SelectValue placeholder="Pilih barang" />
                </SelectTrigger>
                <SelectContent>
                  {data.barang.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.kode} · {b.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="rawat-judul">Kegiatan perawatan / servis</Label>
              <Input
                id="rawat-judul"
                required
                value={rawatJudul}
                onChange={(e) => setRawatJudul(e.target.value)}
                placeholder="mis. Cuci berkala & cek freon"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="rawat-tgl">Tanggal servis</Label>
                <Input
                  id="rawat-tgl"
                  type="date"
                  required
                  value={tanggalServis}
                  onChange={(e) => setTanggalServis(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rawat-berikut">
                  Jadwal berikutnya (opsional)
                </Label>
                <Input
                  id="rawat-berikut"
                  type="date"
                  value={jadwalBerikutnya}
                  onChange={(e) => setJadwalBerikutnya(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="rawat-biaya">Biaya (Rp, opsional)</Label>
                <Input
                  id="rawat-biaya"
                  type="number"
                  min={0}
                  value={rawatBiaya}
                  onChange={(e) => setRawatBiaya(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="rawat-pelaksana">
                  Teknisi / vendor (opsional)
                </Label>
                <Input
                  id="rawat-pelaksana"
                  value={rawatPelaksana}
                  onChange={(e) => setRawatPelaksana(e.target.value)}
                  placeholder="mis. CV Sejuk Mandiri"
                />
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="rawat-catatan">Catatan</Label>
              <Textarea
                id="rawat-catatan"
                rows={2}
                value={rawatCatatan}
                onChange={(e) => setRawatCatatan(e.target.value)}
                placeholder="Hasil pemeriksaan atau suku cadang yang diganti"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaRawat(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || !rawatBarangId}>
                {isPending ? 'Menyimpan…' : 'Simpan perawatan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
