'use client'

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Download,
  HandHeart,
  Plus,
  Printer,
  Tv,
  Users,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { TombolSalinWa } from '#/components/admin/TombolSalinWa'
import { formatPesanWaKurban, formatPesanWaZakat } from '#/lib/admin/pesan-wa'
import { formatRupiah } from '#/lib/kas/format'
import type { DataHalamanZiswaf } from '#/lib/ziswaf/baca'
import {
  ASNAF_ZAKAT,
  BENTUK_ZAKAT,
  JENIS_HEWAN_KURBAN,
  JENIS_ZAKAT,
  LABEL_ASNAF_ZAKAT,
  LABEL_JENIS_HEWAN,
  LABEL_JENIS_ZAKAT,
  LABEL_STATUS_BAYAR_KURBAN,
  LABEL_STATUS_HEWAN,
  formatKgDariGram,
  type AsnafZakat,
  type BentukZakat,
  type JenisHewanKurban,
  type JenisZakat,
  type StatusBayarKurban,
} from '#/lib/ziswaf/skema'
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
  DialogCetakZiswaf,
  type DokumenCetakZiswaf,
} from './LembarCetakZiswaf'
import {
  aturTampilTvKurbanAction,
  aturTampilTvZakatAction,
  batalPesertaKurbanAction,
  batalZakatSalurAction,
  batalZakatTerimaAction,
  buatKurbanPeriodeAction,
  buatZakatPeriodeAction,
  catatDistribusiKurbanAction,
  catatZakatSalurAction,
  catatZakatTerimaAction,
  daftarPesertaKurbanAction,
  lunasiPesertaKurbanAction,
  tambahHewanKurbanAction,
  tandaiTerkirimDistribusiAction,
  tandaiTersalurkanZakatAction,
  ubahStatusHewanKurbanAction,
} from './actions'

type TargetBatal =
  | { jenis: 'zakat-terima'; id: number; label: string }
  | { jenis: 'zakat-salur'; id: number; label: string }
  | { jenis: 'kurban-peserta'; id: number; label: string }

