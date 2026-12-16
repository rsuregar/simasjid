'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import {
  SkemaPengumumanDarurat,
  SkemaPengumumanDuka,
} from '#/lib/admin/skema-m2'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  buatPengumumanDaruratAction,
  buatPengumumanDukaAction,
  hentikanPengumumanAction,
} from '../actions-m2'
import { formatSisaWaktu, formatWaktuZona } from '../format'

export type PengumumanItem = {
  id: number
  jenis: 'darurat' | 'duka'
  judul: string
  isi: string
  namaAlmarhum: string | null
  keteranganDuka: string | null
  mulaiIso: string
  selesaiIso: string
  dihentikanPadaIso: string | null
}

type DurasiDarurat = 15 | 60 | 180 | 720
type DurasiDuka = 720 | 1440 | 2880

type FormDaruratState = {
  judul: string
  isi: string
  durasiMenit: DurasiDarurat
}

type FormDukaState = {
  namaAlmarhum: string
  keteranganDuka: string
  isi: string
  durasiMenit: DurasiDuka
}

type GalatRingkasan = { id: string; pesan: string }

const PRESET_DARURAT: readonly { nilai: DurasiDarurat; label: string }[] = [
  { nilai: 15, label: '15 menit' },
  { nilai: 60, label: '1 jam' },
  { nilai: 180, label: '3 jam' },
  { nilai: 720, label: '12 jam' },
]

const PRESET_DUKA: readonly { nilai: DurasiDuka; label: string }[] = [
  { nilai: 720, label: '12 jam' },
  { nilai: 1440, label: '24 jam' },
  { nilai: 2880, label: '48 jam' },
]

function formDaruratKosong(): FormDaruratState {
  return { judul: '', isi: '', durasiMenit: 60 }
}

function formDukaKosong(): FormDukaState {
  return {
    namaAlmarhum: '',
    keteranganDuka: '',
    isi: '',
    durasiMenit: 1440,
  }
}

function idKolomDarurat(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'judul') return 'darurat-judul'
  if (k === 'isi') return 'darurat-isi'
  return 'form-darurat'
}

