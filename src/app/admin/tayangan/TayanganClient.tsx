'use client'

import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { SkemaRunningText, SkemaTayangan } from '#/lib/admin/skema-m2'
import type {
  HasilRentangAyat,
  InfoSurat,
  ItemDoa,
} from '#/lib/equran/ayat-doa'
import { kompresGambarKeWebp, unggahGambar } from '#/lib/upload/gambar-klien'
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
  aturUrutanTayanganAction,
  hapusTayanganAction,
  simpanRunningTextAction,
  simpanTayanganAction,
  ubahAktifTayanganAction,
} from '../actions-m2'
import { formatTanggalPendek } from '../format'

export type JenisTayangan = 'teks' | 'poster' | 'ayat' | 'doa'

export type TayanganItem = {
  id: number
  jenis: JenisTayangan
  judul: string
  isi: string | null
  gambarUrl: string | null
  lebar: number | null
  tinggi: number | null
  sorot: boolean
  teksArab: string | null
  terjemahan: string | null
  rujukan: string | null
  mulaiTanggal: string
  selesaiTanggal: string | null
  urutan: number
  aktif: boolean
}

type FormTayanganState = {
  id?: number
  jenis: JenisTayangan
  judul: string
  isi: string
  gambarUrl: string
  lebar: number | null
  tinggi: number | null
  sorot: boolean
  teksArab: string
  terjemahan: string
  rujukan: string
  mulaiTanggal: string
  selesaiTanggal: string
  aktif: boolean
}

type GalatRingkasan = { id: string; pesan: string }

const LABEL_JENIS: Record<JenisTayangan, string> = {
  teks: 'Teks',
  poster: 'Poster',
  ayat: 'Ayat',
  doa: 'Doa',
}

function buatFormKosong(
  hariIni: string,
  jenis: JenisTayangan = 'teks',
): FormTayanganState {
  return {
    jenis,
    judul: '',
    isi: '',
    gambarUrl: '',
    lebar: null,
    tinggi: null,
    sorot: false,
    teksArab: '',
    terjemahan: '',
    rujukan: '',
    mulaiTanggal: hariIni,
    selesaiTanggal: '',
    aktif: true,
  }
}

function buatFormDariItem(item: TayanganItem): FormTayanganState {
  return {
    id: item.id,
    jenis: item.jenis,
    judul: item.judul,
    isi: item.isi ?? '',
    gambarUrl: item.gambarUrl ?? '',
    lebar: item.lebar,
    tinggi: item.tinggi,
    sorot: item.sorot,
    teksArab: item.teksArab ?? '',
    terjemahan: item.terjemahan ?? '',
    rujukan: item.rujukan ?? '',
    mulaiTanggal: item.mulaiTanggal,
    selesaiTanggal: item.selesaiTanggal ?? '',
    aktif: item.aktif,
  }
}

function kePayloadTayangan(f: FormTayanganState) {
  return {
    id: f.id,
    jenis: f.jenis,
    judul: f.judul,
    isi: f.isi || null,
    gambarUrl: f.gambarUrl || null,
    lebar: f.lebar,
    tinggi: f.tinggi,
    sorot: f.jenis === 'poster' ? f.sorot : false,
    teksArab: f.teksArab || null,
    terjemahan: f.terjemahan || null,
    rujukan: f.rujukan || null,
    mulaiTanggal: f.mulaiTanggal,
    selesaiTanggal: f.selesaiTanggal || null,
    aktif: f.aktif,
  }
}

function idKolomTayangan(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'judul') return 'tayangan-judul'
  if (k === 'isi') return 'tayangan-isi'
  if (k === 'gambarUrl') return 'tayangan-poster-file'
  if (k === 'teksArab') return 'tayangan-arab'
  if (k === 'terjemahan') return 'tayangan-terjemahan'
  if (k === 'rujukan') return 'tayangan-rujukan'
  if (k === 'mulaiTanggal') return 'tayangan-mulai'
  if (k === 'selesaiTanggal') return 'tayangan-selesai'
  return 'form-tayangan'
}