export function ZiswafClient({
  data,
  namaMasjid = 'Masjid',
}: {
  data: DataHalamanZiswaf
  namaMasjid?: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [tabAktif, setTabAktif] = useState<'zakat' | 'kurban'>('zakat')
  const [pesanStatus, setPesanStatus] = useState<string | null>(null)
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)
  const [dokumenCetak, setDokumenCetak] = useState<DokumenCetakZiswaf | null>(
    null,
  )

  const periodeZakatAktif =
    data.zakat.daftarPeriode.find((p) => p.id === data.zakat.periodeAktifId) ??
    null
  const periodeKurbanAktif =
    data.kurban.daftarPeriode.find(
      (p) => p.id === data.kurban.periodeAktifId,
    ) ?? null

  // Dialog Buat Periode Zakat
  const [bukaPeriodeZakat, setBukaPeriodeZakat] = useState(false)
  const [zPeriodeNama, setZPeriodeNama] = useState('Zakat Fitrah 1448 H')
  const [zPeriodeTahun, setZPeriodeTahun] = useState('1448 H')
  const [zStandarBerasKg, setZStandarBerasKg] = useState('2.5')
  const [zStandarUang, setZStandarUang] = useState('45000')
  const [zTampilTv, setZTampilTv] = useState(false)
  const [galatDialog, setGalatDialog] = useState<string | null>(null)

  // Dialog Catat Penerimaan Zakat
  const [bukaTerima, setBukaTerima] = useState(false)
  const [tJenis, setTJenis] = useState<JenisZakat>('fitrah')
  const [tBentuk, setTBentuk] = useState<BentukZakat>('beras')
  const [tNama, setTNama] = useState('')
  const [tJiwa, setTJiwa] = useState('1')
  const [tBerasKg, setTBerasKg] = useState('2.5')
  const [tNominal, setTNominal] = useState('45000')
  const [tTanggal, setTTanggal] = useState(data.hariIni)
  const [tCatatan, setTCatatan] = useState('')

  // Dialog Catat Penyaluran Zakat
  const [bukaSalur, setBukaSalur] = useState(false)
  const [sNama, setSNama] = useState('')
  const [sAsnaf, setSAsnaf] = useState<AsnafZakat>('fakir')
  const [sBerasKg, setSBerasKg] = useState('2.5')
  const [sNominal, setSNominal] = useState('0')
  const [sTanggal, setSTanggal] = useState(data.hariIni)
  const [sStatus, setSStatus] = useState<'terjadwal' | 'tersalurkan'>(
    'tersalurkan',
  )
  const [sCatatan, setSCatatan] = useState('')

  // Dialog Buat Periode Kurban
  const [bukaPeriodeKurban, setBukaPeriodeKurban] = useState(false)
  const [kPeriodeNama, setKPeriodeNama] = useState('Idul Adha 1448 H')
  const [kPeriodeTahun, setKPeriodeTahun] = useState('1448 H')
  const [kHargaSapi, setKHargaSapi] = useState('3200000')
  const [kHargaKambing, setKHargaKambing] = useState('3000000')
  const [kTampilTv, setKTampilTv] = useState(false)

  // Dialog Tambah Hewan Kurban
  const [bukaHewan, setBukaHewan] = useState(false)
  const [hJenis, setHJenis] = useState<JenisHewanKurban>('sapi')
  const [hKode, setHKode] = useState('')
  const [hHarga, setHHarga] = useState('')
  const [hCatatan, setHCatatan] = useState('')

  // Dialog Daftar Peserta Kurban
  const [bukaPeserta, setBukaPeserta] = useState(false)
  const [pHewanId, setPHewanId] = useState('')
  const [pNama, setPNama] = useState('')
  const [pAtasNama, setPAtasNama] = useState('')
  const [pKontak, setPKontak] = useState('')
  const [pNominal, setPNominal] = useState('3200000')
  const [pStatusBayar, setPStatusBayar] =
    useState<StatusBayarKurban>('belum_lunas')
  const [pTanggal, setPTanggal] = useState(data.hariIni)
  const [pCatatan, setPCatatan] = useState('')

  // Dialog Distribusi Kurban
  const [bukaDist, setBukaDist] = useState(false)
  const [dKelompok, setDKelompok] = useState('')
  const [dPaket, setDPaket] = useState('10')
  const [dGram, setDGram] = useState('1000')
  const [dCatatan, setDCatatan] = useState('')

  // Dialog Batalkan Catatan (void-only)
  const [targetBatal, setTargetBatal] = useState<TargetBatal | null>(null)
  const [alasanBatal, setAlasanBatal] = useState('')

  const hewanTerbuka = data.kurban.hewan.filter(
    (h) => h.status === 'terbuka' && h.terisi < h.kapasitasPeserta,
  )

  function selesaiSukses(pesan: string) {
    setPesanGalat(null)
    setPesanStatus(pesan)
    setGalatDialog(null)
    router.refresh()
  }

  function gagalHalaman(pesan: string) {
    setPesanStatus(null)
    setPesanGalat(pesan)
  }

  function bukaDialogTerima() {
    setGalatDialog(null)
    const stdKg = ((periodeZakatAktif?.standarBerasGram ?? 2500) / 1000).toString()
    const stdRp = String(periodeZakatAktif?.standarUangRp ?? 45000)
    setTJenis('fitrah')
    setTBentuk('beras')
    setTNama('')
    setTJiwa('1')
    setTBerasKg(stdKg)
    setTNominal(stdRp)
    setTTanggal(data.hariIni)
    setTCatatan('')
    setBukaTerima(true)
  }

  function ubahJiwa(jiwaBaru: string) {
    setTJiwa(jiwaBaru)
    const n = Math.max(1, Math.floor(Number(jiwaBaru) || 1))
    if (tJenis === 'fitrah' && periodeZakatAktif) {
      setTBerasKg(String((periodeZakatAktif.standarBerasGram * n) / 1000))
      setTNominal(String(periodeZakatAktif.standarUangRp * n))
    }
  }

  function bukaDialogPeserta(hewanIdAwal?: number) {
    setGalatDialog(null)
    const target =
      data.kurban.hewan.find((h) => h.id === hewanIdAwal) ?? hewanTerbuka[0]
    setPHewanId(target ? String(target.id) : '')
    setPNama('')
    setPAtasNama('')
    setPKontak('')
    if (target && periodeKurbanAktif) {
      setPNominal(
        String(
          target.jenis === 'sapi' || target.jenis === 'kerbau'
            ? periodeKurbanAktif.hargaPatunganSapiRp
            : periodeKurbanAktif.hargaKambingRp,
        ),
      )
    }
    setPStatusBayar('belum_lunas')
    setPTanggal(data.hariIni)
    setPCatatan('')
    setBukaPeserta(true)
  }

  function kirimPeriodeZakat(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await buatZakatPeriodeAction({
        nama: zPeriodeNama,
        tahunHijriah: zPeriodeTahun,
        standarBerasGram: Math.round((Number(zStandarBerasKg) || 2.5) * 1000),
        standarUangRp: Number(zStandarUang) || 0,
        tampilDiTv: zTampilTv,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaPeriodeZakat(false)
      selesaiSukses('Periode zakat baru berhasil dibuat.')
    })
  }

  function kirimZakatTerima(e: React.FormEvent) {
    e.preventDefault()
    if (!periodeZakatAktif) return
    setGalatDialog(null)
    startTransition(async () => {
      const res = await catatZakatTerimaAction({
        periodeId: periodeZakatAktif.id,
        jenis: tJenis,
        bentuk: tBentuk,
        namaMuzakki: tNama,
        jumlahJiwa: Number(tJiwa) || 1,
        beratBerasGram:
          tBentuk === 'beras' ? Math.round((Number(tBerasKg) || 0) * 1000) : 0,
        nominalRp: tBentuk === 'uang' ? Number(tNominal) || 0 : 0,
        tanggal: tTanggal,
        catatan: tCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaTerima(false)
      selesaiSukses('Penerimaan zakat/infak berhasil dicatat.')
    })
  }

  function kirimZakatSalur(e: React.FormEvent) {
    e.preventDefault()
    if (!periodeZakatAktif) return
    setGalatDialog(null)
    startTransition(async () => {
      const res = await catatZakatSalurAction({
        periodeId: periodeZakatAktif.id,
        namaMustahik: sNama,
        asnaf: sAsnaf,
        beratBerasGram: Math.round((Number(sBerasKg) || 0) * 1000),
        nominalRp: Number(sNominal) || 0,
        tanggal: sTanggal,
        status: sStatus,
        catatan: sCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaSalur(false)
      selesaiSukses('Penyaluran mustahik berhasil dicatat.')
    })
  }

  function kirimPeriodeKurban(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await buatKurbanPeriodeAction({
        nama: kPeriodeNama,
        tahunHijriah: kPeriodeTahun,
        hargaPatunganSapiRp: Number(kHargaSapi) || 0,
        hargaKambingRp: Number(kHargaKambing) || 0,
        tampilDiTv: kTampilTv,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaPeriodeKurban(false)
      selesaiSukses('Periode kurban baru berhasil dibuat.')
    })
  }

  function kirimTambahHewan(e: React.FormEvent) {
    e.preventDefault()
    if (!periodeKurbanAktif) return
    setGalatDialog(null)
    startTransition(async () => {
      const res = await tambahHewanKurbanAction({
        periodeId: periodeKurbanAktif.id,
        jenis: hJenis,
        kode: hKode || null,
        hargaEstimasiRp: hHarga.trim() === '' ? null : Number(hHarga),
        catatan: hCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaHewan(false)
      setHKode('')
      setHHarga('')
      setHCatatan('')
      selesaiSukses('Hewan kurban berhasil ditambahkan.')
    })
  }

  function kirimDaftarPeserta(e: React.FormEvent) {
    e.preventDefault()
    setGalatDialog(null)
    startTransition(async () => {
      const res = await daftarPesertaKurbanAction({
        hewanId: Number(pHewanId),
        namaPeserta: pNama,
        atasNama: pAtasNama || null,
        kontak: pKontak || null,
        nominalRp: Number(pNominal) || 0,
        statusBayar: pStatusBayar,
        tanggalDaftar: pTanggal,
        catatan: pCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaPeserta(false)
      selesaiSukses('Peserta kurban berhasil didaftarkan.')
    })
  }

  function kirimDistribusi(e: React.FormEvent) {
    e.preventDefault()
    if (!periodeKurbanAktif) return
    setGalatDialog(null)
    startTransition(async () => {
      const res = await catatDistribusiKurbanAction({
        periodeId: periodeKurbanAktif.id,
        kelompokPenerima: dKelompok,
        jumlahPaket: Number(dPaket) || 1,
        estimasiGramPerPaket: Number(dGram) || 1000,
        status: 'terjadwal',
        catatan: dCatatan || null,
      })
      if (!res.ok) return setGalatDialog(res.error)
      setBukaDist(false)
      setDKelompok('')
      setDCatatan('')
      selesaiSukses('Rencana distribusi daging kurban dicatat.')
    })
  }

  function konfirmasiBatal(e: React.FormEvent) {
    e.preventDefault()
    if (!targetBatal) return
    setGalatDialog(null)
    const target = targetBatal
    startTransition(async () => {
      const res =
        target.jenis === 'zakat-terima'
          ? await batalZakatTerimaAction({ id: target.id, alasanBatal })
          : target.jenis === 'zakat-salur'
            ? await batalZakatSalurAction({ id: target.id, alasanBatal })
            : await batalPesertaKurbanAction({ id: target.id, alasanBatal })
      if (!res.ok) return setGalatDialog(res.error)
      setTargetBatal(null)
      setAlasanBatal('')
      selesaiSukses('Catatan ditandai batal dengan alasan tercatat.')
    })
  }

  return (
    <>
      <DialogCetakZiswaf
        dokumen={dokumenCetak}
        onTutup={() => setDokumenCetak(null)}
      />
      <div
        className={
          dokumenCetak
            ? 'grid min-w-0 gap-6 print:hidden'
            : 'grid min-w-0 gap-6'
        }
      >
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            ZISWAF &amp; Kurban
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Buku pencatatan Zakat Fitrah/Maal/Fidyah &amp; panitia Kurban
            terpisah dari kas harian, tanpa menampilkan data pribadi di layar TV.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0 print:hidden">
          <Button
            asChild
            variant="outline"
            className="min-h-11 flex-1 sm:flex-none"
          >
            <a href={`/admin/ziswaf/ekspor?bagian=${tabAktif}`}>
              <Download className="size-4" aria-hidden="true" />
              <span>Ekspor CSV</span>
            </a>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 flex-1 sm:flex-none"
            onClick={() => window.print()}
          >
            <Printer className="size-4" aria-hidden="true" />
            <span>Cetak</span>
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

      <Tabs
        value={tabAktif}
        onValueChange={(v) => setTabAktif(v === 'kurban' ? 'kurban' : 'zakat')}
        className="grid min-w-0 gap-5"
      >
        <TabsList className="w-full max-w-full justify-start sm:w-fit print:hidden">
          <TabsTrigger value="zakat" className="gap-1.5">
            <HandHeart className="size-4" aria-hidden="true" />
            <span>Zakat &amp; Infak</span>
          </TabsTrigger>
          <TabsTrigger value="kurban" className="gap-1.5">
            <Users className="size-4" aria-hidden="true" />
            <span>Panitia Kurban</span>
          </TabsTrigger>
        </TabsList>

        {/* ======================== TAB ZAKAT ======================== */}
        <TabsContent value="zakat" className="grid min-w-0 gap-5">
          {!periodeZakatAktif ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <HandHeart
                  className="size-10 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    Belum ada periode Zakat aktif
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Buat periode (mis. Zakat Fitrah 1448 H) beserta standar beras
                    dan nominal uang per jiwa untuk mulai mencatat.
                  </p>
                </div>
                <Button
                  type="button"
                  className="min-h-11"
                  onClick={() => {
                    setGalatDialog(null)
                    setBukaPeriodeZakat(true)
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Buat periode zakat</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="min-w-0">
                <CardContent className="flex min-w-0 flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        {periodeZakatAktif.nama}
                      </h2>
                      <Badge variant="secondary">
                        {periodeZakatAktif.tahunHijriah}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Standar fitrah:{' '}
                      {formatKgDariGram(periodeZakatAktif.standarBerasGram)} atau{' '}
                      {formatRupiah(periodeZakatAktif.standarUangRp)} / jiwa
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 print:hidden">
                    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                      <Tv
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Label
                        htmlFor="tv-zakat"
                        className="cursor-pointer text-xs font-medium"
                      >
                        Tampil di TV
                      </Label>
                      <Switch
                        id="tv-zakat"
                        checked={periodeZakatAktif.tampilDiTv}
                        disabled={isPending}
                        onCheckedChange={(val) => {
                          startTransition(async () => {
                            const res = await aturTampilTvZakatAction(
                              periodeZakatAktif.id,
                              val,
                            )
                            if (!res.ok) return gagalHalaman(res.error)
                            selesaiSukses(
                              val
                                ? 'Ringkasan zakat (tanpa nama) kini tampil di layar TV.'
                                : 'Ringkasan zakat disembunyikan dari layar TV.',
                            )
                          })
                        }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10"
                      onClick={() => {
                        setGalatDialog(null)
                        setBukaPeriodeZakat(true)
                      }}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Periode baru</span>
                    </Button>
                    <TombolSalinWa
                      teks={formatPesanWaZakat({
                        periodeNama: periodeZakatAktif.nama,
                        ...data.zakat.ringkasan,
                      })}
                      label="Salin Rekap WA"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Total Muzakki</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.zakat.ringkasan.totalJiwa} jiwa
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Beras Terkumpul</CardDescription>
                    <CardTitle className="text-2xl text-[var(--semantic-masuk-fg)] tabular-nums">
                      {formatKgDariGram(data.zakat.ringkasan.totalBerasGram)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    Tersalurkan:{' '}
                    {formatKgDariGram(data.zakat.ringkasan.tersalurkanBerasGram)}
                  </CardContent>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Uang Terkumpul</CardDescription>
                    <CardTitle className="break-words text-xl tabular-nums">
                      {formatRupiah(data.zakat.ringkasan.totalUangRp)}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    Tersalurkan:{' '}
                    {formatRupiah(data.zakat.ringkasan.tersalurkanUangRp)}
                  </CardContent>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Mustahik Tersalurkan</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.zakat.ringkasan.jumlahMustahik}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <div className="flex flex-wrap gap-2 print:hidden">
                <Button
                  type="button"
                  className="min-h-11 flex-1 sm:flex-none"
                  onClick={bukaDialogTerima}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Catat penerimaan</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 flex-1 sm:flex-none"
                  onClick={() => {
                    setGalatDialog(null)
                    setSNama('')
                    setSAsnaf('fakir')
                    setSBerasKg('2.5')
                    setSNominal('0')
                    setSTanggal(data.hariIni)
                    setSStatus('tersalurkan')
                    setSCatatan('')
                    setBukaSalur(true)
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Catat penyaluran</span>
                </Button>
              </div>

              <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                <Card className="min-w-0">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Penerimaan Muzakki ({data.zakat.terima.length})
                    </CardTitle>
                    <CardDescription>
                      Catatan tidak dapat dihapus; gunakan batal dengan alasan
                      untuk koreksi.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid min-w-0 gap-2.5">
                    {data.zakat.terima.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Belum ada penerimaan zakat tercatat.
                      </p>
                    ) : (
                      data.zakat.terima.map((t) => (
                        <div
                          key={t.id}
                          className={`flex min-w-0 flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                            t.dibatalkan ? 'bg-muted/50 opacity-70' : ''
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`font-semibold text-foreground ${
                                  t.dibatalkan ? 'line-through' : ''
                                }`}
                              >
                                {t.namaMuzakki}
                              </span>
                              <Badge variant="outline">
                                {LABEL_JENIS_ZAKAT[t.jenis]}
                              </Badge>
                              {t.dibatalkan && (
                                <Badge variant="destructive">Batal</Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {t.tanggal} · {t.jumlahJiwa} jiwa ·{' '}
                              <strong className="text-foreground">
                                {t.bentuk === 'beras'
                                  ? formatKgDariGram(t.beratBerasGram)
                                  : formatRupiah(t.nominalRp)}
                              </strong>
                            </p>
                            {t.alasanBatal && (
                              <p className="text-xs text-destructive">
                                Alasan batal: {t.alasanBatal}
                              </p>
                            )}
                          </div>
                          {!t.dibatalkan && (
                            <div className="flex flex-wrap items-center justify-end gap-1.5 self-end sm:self-center print:hidden">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="min-h-9"
                                onClick={() =>
                                  setDokumenCetak({
                                    jenis: 'kuitansi_zakat',
                                    namaMasjid,
                                    namaPeriode: periodeZakatAktif.nama,
                                    terima: t,
                                  })
                                }
                              >
                                <Printer
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>Bukti</span>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="min-h-9 text-muted-foreground hover:text-destructive"
                                onClick={() => {
                                  setGalatDialog(null)
                                  setAlasanBatal('')
                                  setTargetBatal({
                                    jenis: 'zakat-terima',
                                    id: t.id,
                                    label: `Penerimaan dari ${t.namaMuzakki}`,
                                  })
                                }}
                              >
                                <Ban className="size-3.5" aria-hidden="true" />
                                <span>Batalkan</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card className="min-w-0">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Penyaluran Mustahik ({data.zakat.salur.length})
                    </CardTitle>
                    <CardDescription>
                      Distribusi berdasarkan 8 asnaf penerima zakat.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid min-w-0 gap-2.5">
                    {data.zakat.salur.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Belum ada catatan penyaluran mustahik.
                      </p>
                    ) : (
                      data.zakat.salur.map((s) => (
                        <div
                          key={s.id}
                          className={`flex min-w-0 flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                            s.status === 'batal' ? 'bg-muted/50 opacity-70' : ''
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`font-semibold text-foreground ${
                                  s.status === 'batal' ? 'line-through' : ''
                                }`}
                              >
                                {s.namaMustahik}
                              </span>
                              <Badge variant="outline">
                                {LABEL_ASNAF_ZAKAT[s.asnaf]}
                              </Badge>
                              <Badge
                                variant={
                                  s.status === 'tersalurkan'
                                    ? 'secondary'
                                    : s.status === 'batal'
                                      ? 'destructive'
                                      : 'outline'
                                }
                              >
                                {s.status === 'tersalurkan'
                                  ? 'Tersalurkan'
                                  : s.status === 'batal'
                                    ? 'Batal'
                                    : 'Terjadwal'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {s.tanggal}
                              {s.beratBerasGram > 0
                                ? ` · ${formatKgDariGram(s.beratBerasGram)}`
                                : ''}
                              {s.nominalRp > 0
                                ? ` · ${formatRupiah(s.nominalRp)}`
                                : ''}
                            </p>
                            {s.alasanBatal && (
                              <p className="text-xs text-destructive">
                                Alasan batal: {s.alasanBatal}
                              </p>
                            )}
                          </div>
                          {s.status !== 'batal' && (
                            <div className="flex flex-wrap items-center justify-end gap-1.5 print:hidden">
                              {s.status === 'terjadwal' && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="min-h-9"
                                  disabled={isPending}
                                  onClick={() => {
                                    startTransition(async () => {
                                      const res =
                                        await tandaiTersalurkanZakatAction(s.id)
                                      if (!res.ok)
                                        return gagalHalaman(res.error)
                                      selesaiSukses(
                                        'Penyaluran ditandai tersalurkan.',
                                      )
                                    })
                                  }}
                                >
                                  Tersalurkan
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="min-h-9 text-muted-foreground hover:text-destructive"
                                onClick={() => {
                                  setGalatDialog(null)
                                  setAlasanBatal('')
                                  setTargetBatal({
                                    jenis: 'zakat-salur',
                                    id: s.id,
                                    label: `Penyaluran untuk ${s.namaMustahik}`,
                                  })
                                }}
                              >
                                <Ban className="size-3.5" aria-hidden="true" />
                                <span>Batal</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        {/* ======================== TAB KURBAN ======================== */}
        <TabsContent value="kurban" className="grid min-w-0 gap-5">
          {!periodeKurbanAktif ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Users
                  className="size-10 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-foreground">
                    Belum ada periode Kurban aktif
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Buat periode Idul Adha untuk mengelola kelompok hewan
                    sapi/kambing, shohibul qurban, dan distribusi daging.
                  </p>
                </div>
                <Button
                  type="button"
                  className="min-h-11"
                  onClick={() => {
                    setGalatDialog(null)
                    setBukaPeriodeKurban(true)
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Buat periode kurban</span>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="min-w-0">
                <CardContent className="flex min-w-0 flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold text-foreground">
                        {periodeKurbanAktif.nama}
                      </h2>
                      <Badge variant="secondary">
                        {periodeKurbanAktif.tahunHijriah}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Patungan sapi:{' '}
                      {formatRupiah(periodeKurbanAktif.hargaPatunganSapiRp)} ·
                      Kambing: {formatRupiah(periodeKurbanAktif.hargaKambingRp)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 print:hidden">
                    <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                      <Tv
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Label
                        htmlFor="tv-kurban"
                        className="cursor-pointer text-xs font-medium"
                      >
                        Tampil di TV
                      </Label>
                      <Switch
                        id="tv-kurban"
                        checked={periodeKurbanAktif.tampilDiTv}
                        disabled={isPending}
                        onCheckedChange={(val) => {
                          startTransition(async () => {
                            const res = await aturTampilTvKurbanAction(
                              periodeKurbanAktif.id,
                              val,
                            )
                            if (!res.ok) return gagalHalaman(res.error)
                            selesaiSukses(
                              val
                                ? 'Ringkasan kurban kini tampil di layar TV.'
                                : 'Ringkasan kurban disembunyikan dari layar TV.',
                            )
                          })
                        }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-10"
                      onClick={() => {
                        setGalatDialog(null)
                        setBukaPeriodeKurban(true)
                      }}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Periode baru</span>
                    </Button>
                    <TombolSalinWa
                      teks={formatPesanWaKurban({
                        periodeNama: periodeKurbanAktif.nama,
                        ...data.kurban.ringkasan,
                      })}
                      label="Salin Rekap WA"
                    />
                  </div>
                </CardContent>
              </Card>

              <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Hewan Kurban</CardDescription>
                    <CardTitle className="text-xl tabular-nums">
                      {data.kurban.ringkasan.jumlahSapiKerbau} sapi ·{' '}
                      {data.kurban.ringkasan.jumlahKambingDomba} kambing
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Peserta Terdaftar</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.kurban.ringkasan.pesertaAktif}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground">
                    {data.kurban.ringkasan.pesertaLunas} lunas ·{' '}
                    {data.kurban.ringkasan.slotTersedia} slot kosong
                  </CardContent>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Dana Masuk (Lunas)</CardDescription>
                    <CardTitle className="break-words text-xl text-[var(--semantic-masuk-fg)] tabular-nums">
                      {formatRupiah(data.kurban.ringkasan.totalDanaMasukRp)}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card className="min-w-0">
                  <CardHeader className="pb-2">
                    <CardDescription>Paket Distribusi</CardDescription>
                    <CardTitle className="text-2xl tabular-nums">
                      {data.kurban.ringkasan.totalPaketDistribusi} paket
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <div className="flex flex-wrap gap-2 print:hidden">
                <Button
                  type="button"
                  className="min-h-11 flex-1 sm:flex-none"
                  onClick={() => {
                    setGalatDialog(null)
                    setBukaHewan(true)
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Tambah hewan</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 flex-1 sm:flex-none"
                  disabled={hewanTerbuka.length === 0}
                  onClick={() => bukaDialogPeserta()}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Daftar peserta</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 flex-1 sm:flex-none"
                  onClick={() => {
                    setGalatDialog(null)
                    setBukaDist(true)
                  }}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Catat distribusi</span>
                </Button>
              </div>

              {/* Daftar Kelompok Hewan */}
              <Card className="min-w-0">
                <CardHeader>
                  <CardTitle className="text-base">
                    Kelompok Hewan Kurban ({data.kurban.hewan.length})
                  </CardTitle>
                  <CardDescription>
                    Sapi/kerbau otomatis dibatasi 7 peserta; kambing/domba 1
                    peserta.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {data.kurban.hewan.length === 0 ? (
                    <p className="col-span-full py-6 text-center text-sm text-muted-foreground">
                      Belum ada kelompok hewan. Tambahkan SAPI-01 atau KMB-01.
                    </p>
                  ) : (
                    data.kurban.hewan.map((h) => (
                      <div
                        key={h.id}
                        className="flex min-w-0 flex-col justify-between gap-3 rounded-lg border p-3.5"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-foreground">
                              {h.kode}
                            </span>
                            <Badge
                              variant={
                                h.status === 'terbuka'
                                  ? 'outline'
                                  : h.status === 'penuh'
                                    ? 'secondary'
                                    : 'default'
                              }
                            >
                              {LABEL_STATUS_HEWAN[h.status]}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {LABEL_JENIS_HEWAN[h.jenis]} · Slot {h.terisi}/
                            {h.kapasitasPeserta}
                          </p>
                          {h.hargaEstimasiRp !== null && (
                            <p className="text-xs text-muted-foreground">
                              Estimasi: {formatRupiah(h.hargaEstimasiRp)}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 print:hidden">
                          {h.status === 'terbuka' &&
                            h.terisi < h.kapasitasPeserta && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="min-h-9 flex-1"
                                onClick={() => bukaDialogPeserta(h.id)}
                              >
                                + Peserta
                              </Button>
                            )}
                          {h.status !== 'disembelih' &&
                            h.status !== 'selesai' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="min-h-9"
                                disabled={isPending}
                                onClick={() => {
                                  startTransition(async () => {
                                    const res =
                                      await ubahStatusHewanKurbanAction(
                                        h.id,
                                        'disembelih',
                                      )
                                    if (!res.ok) return gagalHalaman(res.error)
                                    selesaiSukses(
                                      `${h.kode} ditandai sudah disembelih.`,
                                    )
                                  })
                                }}
                              >
                                Disembelih
                              </Button>
                            )}
                          {h.status === 'disembelih' && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="min-h-9"
                              disabled={isPending}
                              onClick={() => {
                                startTransition(async () => {
                                  const res = await ubahStatusHewanKurbanAction(
                                    h.id,
                                    'selesai',
                                  )
                                  if (!res.ok) return gagalHalaman(res.error)
                                  selesaiSukses(`${h.kode} ditandai selesai.`)
                                })
                              }}
                            >
                              Selesai
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                {/* Daftar Peserta Kurban */}
                <Card className="min-w-0">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Shohibul Qurban ({data.kurban.peserta.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid min-w-0 gap-2.5">
                    {data.kurban.peserta.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Belum ada peserta kurban terdaftar.
                      </p>
                    ) : (
                      data.kurban.peserta.map((p) => (
                        <div
                          key={p.id}
                          className={`flex min-w-0 flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${
                            p.statusBayar === 'batal'
                              ? 'bg-muted/50 opacity-70'
                              : ''
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold">
                                {p.hewanKode}
                              </span>
                              <span
                                className={`font-semibold text-foreground ${
                                  p.statusBayar === 'batal'
                                    ? 'line-through'
                                    : ''
                                }`}
                              >
                                {p.namaPeserta}
                              </span>
                              <Badge
                                variant={
                                  p.statusBayar === 'lunas'
                                    ? 'secondary'
                                    : p.statusBayar === 'batal'
                                      ? 'destructive'
                                      : 'outline'
                                }
                              >
                                {LABEL_STATUS_BAYAR_KURBAN[p.statusBayar]}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {p.atasNama ? `a.n. ${p.atasNama} · ` : ''}
                              {formatRupiah(p.nominalRp)} · {p.tanggalDaftar}
                              {p.kontak ? ` · ${p.kontak}` : ''}
                            </p>
                            {p.alasanBatal && (
                              <p className="text-xs text-destructive">
                                Alasan batal: {p.alasanBatal}
                              </p>
                            )}
                          </div>
                          {p.statusBayar !== 'batal' && (
                            <div className="flex flex-wrap items-center justify-end gap-1.5 print:hidden">
                              {p.statusBayar === 'belum_lunas' && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="min-h-9"
                                  disabled={isPending}
                                  onClick={() => {
                                    startTransition(async () => {
                                      const res =
                                        await lunasiPesertaKurbanAction(p.id)
                                      if (!res.ok)
                                        return gagalHalaman(res.error)
                                      selesaiSukses(
                                        `Pembayaran ${p.namaPeserta} ditandai lunas.`,
                                      )
                                    })
                                  }}
                                >
                                  Lunasi
                                </Button>
                              )}
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="min-h-9 text-muted-foreground hover:text-destructive"
                                onClick={() => {
                                  setGalatDialog(null)
                                  setAlasanBatal('')
                                  setTargetBatal({
                                    jenis: 'kurban-peserta',
                                    id: p.id,
                                    label: `Peserta ${p.namaPeserta} (${p.hewanKode})`,
                                  })
                                }}
                              >
                                <Ban className="size-3.5" aria-hidden="true" />
                                <span>Batal</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Distribusi Daging Kurban */}
                <Card className="min-w-0">
                  <CardHeader>
                    <CardTitle className="text-base">
                      Distribusi Daging ({data.kurban.distribusi.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid min-w-0 gap-2.5">
                    {data.kurban.distribusi.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Belum ada alokasi distribusi daging kurban.
                      </p>
                    ) : (
                      data.kurban.distribusi.map((d) => (
                        <div
                          key={d.id}
                          className="flex min-w-0 flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-foreground">
                                {d.kelompokPenerima}
                              </span>
                              <Badge
                                variant={
                                  d.status === 'terkirim'
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {d.status === 'terkirim'
                                  ? 'Terkirim'
                                  : 'Terjadwal'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {d.jumlahPaket} paket · estimasi{' '}
                              {formatKgDariGram(d.estimasiGramPerPaket)} / paket
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-1.5 self-end sm:self-center print:hidden">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="min-h-9"
                              onClick={() =>
                                setDokumenCetak({
                                  jenis: 'kupon_kurban',
                                  namaMasjid,
                                  namaPeriode: periodeKurbanAktif.nama,
                                  distribusi: d,
                                })
                              }
                            >
                              <Printer
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>Kupon</span>
                            </Button>
                            {d.status === 'terjadwal' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="min-h-9"
                                disabled={isPending}
                                onClick={() => {
                                  startTransition(async () => {
                                    const res =
                                      await tandaiTerkirimDistribusiAction(d.id)
                                    if (!res.ok) return gagalHalaman(res.error)
                                    selesaiSukses(
                                      `Distribusi ${d.kelompokPenerima} ditandai terkirim.`,
                                    )
                                  })
                                }}
                              >
                                Tandai terkirim
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog Periode Zakat */}
      <Dialog open={bukaPeriodeZakat} onOpenChange={setBukaPeriodeZakat}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Periode Zakat</DialogTitle>
            <DialogDescription>
              Tetapkan standar beras dan nominal uang fitrah per jiwa.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={kirimPeriodeZakat} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="zp-nama">Nama periode</Label>
              <Input
                id="zp-nama"
                required
                value={zPeriodeNama}
                onChange={(e) => setZPeriodeNama(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="zp-thn">Tahun Hijriah</Label>
                <Input
                  id="zp-thn"
                  required
                  value={zPeriodeTahun}
                  onChange={(e) => setZPeriodeTahun(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="zp-beras">Standar beras (kg/jiwa)</Label>
                <Input
                  id="zp-beras"
                  type="number"
                  step="0.1"
                  min={0.5}
                  required
                  value={zStandarBerasKg}
                  onChange={(e) => setZStandarBerasKg(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="zp-uang">Standar uang fitrah (Rp/jiwa)</Label>
              <Input
                id="zp-uang"
                type="number"
                min={0}
                required
                value={zStandarUang}
                onChange={(e) => setZStandarUang(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="zp-tv" className="text-sm">
                Tampilkan ringkasan di TV
              </Label>
              <Switch
                id="zp-tv"
                checked={zTampilTv}
                onCheckedChange={setZTampilTv}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaPeriodeZakat(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan periode
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Catat Penerimaan Zakat */}
      <Dialog open={bukaTerima} onOpenChange={setBukaTerima}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Penerimaan Zakat / Infak</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimZakatTerima} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Jenis</Label>
                <Select
                  value={tJenis}
                  onValueChange={(v) => setTJenis(v as JenisZakat)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JENIS_ZAKAT.map((j) => (
                      <SelectItem key={j} value={j}>
                        {LABEL_JENIS_ZAKAT[j]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Bentuk</Label>
                <Select
                  value={tBentuk}
                  onValueChange={(v) => setTBentuk(v as BentukZakat)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BENTUK_ZAKAT.map((b) => (
                      <SelectItem key={b} value={b}>
                        {b === 'beras' ? 'Beras (kg)' : 'Uang (Rp)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="zt-nama">Nama muzakki</Label>
              <Input
                id="zt-nama"
                required
                value={tNama}
                onChange={(e) => setTNama(e.target.value)}
                placeholder="mis. Kel. Bpk. H. Ahmad"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="zt-jiwa">Jumlah jiwa</Label>
                <Input
                  id="zt-jiwa"
                  type="number"
                  min={1}
                  required
                  value={tJiwa}
                  onChange={(e) => ubahJiwa(e.target.value)}
                />
              </div>
              {tBentuk === 'beras' ? (
                <div className="grid gap-1.5">
                  <Label htmlFor="zt-beras">Berat beras (kg)</Label>
                  <Input
                    id="zt-beras"
                    type="number"
                    step="0.1"
                    min={0.1}
                    required
                    value={tBerasKg}
                    onChange={(e) => setTBerasKg(e.target.value)}
                  />
                </div>
              ) : (
                <div className="grid gap-1.5">
                  <Label htmlFor="zt-nominal">Nominal (Rp)</Label>
                  <Input
                    id="zt-nominal"
                    type="number"
                    min={1000}
                    required
                    value={tNominal}
                    onChange={(e) => setTNominal(e.target.value)}
                  />
                </div>
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="zt-tgl">Tanggal</Label>
              <Input
                id="zt-tgl"
                type="date"
                required
                value={tTanggal}
                onChange={(e) => setTTanggal(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="zt-catatan">Catatan (opsional)</Label>
              <Textarea
                id="zt-catatan"
                rows={2}
                value={tCatatan}
                onChange={(e) => setTCatatan(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaTerima(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan penerimaan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Catat Penyaluran Zakat */}
      <Dialog open={bukaSalur} onOpenChange={setBukaSalur}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Penyaluran Mustahik</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimZakatSalur} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="zs-nama">Nama mustahik</Label>
              <Input
                id="zs-nama"
                required
                value={sNama}
                onChange={(e) => setSNama(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Asnaf</Label>
                <Select
                  value={sAsnaf}
                  onValueChange={(v) => setSAsnaf(v as AsnafZakat)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASNAF_ZAKAT.map((a) => (
                      <SelectItem key={a} value={a}>
                        {LABEL_ASNAF_ZAKAT[a]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select
                  value={sStatus}
                  onValueChange={(v) =>
                    setSStatus(v === 'terjadwal' ? 'terjadwal' : 'tersalurkan')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tersalurkan">Tersalurkan</SelectItem>
                    <SelectItem value="terjadwal">Terjadwal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="zs-beras">Beras (kg)</Label>
                <Input
                  id="zs-beras"
                  type="number"
                  step="0.1"
                  min={0}
                  value={sBerasKg}
                  onChange={(e) => setSBerasKg(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="zs-uang">Uang (Rp)</Label>
                <Input
                  id="zs-uang"
                  type="number"
                  min={0}
                  value={sNominal}
                  onChange={(e) => setSNominal(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="zs-tgl">Tanggal</Label>
              <Input
                id="zs-tgl"
                type="date"
                required
                value={sTanggal}
                onChange={(e) => setSTanggal(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaSalur(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan penyaluran
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Periode Kurban */}
      <Dialog open={bukaPeriodeKurban} onOpenChange={setBukaPeriodeKurban}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Periode Kurban</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimPeriodeKurban} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="kp-nama">Nama periode</Label>
              <Input
                id="kp-nama"
                required
                value={kPeriodeNama}
                onChange={(e) => setKPeriodeNama(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kp-thn">Tahun Hijriah</Label>
              <Input
                id="kp-thn"
                required
                value={kPeriodeTahun}
                onChange={(e) => setKPeriodeTahun(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kp-sapi">Patungan sapi (Rp)</Label>
                <Input
                  id="kp-sapi"
                  type="number"
                  min={0}
                  required
                  value={kHargaSapi}
                  onChange={(e) => setKHargaSapi(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="kp-kambing">Harga kambing (Rp)</Label>
                <Input
                  id="kp-kambing"
                  type="number"
                  min={0}
                  required
                  value={kHargaKambing}
                  onChange={(e) => setKHargaKambing(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label htmlFor="kp-tv" className="text-sm">
                Tampilkan ringkasan di TV
              </Label>
              <Switch
                id="kp-tv"
                checked={kTampilTv}
                onCheckedChange={setKTampilTv}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaPeriodeKurban(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan periode
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah Hewan */}
      <Dialog open={bukaHewan} onOpenChange={setBukaHewan}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Hewan Kurban</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimTambahHewan} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Jenis hewan</Label>
                <Select
                  value={hJenis}
                  onValueChange={(v) => setHJenis(v as JenisHewanKurban)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JENIS_HEWAN_KURBAN.map((j) => (
                      <SelectItem key={j} value={j}>
                        {LABEL_JENIS_HEWAN[j]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="kh-kode">Kode (opsional)</Label>
                <Input
                  id="kh-kode"
                  value={hKode}
                  onChange={(e) => setHKode(e.target.value)}
                  placeholder="Otomatis: SAPI-01"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kh-harga">Estimasi harga (Rp, opsional)</Label>
              <Input
                id="kh-harga"
                type="number"
                min={0}
                value={hHarga}
                onChange={(e) => setHHarga(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kh-catatan">Catatan</Label>
              <Input
                id="kh-catatan"
                value={hCatatan}
                onChange={(e) => setHCatatan(e.target.value)}
                placeholder="Bobot, jenis, atau keterangan supplier"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaHewan(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan hewan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Daftar Peserta */}
      <Dialog open={bukaPeserta} onOpenChange={setBukaPeserta}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Daftarkan Shohibul Qurban</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimDaftarPeserta} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label>Kelompok hewan</Label>
              <Select value={pHewanId} onValueChange={setPHewanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih hewan" />
                </SelectTrigger>
                <SelectContent>
                  {hewanTerbuka.map((h) => (
                    <SelectItem key={h.id} value={String(h.id)}>
                      {h.kode} · {LABEL_JENIS_HEWAN[h.jenis]} ({h.terisi}/
                      {h.kapasitasPeserta})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="kp-peserta">Nama pendaftar</Label>
              <Input
                id="kp-peserta"
                required
                value={pNama}
                onChange={(e) => setPNama(e.target.value)}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kp-an">Atas nama (opsional)</Label>
                <Input
                  id="kp-an"
                  value={pAtasNama}
                  onChange={(e) => setPAtasNama(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="kp-kontak">Kontak / WA</Label>
                <Input
                  id="kp-kontak"
                  value={pKontak}
                  onChange={(e) => setPKontak(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kp-nom">Nominal (Rp)</Label>
                <Input
                  id="kp-nom"
                  type="number"
                  min={0}
                  required
                  value={pNominal}
                  onChange={(e) => setPNominal(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Status bayar</Label>
                <Select
                  value={pStatusBayar}
                  onValueChange={(v) =>
                    setPStatusBayar(v as StatusBayarKurban)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="belum_lunas">Belum Lunas</SelectItem>
                    <SelectItem value="lunas">Lunas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaPeserta(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending || !pHewanId}>
                Daftarkan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Distribusi */}
      <Dialog open={bukaDist} onOpenChange={setBukaDist}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Distribusi Daging Kurban</DialogTitle>
          </DialogHeader>
          <form onSubmit={kirimDistribusi} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="kd-kel">Kelompok / wilayah penerima</Label>
              <Input
                id="kd-kel"
                required
                value={dKelompok}
                onChange={(e) => setDKelompok(e.target.value)}
                placeholder="mis. Warga RT 02 / Panti Asuhan"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="kd-jml">Jumlah paket</Label>
                <Input
                  id="kd-jml"
                  type="number"
                  min={1}
                  required
                  value={dPaket}
                  onChange={(e) => setDPaket(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="kd-gram">Estimasi berat (gram/paket)</Label>
                <Input
                  id="kd-gram"
                  type="number"
                  min={100}
                  step={100}
                  required
                  value={dGram}
                  onChange={(e) => setDGram(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBukaDist(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isPending}>
                Simpan distribusi
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Batalkan (Void-only) */}
      <Dialog
        open={targetBatal !== null}
        onOpenChange={(open) => {
          if (!open) setTargetBatal(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Batalkan catatan?</DialogTitle>
            <DialogDescription>
              {targetBatal?.label} akan ditandai batal (tidak dihapus dari buku
              audit). Cantumkan alasan pembatalan.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={konfirmasiBatal} className="grid gap-3.5">
            {galatDialog && (
              <Alert variant="destructive">
                <AlertDescription>{galatDialog}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="alasan-batal">Alasan pembatalan</Label>
              <Textarea
                id="alasan-batal"
                required
                minLength={3}
                rows={2}
                value={alasanBatal}
                onChange={(e) => setAlasanBatal(e.target.value)}
                placeholder="mis. Salah input nominal / peserta mengundurkan diri"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTargetBatal(null)}
              >
                Kembali
              </Button>
              <Button type="submit" variant="destructive" disabled={isPending}>
                Konfirmasi batal
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      </div>
    </>
  )
}