function periksaDarurat(f: FormDaruratState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaPengumumanDarurat.safeParse({
    judul: f.judul,
    isi: f.isi,
    durasiMenit: f.durasiMenit,
    gantiAktif: false,
  })
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomDarurat(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function idKolomDuka(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'namaAlmarhum') return 'duka-nama'
  if (k === 'keteranganDuka') return 'duka-keterangan'
  if (k === 'isi') return 'duka-isi'
  return 'form-duka'
}

function periksaDuka(f: FormDukaState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaPengumumanDuka.safeParse({
    namaAlmarhum: f.namaAlmarhum,
    keteranganDuka: f.keteranganDuka || null,
    isi: f.isi,
    durasiMenit: f.durasiMenit,
  })
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomDuka(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function kePengumumanItem(baris: {
  id: number
  jenis: string
  judul: string
  isi: string
  namaAlmarhum: string | null
  keteranganDuka: string | null
  mulai: Date | string
  selesai: Date | string
  dihentikanPada: Date | string | null
}): PengumumanItem {
  const mulaiDate =
    baris.mulai instanceof Date ? baris.mulai : new Date(baris.mulai)
  const selesaiDate =
    baris.selesai instanceof Date ? baris.selesai : new Date(baris.selesai)
  const hentiDate = baris.dihentikanPada
    ? baris.dihentikanPada instanceof Date
      ? baris.dihentikanPada
      : new Date(baris.dihentikanPada)
    : null

  return {
    id: baris.id,
    jenis: baris.jenis as 'darurat' | 'duka',
    judul: baris.judul,
    isi: baris.isi,
    namaAlmarhum: baris.namaAlmarhum,
    keteranganDuka: baris.keteranganDuka,
    mulaiIso: mulaiDate.toISOString(),
    selesaiIso: selesaiDate.toISOString(),
    dihentikanPadaIso: hentiDate ? hentiDate.toISOString() : null,
  }
}

export function PengumumanClient({
  daftarAwal,
  zona,
  nowMsAwal,
}: {
  daftarAwal: PengumumanItem[]
  zona: ZonaWaktu
  nowMsAwal: number
}) {
  const router = useRouter()
  const [daftar, setDaftar] = useState<PengumumanItem[]>(daftarAwal)
  const [nowMs, setNowMs] = useState(nowMsAwal)

  const [tabAktif, setTabAktif] = useState<'darurat' | 'duka'>('darurat')

  const [darurat, setDarurat] = useState<FormDaruratState>(formDaruratKosong)
  const [galatDaruratKolom, setGalatDaruratKolom] = useState<
    Record<string, string>
  >({})
  const [ringkasanDarurat, setRingkasanDarurat] = useState<GalatRingkasan[]>([])
  const [daruratFailTick, setDaruratFailTick] = useState(0)
  const [menyimpanDarurat, setMenyimpanDarurat] = useState(false)
  const [konfirmasiGanti, setKonfirmasiGanti] = useState<{
    id: number
    judul: string
    selesaiIso: string
  } | null>(null)

  const [duka, setDuka] = useState<FormDukaState>(formDukaKosong)
  const [galatDukaKolom, setGalatDukaKolom] = useState<Record<string, string>>(
    {},
  )
  const [ringkasanDuka, setRingkasanDuka] = useState<GalatRingkasan[]>([])
  const [dukaFailTick, setDukaFailTick] = useState(0)
  const [menyimpanDuka, setMenyimpanDuka] = useState(false)

  const [menghentikanId, setMenghentikanId] = useState<number | null>(null)
  const [galatList, setGalatList] = useState<string | null>(null)
  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanDaruratRef = useRef<HTMLDivElement>(null)
  const ringkasanDukaRef = useRef<HTMLDivElement>(null)

  const isDirty = useMemo(
    () =>
      darurat.judul.trim() !== '' ||
      darurat.isi.trim() !== '' ||
      duka.namaAlmarhum.trim() !== '' ||
      duka.keteranganDuka.trim() !== '' ||
      duka.isi.trim() !== '',
    [darurat, duka],
  )

  useDirtyGuard(
    isDirty,
    'Draf pengumuman belum ditayangkan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (daruratFailTick > 0) ringkasanDaruratRef.current?.focus()
  }, [daruratFailTick])

  useEffect(() => {
    if (dukaFailTick > 0) ringkasanDukaRef.current?.focus()
  }, [dukaFailTick])

  function validasiKolomDarurat(id: string, nilai: FormDaruratState) {
    const { kolom } = periksaDarurat(nilai)
    setGalatDaruratKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[id]) {
        salinan[id] = kolom[id]
      } else {
        delete salinan[id]
      }
      return salinan
    })
  }

  function validasiKolomDuka(id: string, nilai: FormDukaState) {
    const { kolom } = periksaDuka(nilai)
    setGalatDukaKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[id]) {
        salinan[id] = kolom[id]
      } else {
        delete salinan[id]
      }
      return salinan
    })
  }

  async function kirimDarurat(gantiAktif: boolean) {
    if (menyimpanDarurat) return

    const { kolom, ringkasan } = periksaDarurat(darurat)
    if (ringkasan.length > 0) {
      setGalatDaruratKolom(kolom)
      setRingkasanDarurat(ringkasan)
      setStatusUmum('')
      setDaruratFailTick((n) => n + 1)
      return
    }

    setMenyimpanDarurat(true)
    setGalatDaruratKolom({})
    setRingkasanDarurat([])
    setStatusUmum('')
    try {
      const res = await buatPengumumanDaruratAction({
        judul: darurat.judul,
        isi: darurat.isi,
        durasiMenit: darurat.durasiMenit,
        gantiAktif,
      })

      if (!res.ok) {
        if ('butuhKonfirmasi' in res && res.butuhKonfirmasi) {
          const selesaiDate =
            res.aktifSaatIni.selesai instanceof Date
              ? res.aktifSaatIni.selesai
              : new Date(res.aktifSaatIni.selesai)
          setKonfirmasiGanti({
            id: res.aktifSaatIni.id,
            judul: res.aktifSaatIni.judul,
            selesaiIso: selesaiDate.toISOString(),
          })
          return
        }
        setRingkasanDarurat([
          {
            id: 'form-darurat',
            pesan: 'error' in res ? res.error : 'Gagal mengirim pengumuman',
          },
        ])
        setDaruratFailTick((n) => n + 1)
        return
      }

      const baru = kePengumumanItem(res.baris)
      const waktuHenti = new Date().toISOString()
      setDaftar((prev) => [
        baru,
        ...prev.map((item) =>
          item.jenis === 'darurat' && !item.dihentikanPadaIso
            ? { ...item, dihentikanPadaIso: waktuHenti }
            : item,
        ),
      ])
      setNowMs(Date.now())
      setKonfirmasiGanti(null)
      setDarurat(formDaruratKosong())
      setStatusUmum(`Pengumuman darurat "${baru.judul}" sedang tayang di TV`)
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal membuat pengumuman darurat'
      setRingkasanDarurat([{ id: 'form-darurat', pesan }])
      setDaruratFailTick((n) => n + 1)
    } finally {
      setMenyimpanDarurat(false)
    }
  }

  async function kirimDuka(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanDuka) return

    const { kolom, ringkasan } = periksaDuka(duka)
    if (ringkasan.length > 0) {
      setGalatDukaKolom(kolom)
      setRingkasanDuka(ringkasan)
      setStatusUmum('')
      setDukaFailTick((n) => n + 1)
      return
    }

    setMenyimpanDuka(true)
    setGalatDukaKolom({})
    setRingkasanDuka([])
    setStatusUmum('')
    try {
      const res = await buatPengumumanDukaAction({
        namaAlmarhum: duka.namaAlmarhum,
        keteranganDuka: duka.keteranganDuka || null,
        isi: duka.isi,
        durasiMenit: duka.durasiMenit,
      })
      if (!res.ok) {
        setRingkasanDuka([{ id: 'form-duka', pesan: res.error }])
        setDukaFailTick((n) => n + 1)
        return
      }

      const baru = kePengumumanItem(res.baris)
      setDaftar((prev) => [baru, ...prev])
      setNowMs(Date.now())
      setDuka(formDukaKosong())
      setStatusUmum(
        `Kabar duka untuk ${baru.namaAlmarhum ?? baru.judul} sedang tayang di TV`,
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal membuat pengumuman duka'
      setRingkasanDuka([{ id: 'form-duka', pesan }])
      setDukaFailTick((n) => n + 1)
    } finally {
      setMenyimpanDuka(false)
    }
  }

  async function hentikanSekarang(id: number) {
    if (menghentikanId !== null) return
    setMenghentikanId(id)
    setGalatList(null)
    try {
      const res = await hentikanPengumumanAction(id)
      if (!res.ok) {
        setGalatList(res.error)
        return
      }
      const hentiIso = new Date().toISOString()
      setDaftar((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, dihentikanPadaIso: hentiIso } : item,
        ),
      )
      setStatusUmum('Pengumuman dihentikan dari layar TV')
      router.refresh()
    } catch (err) {
      setGalatList(
        err instanceof Error ? err.message : 'Gagal menghentikan pengumuman',
      )
    } finally {
      setMenghentikanId(null)
    }
  }

  const daftarAktif = useMemo(
    () =>
      daftar.filter(
        (item) =>
          item.dihentikanPadaIso === null &&
          new Date(item.selesaiIso).getTime() > nowMs,
      ),
    [daftar, nowMs],
  )

  const daftarRiwayat = useMemo(
    () =>
      daftar.filter(
        (item) =>
          item.dihentikanPadaIso !== null ||
          new Date(item.selesaiIso).getTime() <= nowMs,
      ),
    [daftar, nowMs],
  )

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengumuman TV</h1>
        <p className="text-sm text-muted-foreground">
          Tayangkan pengumuman darurat atau kabar duka secara langsung di layar
          TV masjid.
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
            <h2 className="text-base font-semibold">Buat pengumuman baru</h2>
          </CardTitle>
          <CardDescription>
            Pengumuman darurat langsung mengambil alih layar penuh, sedangkan
            kabar duka tampil dengan templat khusus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={tabAktif}
            onValueChange={(val) => setTabAktif(val as 'darurat' | 'duka')}
          >
            <TabsList className="grid h-auto w-full grid-cols-2 gap-1">
              <TabsTrigger value="darurat" className="min-h-11">
                Pengumuman darurat
              </TabsTrigger>
              <TabsTrigger value="duka" className="min-h-11">
                Kabar duka
              </TabsTrigger>
            </TabsList>

            <TabsContent value="darurat" className="mt-4">
              <form
                id="form-darurat"
                onSubmit={(e) => {
                  e.preventDefault()
                  void kirimDarurat(false)
                }}
                noValidate
                className="grid gap-4"
              >
                {ringkasanDarurat.length > 0 && (
                  <Alert
                    variant="destructive"
                    ref={ringkasanDaruratRef}
                    tabIndex={-1}
                    role="alert"
                    className="outline-none focus-visible:ring-2"
                  >
                    <AlertTitle>Periksa isian berikut</AlertTitle>
                    <AlertDescription>
                      <ul className="list-disc pl-4">
                        {ringkasanDarurat.map((g) => (
                          <li key={g.id}>
                            {g.id === 'form-darurat' ? (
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

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="darurat-judul">Judul pengumuman</Label>
                    <span className="text-xs text-muted-foreground">
                      {darurat.judul.trim().length}/80
                    </span>
                  </div>
                  <Input
                    id="darurat-judul"
                    className="min-h-11"
                    placeholder="Contoh: Mohon pindahkan kendaraan di gerbang timur"
                    value={darurat.judul}
                    aria-invalid={Boolean(galatDaruratKolom['darurat-judul'])}
                    aria-describedby={
                      galatDaruratKolom['darurat-judul']
                        ? 'darurat-judul-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setDarurat((s) => ({ ...s, judul: val }))
                    }}
                    onBlur={() =>
                      validasiKolomDarurat('darurat-judul', darurat)
                    }
                  />
                  {galatDaruratKolom['darurat-judul'] && (
                    <p
                      id="darurat-judul-galat"
                      className="text-xs text-destructive"
                    >
                      {galatDaruratKolom['darurat-judul']}
                    </p>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="darurat-isi">Isi pengumuman</Label>
                    <span className="text-xs text-muted-foreground">
                      {darurat.isi.trim().length}/200
                    </span>
                  </div>
                  <Textarea
                    id="darurat-isi"
                    rows={3}
                    placeholder="Tulis pesan singkat dan jelas untuk jemaah…"
                    value={darurat.isi}
                    aria-invalid={Boolean(galatDaruratKolom['darurat-isi'])}
                    aria-describedby={
                      galatDaruratKolom['darurat-isi']
                        ? 'darurat-isi-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setDarurat((s) => ({ ...s, isi: val }))
                    }}
                    onBlur={() => validasiKolomDarurat('darurat-isi', darurat)}
                  />
                  {galatDaruratKolom['darurat-isi'] && (
                    <p
                      id="darurat-isi-galat"
                      className="text-xs text-destructive"
                    >
                      {galatDaruratKolom['darurat-isi']}
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <span className="text-sm font-medium">Durasi tayang</span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {PRESET_DARURAT.map((p) => {
                      const terpilih = darurat.durasiMenit === p.nilai
                      return (
                        <Button
                          key={p.nilai}
                          type="button"
                          variant={terpilih ? 'default' : 'outline'}
                          aria-pressed={terpilih}
                          className="min-h-11"
                          onClick={() =>
                            setDarurat((s) => ({ ...s, durasiMenit: p.nilai }))
                          }
                        >
                          {p.label}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <Button
                    type="submit"
                    className="min-h-11 w-full sm:w-auto"
                    aria-busy={menyimpanDarurat}
                  >
                    {menyimpanDarurat
                      ? 'Menayangkan…'
                      : 'Tayangkan pengumuman darurat'}
                  </Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="duka" className="mt-4">
              <form
                id="form-duka"
                onSubmit={kirimDuka}
                noValidate
                className="grid gap-4"
              >
                {ringkasanDuka.length > 0 && (
                  <Alert
                    variant="destructive"
                    ref={ringkasanDukaRef}
                    tabIndex={-1}
                    role="alert"
                    className="outline-none focus-visible:ring-2"
                  >
                    <AlertTitle>Periksa isian berikut</AlertTitle>
                    <AlertDescription>
                      <ul className="list-disc pl-4">
                        {ringkasanDuka.map((g) => (
                          <li key={g.id}>
                            {g.id === 'form-duka' ? (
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="duka-nama">Nama almarhum/almarhumah</Label>
                    <Input
                      id="duka-nama"
                      className="min-h-11"
                      maxLength={120}
                      placeholder="Contoh: H. Abdullah Rahman"
                      value={duka.namaAlmarhum}
                      aria-invalid={Boolean(galatDukaKolom['duka-nama'])}
                      aria-describedby={
                        galatDukaKolom['duka-nama']
                          ? 'duka-nama-galat'
                          : undefined
                      }
                      onChange={(e) => {
                        const val = e.target.value
                        setDuka((s) => ({ ...s, namaAlmarhum: val }))
                      }}
                      onBlur={() => validasiKolomDuka('duka-nama', duka)}
                    />
                    {galatDukaKolom['duka-nama'] && (
                      <p
                        id="duka-nama-galat"
                        className="text-xs text-destructive"
                      >
                        {galatDukaKolom['duka-nama']}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="duka-keterangan">
                      Bin/binti atau usia (opsional)
                    </Label>
                    <Input
                      id="duka-keterangan"
                      className="min-h-11"
                      maxLength={120}
                      placeholder="Contoh: bin H. Sulaiman · Usia 68 tahun"
                      value={duka.keteranganDuka}
                      aria-invalid={Boolean(galatDukaKolom['duka-keterangan'])}
                      aria-describedby={
                        galatDukaKolom['duka-keterangan']
                          ? 'duka-keterangan-galat'
                          : undefined
                      }
                      onChange={(e) => {
                        const val = e.target.value
                        setDuka((s) => ({ ...s, keteranganDuka: val }))
                      }}
                      onBlur={() => validasiKolomDuka('duka-keterangan', duka)}
                    />
                    {galatDukaKolom['duka-keterangan'] && (
                      <p
                        id="duka-keterangan-galat"
                        className="text-xs text-destructive"
                      >
                        {galatDukaKolom['duka-keterangan']}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="duka-isi">
                      Waktu wafat dan rencana pemakaman
                    </Label>
                    <span className="text-xs text-muted-foreground">
                      {duka.isi.trim().length}/300
                    </span>
                  </div>
                  <Textarea
                    id="duka-isi"
                    rows={3}
                    placeholder="Contoh: Wafat pukul 08.30 WIB. Jenazah disalatkan ba'da Dzuhur di masjid dan dimakamkan di TPU setempat."
                    value={duka.isi}
                    aria-invalid={Boolean(galatDukaKolom['duka-isi'])}
                    aria-describedby={
                      galatDukaKolom['duka-isi'] ? 'duka-isi-galat' : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setDuka((s) => ({ ...s, isi: val }))
                    }}
                    onBlur={() => validasiKolomDuka('duka-isi', duka)}
                  />
                  {galatDukaKolom['duka-isi'] && (
                    <p id="duka-isi-galat" className="text-xs text-destructive">
                      {galatDukaKolom['duka-isi']}
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <span className="text-sm font-medium">Durasi tayang</span>
                  <div className="grid grid-cols-3 gap-2 sm:max-w-md">
                    {PRESET_DUKA.map((p) => {
                      const terpilih = duka.durasiMenit === p.nilai
                      return (
                        <Button
                          key={p.nilai}
                          type="button"
                          variant={terpilih ? 'default' : 'outline'}
                          aria-pressed={terpilih}
                          className="min-h-11"
                          onClick={() =>
                            setDuka((s) => ({ ...s, durasiMenit: p.nilai }))
                          }
                        >
                          {p.label}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <Button
                    type="submit"
                    className="min-h-11 w-full sm:w-auto"
                    aria-busy={menyimpanDuka}
                  >
                    {menyimpanDuka ? 'Menayangkan…' : 'Tayangkan kabar duka'}
                  </Button>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">
              Sedang aktif dan riwayat
            </h2>
          </CardTitle>
          <CardDescription>
            Hentikan pengumuman yang sedang berjalan kapan saja.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {galatList && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatList}</AlertDescription>
            </Alert>
          )}

          {daftarAktif.length > 0 && (
            <div className="grid gap-3">
              <h3 className="text-sm font-semibold text-foreground">
                Sedang aktif di TV
              </h3>
              {daftarAktif.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="destructive">Aktif</Badge>
                      <Badge variant="outline">
                        {item.jenis === 'darurat' ? 'Darurat' : 'Kabar duka'}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      Berakhir {formatWaktuZona(item.selesaiIso, zona)} (
                      {formatSisaWaktu(
                        new Date(item.selesaiIso).getTime(),
                        nowMs,
                      )}
                      )
                    </span>
                  </div>
                  <div className="grid gap-1">
                    <p className="font-semibold text-foreground">
                      {item.judul}
                    </p>
                    {item.namaAlmarhum && (
                      <p className="text-sm font-medium text-foreground">
                        {item.namaAlmarhum}
                        {item.keteranganDuka ? ` · ${item.keteranganDuka}` : ''}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">{item.isi}</p>
                  </div>
                  <div>
                    <Button
                      type="button"
                      variant="destructive"
                      className="min-h-11 w-full sm:w-auto"
                      aria-busy={menghentikanId === item.id}
                      onClick={() => void hentikanSekarang(item.id)}
                    >
                      {menghentikanId === item.id
                        ? 'Menghentikan…'
                        : 'Hentikan sekarang'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3">
            <h3 className="text-sm font-semibold text-muted-foreground">
              Riwayat 30 hari terakhir
            </h3>
            {daftarRiwayat.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada riwayat pengumuman.
              </p>
            ) : (
              daftarRiwayat.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-1.5 rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        {item.dihentikanPadaIso ? 'Dihentikan' : 'Selesai'}
                      </Badge>
                      <Badge variant="outline">
                        {item.jenis === 'darurat' ? 'Darurat' : 'Kabar duka'}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatWaktuZona(item.mulaiIso, zona)}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {item.judul}
                  </p>
                  {item.namaAlmarhum && (
                    <p className="text-xs font-medium text-foreground">
                      {item.namaAlmarhum}
                      {item.keteranganDuka ? ` · ${item.keteranganDuka}` : ''}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">{item.isi}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={konfirmasiGanti !== null}
        onOpenChange={(open) => {
          if (!open && !menyimpanDarurat) {
            setKonfirmasiGanti(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Ganti pengumuman darurat yang sedang aktif?
            </DialogTitle>
            <DialogDescription>
              {konfirmasiGanti
                ? `Saat ini pengumuman "${konfirmasiGanti.judul}" masih aktif hingga ${formatWaktuZona(konfirmasiGanti.selesaiIso, zona)}. Menggantinya akan menghentikan pengumuman sebelumnya.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setKonfirmasiGanti(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              aria-busy={menyimpanDarurat}
              onClick={() => void kirimDarurat(true)}
            >
              {menyimpanDarurat ? 'Mengganti…' : 'Ganti dan tayangkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