function periksaFormTayangan(f: FormTayanganState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaTayangan.safeParse(kePayloadTayangan(f))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomTayangan(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function keTayanganItem(baris: {
  id: number
  jenis: string
  judul: string
  isi: string | null
  gambarUrl: string | null
  lebar: number | null
  tinggi: number | null
  sorot: boolean
  teksArab: string | null
  terjemahan: string | null
  rujukan: string | null
  mulaiTanggal: string
  selesaiTanggal: string | null
  urutan: number
  aktif: boolean
}): TayanganItem {
  return {
    id: baris.id,
    jenis: baris.jenis as JenisTayangan,
    judul: baris.judul,
    isi: baris.isi,
    gambarUrl: baris.gambarUrl,
    lebar: baris.lebar,
    tinggi: baris.tinggi,
    sorot: baris.sorot,
    teksArab: baris.teksArab,
    terjemahan: baris.terjemahan,
    rujukan: baris.rujukan,
    mulaiTanggal: baris.mulaiTanggal,
    selesaiTanggal: baris.selesaiTanggal,
    urutan: baris.urutan,
    aktif: baris.aktif,
  }
}

async function ambilJsonApi<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const json = (await res.json()) as T & { error?: string }
  if (!res.ok) {
    throw new Error(json.error || 'Gagal memuat data dari peladen')
  }
  return json
}

export function TayanganClient({
  runningTextAwal,
  daftarAwal,
  hariIni,
}: {
  runningTextAwal: string
  daftarAwal: TayanganItem[]
  hariIni: string
}) {
  const router = useRouter()

  const [awalRunningText, setAwalRunningText] = useState(runningTextAwal)
  const [runningText, setRunningText] = useState(runningTextAwal)
  const [galatRunningText, setGalatRunningText] = useState<string | null>(null)
  const [runningFailTick, setRunningFailTick] = useState(0)
  const [menyimpanRunningText, setMenyimpanRunningText] = useState(false)

  const [daftar, setDaftar] = useState<TayanganItem[]>(daftarAwal)

  const [awalForm, setAwalForm] = useState<FormTayanganState>(() =>
    buatFormKosong(hariIni),
  )
  const [form, setForm] = useState<FormTayanganState>(() =>
    buatFormKosong(hariIni),
  )
  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [menyimpanTayangan, setMenyimpanTayangan] = useState(false)

  const [mengunggahPoster, setMengunggahPoster] = useState(false)
  const [galatPosterUpload, setGalatPosterUpload] = useState<string | null>(
    null,
  )

  const [suratNomor, setSuratNomor] = useState('1')
  const [ayatDari, setAyatDari] = useState('1')
  const [ayatSampai, setAyatSampai] = useState('7')
  const [mengambilAyat, setMengambilAyat] = useState(false)
  const [galatAmbilAyat, setGalatAmbilAyat] = useState<string | null>(null)

  const [cariDoa, setCariDoa] = useState('')

  const [memprosesUrutan, setMemprosesUrutan] = useState(false)
  const [mengubahAktifId, setMengubahAktifId] = useState<number | null>(null)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState<TayanganItem | null>(
    null,
  )
  const [menghapusId, setMenghapusId] = useState<number | null>(null)
  const [galatList, setGalatList] = useState<string | null>(null)
  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanRunningRef = useRef<HTMLDivElement>(null)
  const ringkasanFormRef = useRef<HTMLDivElement>(null)
  const formCardRef = useRef<HTMLDivElement>(null)

  const suratQuery = useQuery({
    queryKey: ['equran-surat'],
    queryFn: () => ambilJsonApi<{ daftar: InfoSurat[] }>('/api/equran/surat'),
    enabled: form.jenis === 'ayat',
    staleTime: 24 * 60 * 60_000,
  })

  const doaQuery = useQuery({
    queryKey: ['equran-doa'],
    queryFn: () => ambilJsonApi<{ daftar: ItemDoa[] }>('/api/equran/doa'),
    enabled: form.jenis === 'doa',
    staleTime: 24 * 60 * 60_000,
  })

  const daftarDoaTersaring = useMemo(() => {
    const semua = doaQuery.data?.daftar ?? []
    const q = cariDoa.trim().toLowerCase()
    if (!q) return semua
    return semua.filter(
      (d) =>
        d.nama.toLowerCase().includes(q) ||
        d.grup.toLowerCase().includes(q) ||
        d.idn.toLowerCase().includes(q),
    )
  }, [doaQuery.data, cariDoa])

  const isDirty = useMemo(
    () =>
      runningText !== awalRunningText ||
      JSON.stringify(form) !== JSON.stringify(awalForm),
    [runningText, awalRunningText, form, awalForm],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan teks berjalan atau tayangan belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (runningFailTick > 0) ringkasanRunningRef.current?.focus()
  }, [runningFailTick])

  useEffect(() => {
    if (failTick > 0) ringkasanFormRef.current?.focus()
  }, [failTick])

  function validasiRunningText(nilai: string): string | null {
    const hasil = SkemaRunningText.safeParse({ runningText: nilai })
    if (hasil.success) return null
    return hasil.error.issues[0]?.message ?? 'Teks berjalan tidak valid'
  }

  async function kirimRunningText(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanRunningText) return

    const galat = validasiRunningText(runningText)
    if (galat) {
      setGalatRunningText(galat)
      setStatusUmum('')
      setRunningFailTick((n) => n + 1)
      return
    }

    setMenyimpanRunningText(true)
    setGalatRunningText(null)
    setStatusUmum('')
    try {
      const res = await simpanRunningTextAction({ runningText })
      if (!res.ok) {
        setGalatRunningText(res.error)
        setRunningFailTick((n) => n + 1)
        return
      }
      const tersimpan = res.masjid.runningText
      setRunningText(tersimpan)
      setAwalRunningText(tersimpan)
      setStatusUmum('Teks berjalan tersimpan')
      router.refresh()
    } catch (err) {
      setGalatRunningText(
        err instanceof Error ? err.message : 'Gagal menyimpan teks berjalan',
      )
      setRunningFailTick((n) => n + 1)
    } finally {
      setMenyimpanRunningText(false)
    }
  }

  function validasiKolomForm(id: string, nilai: FormTayanganState) {
    const { kolom } = periksaFormTayangan(nilai)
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

  function resetForm(jenis: JenisTayangan = 'teks') {
    const baru = buatFormKosong(hariIni, jenis)
    setForm(baru)
    setAwalForm(baru)
    setGalatKolom({})
    setRingkasanGalat([])
    setGalatPosterUpload(null)
    setGalatAmbilAyat(null)
  }

  function muatEdit(item: TayanganItem) {
    const terisi = buatFormDariItem(item)
    setForm(terisi)
    setAwalForm(terisi)
    setGalatKolom({})
    setRingkasanGalat([])
    setGalatPosterUpload(null)
    setGalatAmbilAyat(null)
    setStatusUmum('')
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function unggahPoster(file: File) {
    setMengunggahPoster(true)
    setGalatPosterUpload(null)
    try {
      const { blob, lebar, tinggi } = await kompresGambarKeWebp(file)
      const url = await unggahGambar(blob, 'poster')
      const namaDasar = file.name.replace(/\.[^.]+$/, '').trim()
      setForm((s) => ({
        ...s,
        gambarUrl: url,
        lebar,
        tinggi,
        judul: s.judul.trim() ? s.judul : namaDasar.slice(0, 120),
      }))
      setGalatKolom((prev) => {
        const salinan = { ...prev }
        delete salinan['tayangan-poster-file']
        if (namaDasar) delete salinan['tayangan-judul']
        return salinan
      })
    } catch (err) {
      setGalatPosterUpload(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar poster',
      )
    } finally {
      setMengunggahPoster(false)
    }
  }

  async function ambilAyatEquran() {
    if (mengambilAyat) return
    setMengambilAyat(true)
    setGalatAmbilAyat(null)
    try {
      const params = new URLSearchParams({
        surat: suratNomor,
        dari: ayatDari,
        sampai: ayatSampai,
      })
      const data = await ambilJsonApi<{ hasil: HasilRentangAyat }>(
        `/api/equran/ayat?${params.toString()}`,
      )
      const h = data.hasil
      setForm((s) => ({
        ...s,
        judul:
          s.judul.trim() === '' || s.judul === s.rujukan ? h.rujukan : s.judul,
        teksArab: h.teksArab,
        terjemahan: h.terjemahan,
        rujukan: h.rujukan,
      }))
      setGalatKolom((prev) => {
        const salinan = { ...prev }
        delete salinan['tayangan-arab']
        delete salinan['tayangan-terjemahan']
        delete salinan['tayangan-judul']
        return salinan
      })
    } catch (err) {
      setGalatAmbilAyat(
        err instanceof Error ? err.message : 'Gagal mengambil ayat',
      )
    } finally {
      setMengambilAyat(false)
    }
  }

  function pilihDoa(item: ItemDoa) {
    const rujukan = item.tentang?.trim() || item.grup
    setForm((s) => ({
      ...s,
      judul: item.nama.slice(0, 120),
      teksArab: item.ar.trim(),
      terjemahan: item.idn.trim(),
      rujukan: rujukan.slice(0, 120),
    }))
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      delete salinan['tayangan-judul']
      delete salinan['tayangan-arab']
      delete salinan['tayangan-terjemahan']
      return salinan
    })
  }

  async function kirimTayangan(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanTayangan || mengunggahPoster) return

    const { kolom, ringkasan } = periksaFormTayangan(form)
    if (ringkasan.length > 0) {
      setGalatKolom(kolom)
      setRingkasanGalat(ringkasan)
      setStatusUmum('')
      setFailTick((n) => n + 1)
      return
    }

    setMenyimpanTayangan(true)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    try {
      const res = await simpanTayanganAction(kePayloadTayangan(form))
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-tayangan', pesan: res.error }])
        setFailTick((n) => n + 1)
        return
      }

      const itemBaru = keTayanganItem(res.baris)
      setDaftar((prev) => {
        const ada = prev.some((d) => d.id === itemBaru.id)
        const berikutnya = ada
          ? prev.map((d) => (d.id === itemBaru.id ? itemBaru : d))
          : [...prev, itemBaru]
        return [...berikutnya].sort(
          (a, b) => a.urutan - b.urutan || a.id - b.id,
        )
      })
      resetForm(form.jenis)
      setStatusUmum(
        form.id !== undefined
          ? `Tayangan "${itemBaru.judul}" diperbarui`
          : `Tayangan "${itemBaru.judul}" ditambahkan`,
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan tayangan'
      setRingkasanGalat([{ id: 'form-tayangan', pesan }])
      setFailTick((n) => n + 1)
    } finally {
      setMenyimpanTayangan(false)
    }
  }

  async function geserUrutan(index: number, arah: -1 | 1) {
    if (memprosesUrutan) return
    const target = index + arah
    if (target < 0 || target >= daftar.length) return

    const salinan = [...daftar]
    const [dipindah] = salinan.splice(index, 1)
    salinan.splice(target, 0, dipindah)
    const ids = salinan.map((item) => item.id)

    setMemprosesUrutan(true)
    setGalatList(null)
    try {
      const res = await aturUrutanTayanganAction({ ids })
      if (!res.ok) {
        setGalatList(res.error)
        return
      }
      setDaftar(salinan.map((item, idx) => ({ ...item, urutan: idx })))
      setStatusUmum('Urutan tayangan diperbarui')
      router.refresh()
    } catch (err) {
      setGalatList(
        err instanceof Error ? err.message : 'Gagal mengubah urutan tayangan',
      )
    } finally {
      setMemprosesUrutan(false)
    }
  }

  async function toggleAktif(item: TayanganItem, aktif: boolean) {
    if (mengubahAktifId !== null) return
    setMengubahAktifId(item.id)
    setGalatList(null)
    try {
      const res = await ubahAktifTayanganAction({ id: item.id, aktif })
      if (!res.ok) {
        setGalatList(res.error)
        return
      }
      const diperbarui = keTayanganItem(res.baris)
      setDaftar((prev) =>
        prev.map((d) => (d.id === diperbarui.id ? diperbarui : d)),
      )
      if (form.id === diperbarui.id) {
        setForm((s) => ({ ...s, aktif }))
        setAwalForm((s) => ({ ...s, aktif }))
      }
      setStatusUmum(
        aktif
          ? `Tayangan "${item.judul}" diaktifkan`
          : `Tayangan "${item.judul}" dinonaktifkan`,
      )
      router.refresh()
    } catch (err) {
      setGalatList(
        err instanceof Error ? err.message : 'Gagal mengubah status tayangan',
      )
    } finally {
      setMengubahAktifId(null)
    }
  }

  async function eksekusiHapus(item: TayanganItem) {
    if (menghapusId !== null) return
    setMenghapusId(item.id)
    setGalatList(null)
    try {
      const res = await hapusTayanganAction(item.id)
      if (!res.ok) {
        setGalatList(res.error)
        return
      }
      setDaftar((prev) => prev.filter((d) => d.id !== item.id))
      if (form.id === item.id) {
        resetForm()
      }
      setKonfirmasiHapus(null)
      setStatusUmum(`Tayangan "${item.judul}" dihapus`)
      router.refresh()
    } catch (err) {
      setGalatList(
        err instanceof Error ? err.message : 'Gagal menghapus tayangan',
      )
    } finally {
      setMenghapusId(null)
    }
  }

  const sedangEdit = form.id !== undefined
  const jumlahKarakterTeksBerjalan = runningText.trim().length

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tayangan TV</h1>
        <p className="text-sm text-muted-foreground">
          Atur teks berjalan di bagian bawah layar serta daftar tayangan teks,
          poster, ayat Al-Quran, dan doa.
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
            <h2 className="text-base font-semibold">Teks berjalan</h2>
          </CardTitle>
          <CardDescription>
            Muncul terus di bagian bawah layar TV pada kondisi normal. Maksimal
            300 karakter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={kirimRunningText} noValidate className="grid gap-3">
            {galatRunningText && (
              <Alert
                variant="destructive"
                ref={ringkasanRunningRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertDescription>{galatRunningText}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="running-text-input">Isi teks berjalan</Label>
                <span
                  className={
                    jumlahKarakterTeksBerjalan > 300
                      ? 'text-xs font-medium text-destructive'
                      : 'text-xs text-muted-foreground'
                  }
                >
                  {jumlahKarakterTeksBerjalan}/300
                </span>
              </div>
              <Textarea
                id="running-text-input"
                rows={2}
                placeholder="Contoh: Luruskan dan rapatkan shaf sebelum salat dimulai | Matikan atau senyapkan ponsel selama di dalam masjid"
                value={runningText}
                aria-invalid={Boolean(galatRunningText)}
                aria-describedby={
                  galatRunningText
                    ? 'running-text-galat'
                    : 'running-text-bantuan'
                }
                onChange={(e) => setRunningText(e.target.value)}
                onBlur={() =>
                  setGalatRunningText(validasiRunningText(runningText))
                }
              />
              <p
                id="running-text-bantuan"
                className="text-xs text-muted-foreground"
              >
                Pisahkan beberapa info dengan tanda <code>|</code> atau baris
                baru agar tampil dengan ikon pemisah di layar TV.
              </p>
              {galatRunningText && (
                <p id="running-text-galat" className="text-xs text-destructive">
                  {galatRunningText}
                </p>
              )}
            </div>

            <div>
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanRunningText}
              >
                {menyimpanRunningText ? 'Menyimpan…' : 'Simpan teks berjalan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card ref={formCardRef}>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">
              {sedangEdit ? 'Ubah tayangan' : 'Tambah tayangan baru'}
            </h2>
          </CardTitle>
          <CardDescription>
            Pilih jenis tayangan, lengkapi isi dan rentang tanggal tayang, lalu
            simpan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-tayangan"
            onSubmit={kirimTayangan}
            noValidate
            className="grid gap-4"
          >
            {ringkasanGalat.length > 0 && (
              <Alert
                variant="destructive"
                ref={ringkasanFormRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertTitle>Periksa isian berikut</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {ringkasanGalat.map((g) => (
                      <li key={g.id}>
                        {g.id === 'form-tayangan' ? (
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

            <Tabs
              value={form.jenis}
              onValueChange={(val) => {
                const jenis = val as JenisTayangan
                setForm((s) => ({ ...s, jenis }))
                setGalatKolom({})
                setRingkasanGalat([])
              }}
            >
              <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4">
                <TabsTrigger value="teks" className="min-h-11">
                  Teks
                </TabsTrigger>
                <TabsTrigger value="poster" className="min-h-11">
                  Poster
                </TabsTrigger>
                <TabsTrigger value="ayat" className="min-h-11">
                  Ayat
                </TabsTrigger>
                <TabsTrigger value="doa" className="min-h-11">
                  Doa
                </TabsTrigger>
              </TabsList>

              <TabsContent value="teks" className="mt-4 grid gap-4">
                <p className="text-xs text-muted-foreground">
                  Menampilkan pengumuman atau imbauan berupa teks singkat di
                  panel informasi.
                </p>
              </TabsContent>

              <TabsContent value="poster" className="mt-4 grid gap-4">
                <div className="grid gap-2 rounded-lg border p-3">
                  <Label htmlFor="tayangan-poster-file">
                    Unggah gambar poster
                  </Label>
                  <Input
                    id="tayangan-poster-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="min-h-11 py-2"
                    aria-invalid={Boolean(
                      galatKolom['tayangan-poster-file'] || galatPosterUpload,
                    )}
                    aria-describedby={
                      galatKolom['tayangan-poster-file']
                        ? 'tayangan-poster-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void unggahPoster(file)
                    }}
                  />
                  <p className="text-xs text-muted-foreground">
                    Gambar akan dikompresi otomatis ke WebP (maksimal sisi 1920
                    px) agar ringan di TV.
                  </p>
                  {mengunggahPoster && (
                    <p role="status" className="text-xs font-medium">
                      Mengompresi dan mengunggah poster…
                    </p>
                  )}
                  {(galatPosterUpload ||
                    galatKolom['tayangan-poster-file']) && (
                    <p
                      id="tayangan-poster-galat"
                      className="text-xs text-destructive"
                    >
                      {galatPosterUpload || galatKolom['tayangan-poster-file']}
                    </p>
                  )}

                  {form.gambarUrl && (
                    <div className="grid gap-2 pt-2">
                      <div className="overflow-hidden rounded-md border bg-muted/40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={form.gambarUrl}
                          alt={form.judul || 'Pratinjau poster'}
                          className="max-h-64 w-full object-contain"
                        />
                      </div>
                      {form.lebar && form.tinggi && (
                        <p className="text-xs text-muted-foreground">
                          Dimensi: {form.lebar} × {form.tinggi} piksel
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex min-h-11 items-center justify-between gap-3 border-t pt-3">
                    <div className="grid gap-0.5">
                      <Label htmlFor="tayangan-sorot">
                        Sorot penuh setiap 3 putaran
                      </Label>
                      <span className="text-xs text-muted-foreground">
                        Menampilkan poster secara penuh pada layar TV secara
                        berkala.
                      </span>
                    </div>
                    <Switch
                      id="tayangan-sorot"
                      checked={form.sorot}
                      onCheckedChange={(checked) =>
                        setForm((s) => ({ ...s, sorot: checked }))
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="ayat" className="mt-4 grid gap-4">
                <div className="grid gap-3 rounded-lg border p-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="ayat-surat">Pilih surat</Label>
                    {suratQuery.isLoading ? (
                      <p className="text-xs text-muted-foreground">
                        Memuat daftar surat dari equran.id…
                      </p>
                    ) : suratQuery.isError ? (
                      <Alert variant="destructive">
                        <AlertDescription>
                          {suratQuery.error instanceof Error
                            ? suratQuery.error.message
                            : 'Gagal memuat daftar surat'}
                        </AlertDescription>
                      </Alert>
                    ) : (
                      <Select value={suratNomor} onValueChange={setSuratNomor}>
                        <SelectTrigger
                          id="ayat-surat"
                          className="min-h-11 w-full"
                        >
                          <SelectValue placeholder="Pilih surat" />
                        </SelectTrigger>
                        <SelectContent>
                          {(suratQuery.data?.daftar ?? []).map((s) => (
                            <SelectItem key={s.nomor} value={String(s.nomor)}>
                              {s.nomor}. {s.namaLatin} ({s.jumlahAyat} ayat)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
                    <div className="grid gap-1.5">
                      <Label htmlFor="ayat-dari">Dari ayat</Label>
                      <Input
                        id="ayat-dari"
                        type="number"
                        min={1}
                        className="min-h-11"
                        value={ayatDari}
                        onChange={(e) => setAyatDari(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="ayat-sampai">Sampai ayat</Label>
                      <Input
                        id="ayat-sampai"
                        type="number"
                        min={1}
                        className="min-h-11"
                        value={ayatSampai}
                        onChange={(e) => setAyatSampai(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11"
                      aria-busy={mengambilAyat}
                      onClick={() => void ambilAyatEquran()}
                    >
                      {mengambilAyat ? 'Mengambil…' : 'Ambil ayat'}
                    </Button>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Maksimal 10 ayat per tayangan agar tetap mudah dibaca di
                    layar TV.
                  </p>

                  {galatAmbilAyat && (
                    <Alert variant="destructive" role="alert">
                      <AlertDescription>{galatAmbilAyat}</AlertDescription>
                    </Alert>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="doa" className="mt-4 grid gap-4">
                <div className="grid gap-3 rounded-lg border p-3">
                  <div className="grid gap-1.5">
                    <Label htmlFor="cari-doa">Cari doa harian</Label>
                    <Input
                      id="cari-doa"
                      className="min-h-11"
                      placeholder="Ketik kata kunci, misalnya: safar, masjid, tidur…"
                      value={cariDoa}
                      onChange={(e) => setCariDoa(e.target.value)}
                    />
                  </div>

                  {doaQuery.isLoading ? (
                    <p className="text-xs text-muted-foreground">
                      Memuat daftar doa dari equran.id…
                    </p>
                  ) : doaQuery.isError ? (
                    <Alert variant="destructive">
                      <AlertDescription>
                        {doaQuery.error instanceof Error
                          ? doaQuery.error.message
                          : 'Gagal memuat daftar doa'}
                      </AlertDescription>
                    </Alert>
                  ) : daftarDoaTersaring.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Tidak ada doa yang cocok dengan kata kunci tersebut.
                    </p>
                  ) : (
                    <div className="scrollbar-tipis flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                      {daftarDoaTersaring.slice(0, 40).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => pilihDoa(item)}
                          className="flex min-h-11 w-full shrink-0 flex-col items-start gap-1 rounded-lg border border-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <span className="text-sm leading-snug font-medium text-foreground">
                            {item.nama}
                          </span>
                          <span className="text-xs leading-snug text-muted-foreground">
                            {item.grup}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <div className="grid gap-1.5">
              <Label htmlFor="tayangan-judul">
                {form.jenis === 'poster' ? 'Judul poster' : 'Judul tayangan'}
              </Label>
              <Input
                id="tayangan-judul"
                className="min-h-11"
                maxLength={120}
                placeholder="Judul singkat tayangan"
                value={form.judul}
                aria-invalid={Boolean(galatKolom['tayangan-judul'])}
                aria-describedby={
                  galatKolom['tayangan-judul']
                    ? 'tayangan-judul-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setForm((s) => ({ ...s, judul: val }))
                }}
                onBlur={() => validasiKolomForm('tayangan-judul', form)}
              />
              {galatKolom['tayangan-judul'] && (
                <p
                  id="tayangan-judul-galat"
                  className="text-xs text-destructive"
                >
                  {galatKolom['tayangan-judul']}
                </p>
              )}
            </div>

            {(form.jenis === 'teks' || form.jenis === 'poster') && (
              <div className="grid gap-1.5">
                <Label htmlFor="tayangan-isi">
                  {form.jenis === 'poster'
                    ? 'Catatan singkat (opsional)'
                    : 'Isi pengumuman'}
                </Label>
                <Textarea
                  id="tayangan-isi"
                  rows={3}
                  maxLength={1000}
                  placeholder={
                    form.jenis === 'poster'
                      ? 'Keterangan tambahan untuk admin…'
                      : 'Tulis isi informasi yang ditampilkan di layar TV…'
                  }
                  value={form.isi}
                  aria-invalid={Boolean(galatKolom['tayangan-isi'])}
                  aria-describedby={
                    galatKolom['tayangan-isi']
                      ? 'tayangan-isi-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, isi: val }))
                  }}
                  onBlur={() => validasiKolomForm('tayangan-isi', form)}
                />
                {galatKolom['tayangan-isi'] && (
                  <p
                    id="tayangan-isi-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['tayangan-isi']}
                  </p>
                )}
              </div>
            )}

            {(form.jenis === 'ayat' || form.jenis === 'doa') && (
              <div className="grid gap-4">
                {(form.teksArab || form.terjemahan) && (
                  <div className="grid gap-2 rounded-lg border bg-muted/30 p-4">
                    <span className="text-xs font-medium text-muted-foreground">
                      Pratinjau di layar
                    </span>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arab text-right text-2xl leading-loose text-foreground"
                    >
                      {form.teksArab}
                    </p>
                    <p className="text-sm leading-relaxed text-foreground">
                      {form.terjemahan}
                    </p>
                    {form.rujukan && (
                      <p className="text-xs font-medium text-muted-foreground">
                        {form.rujukan}
                      </p>
                    )}
                  </div>
                )}

                <div className="grid gap-1.5">
                  <Label htmlFor="tayangan-arab">Teks Arab</Label>
                  <Textarea
                    id="tayangan-arab"
                    dir="rtl"
                    lang="ar"
                    rows={3}
                    maxLength={2000}
                    className="font-arab text-right text-lg leading-loose"
                    value={form.teksArab}
                    aria-invalid={Boolean(galatKolom['tayangan-arab'])}
                    aria-describedby={
                      galatKolom['tayangan-arab']
                        ? 'tayangan-arab-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, teksArab: val }))
                    }}
                    onBlur={() => validasiKolomForm('tayangan-arab', form)}
                  />
                  {galatKolom['tayangan-arab'] && (
                    <p
                      id="tayangan-arab-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['tayangan-arab']}
                    </p>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="tayangan-terjemahan">Terjemahan</Label>
                  <Textarea
                    id="tayangan-terjemahan"
                    rows={3}
                    maxLength={2000}
                    value={form.terjemahan}
                    aria-invalid={Boolean(galatKolom['tayangan-terjemahan'])}
                    aria-describedby={
                      galatKolom['tayangan-terjemahan']
                        ? 'tayangan-terjemahan-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, terjemahan: val }))
                    }}
                    onBlur={() =>
                      validasiKolomForm('tayangan-terjemahan', form)
                    }
                  />
                  {galatKolom['tayangan-terjemahan'] && (
                    <p
                      id="tayangan-terjemahan-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['tayangan-terjemahan']}
                    </p>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="tayangan-rujukan">Rujukan (opsional)</Label>
                  <Input
                    id="tayangan-rujukan"
                    className="min-h-11"
                    maxLength={120}
                    placeholder="Contoh: QS Al-Baqarah 2:255"
                    value={form.rujukan}
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, rujukan: val }))
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="tayangan-mulai">Mulai tanggal</Label>
                <Input
                  id="tayangan-mulai"
                  type="date"
                  className="min-h-11"
                  value={form.mulaiTanggal}
                  aria-invalid={Boolean(galatKolom['tayangan-mulai'])}
                  aria-describedby={
                    galatKolom['tayangan-mulai']
                      ? 'tayangan-mulai-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, mulaiTanggal: val }))
                  }}
                  onBlur={() => validasiKolomForm('tayangan-mulai', form)}
                />
                {galatKolom['tayangan-mulai'] && (
                  <p
                    id="tayangan-mulai-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['tayangan-mulai']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="tayangan-selesai">
                  Selesai tanggal (opsional)
                </Label>
                <Input
                  id="tayangan-selesai"
                  type="date"
                  className="min-h-11"
                  value={form.selesaiTanggal}
                  aria-invalid={Boolean(galatKolom['tayangan-selesai'])}
                  aria-describedby={
                    galatKolom['tayangan-selesai']
                      ? 'tayangan-selesai-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, selesaiTanggal: val }))
                  }}
                  onBlur={() => validasiKolomForm('tayangan-selesai', form)}
                />
                {galatKolom['tayangan-selesai'] && (
                  <p
                    id="tayangan-selesai-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['tayangan-selesai']}
                  </p>
                )}
              </div>
            </div>

            <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border p-3">
              <div className="grid gap-0.5">
                <Label htmlFor="tayangan-aktif">Tayangkan sekarang</Label>
                <span className="text-xs text-muted-foreground">
                  Tayangan nonaktif tetap tersimpan tetapi tidak diputar di TV.
                </span>
              </div>
              <Switch
                id="tayangan-aktif"
                checked={form.aktif}
                onCheckedChange={(checked) =>
                  setForm((s) => ({ ...s, aktif: checked }))
                }
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanTayangan}
              >
                {menyimpanTayangan
                  ? 'Menyimpan…'
                  : sedangEdit
                    ? 'Perbarui tayangan'
                    : 'Simpan tayangan'}
              </Button>
              {sedangEdit && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => resetForm()}
                >
                  Batal ubah
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Daftar urutan tayangan</h2>
          </CardTitle>
          <CardDescription>
            Urutkan tayangan menggunakan tombol Naik atau Turun, aktifkan atau
            nonaktifkan, atau ubah isinya.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {galatList && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatList}</AlertDescription>
            </Alert>
          )}

          {daftar.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada tayangan yang tersimpan.
            </p>
          ) : (
            <div className="grid gap-3">
              {daftar.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-lg border p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 gap-3">
                      {item.jenis === 'poster' && item.gambarUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.gambarUrl}
                          alt={item.judul}
                          className="h-16 w-24 shrink-0 rounded border object-cover"
                        />
                      )}
                      <div className="grid min-w-0 gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {item.judul}
                          </span>
                          <Badge variant="outline">
                            {LABEL_JENIS[item.jenis]}
                          </Badge>
                          <Badge variant={item.aktif ? 'default' : 'secondary'}>
                            {item.aktif ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                          {item.sorot && item.jenis === 'poster' && (
                            <Badge variant="secondary">Sorot penuh</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Mulai {formatTanggalPendek(item.mulaiTanggal)}
                          {item.selesaiTanggal
                            ? ` · Sampai ${formatTanggalPendek(item.selesaiTanggal)}`
                            : ' · Tanpa batas akhir'}
                        </p>
                        {item.isi && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {item.isi}
                          </p>
                        )}
                        {item.rujukan && (
                          <p className="text-xs text-muted-foreground">
                            {item.rujukan}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex min-h-11 items-center gap-2 self-start">
                      <Switch
                        id={`aktif-tayangan-${item.id}`}
                        aria-label={`Aktifkan tayangan ${item.judul}`}
                        checked={item.aktif}
                        disabled={mengubahAktifId === item.id}
                        onCheckedChange={(checked) =>
                          void toggleAktif(item, checked)
                        }
                      />
                      <Label
                        htmlFor={`aktif-tayangan-${item.id}`}
                        className="text-xs text-muted-foreground"
                      >
                        Aktif
                      </Label>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 min-w-11"
                      disabled={idx === 0 || memprosesUrutan}
                      onClick={() => void geserUrutan(idx, -1)}
                    >
                      Naik
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 min-w-11"
                      disabled={idx === daftar.length - 1 || memprosesUrutan}
                      onClick={() => void geserUrutan(idx, 1)}
                    >
                      Turun
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 flex-1 sm:flex-none"
                      onClick={() => muatEdit(item)}
                    >
                      Ubah tayangan
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      className="min-h-11 flex-1 sm:flex-none"
                      onClick={() => {
                        setGalatList(null)
                        setKonfirmasiHapus(item)
                      }}
                    >
                      Hapus tayangan
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={konfirmasiHapus !== null}
        onOpenChange={(open) => {
          if (!open && menghapusId === null) {
            setKonfirmasiHapus(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus tayangan</DialogTitle>
            <DialogDescription>
              {konfirmasiHapus
                ? `Hapus tayangan "${konfirmasiHapus.judul}" dari daftar?`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setKonfirmasiHapus(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              aria-busy={menghapusId !== null}
              onClick={() => {
                if (konfirmasiHapus) void eksekusiHapus(konfirmasiHapus)
              }}
            >
              {menghapusId !== null ? 'Menghapus…' : 'Hapus tayangan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
