'use client'

import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, ListPlus, Radio, Video } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import {
  hapusItem,
  namaItemPlaylist,
  pilihanBelumDitambahkan,
  pindahItem,
  tambahItem,
} from '#/lib/admin/playlist-form'
import { SkemaSiaran } from '#/lib/admin/skema-m3'
import type { HasilInfoMurottal, KodeQari } from '#/lib/equran/ayat-doa'
import { MAKS_ITEM_PLAYLIST } from '#/lib/siaran/playlist'
import type { ItemPlaylist } from '#/lib/siaran/playlist'
import { ekstrakIdYoutube } from '#/lib/siaran/youtube'
import type { HasilCekOembedYoutube } from '#/lib/siaran/youtube'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  hapusSiaranAction,
  simpanSiaranAction,
  ubahAktifSiaranAction,
} from '../actions-m3'
import {
  dariDatetimeLocal,
  formatTanggalPendek,
  formatWaktuZona,
  keNilaiDatetimeLocal,
  singkatanZona,
} from '../format'
import { DaftarPlaylist } from './DaftarPlaylist'

export type JenisSiaran = 'youtube' | 'murottal'
export type BerulangSiaran = 'tidak' | 'harian' | 'mingguan'

export type SiaranItem = {
  id: number
  jenis: JenisSiaran
  judul: string
  pemateri: string | null
  videoId: string | null
  url: string | null
  isSiaranLangsung: boolean
  qari: string | null
  qariNama: string | null
  suratNomor: number | null
  suratNama: string | null
  daftar: ItemPlaylist[]
  mulaiIso: string
  selesaiIso: string
  berulang: BerulangSiaran
  berulangSampai: string | null
  aktif: boolean
}

type FormSiaranState = {
  id?: number
  jenis: JenisSiaran
  judul: string
  pemateri: string
  url: string
  videoId: string
  isSiaranLangsung: boolean
  qari: KodeQari
  qariNama: string
  suratNomor: string
  suratNama: string
  daftar: ItemPlaylist[]
  mulai: string
  selesai: string
  berulang: BerulangSiaran
  berulangSampai: string
  aktif: boolean
}

type InfoYoutubeTerverifikasi = {
  videoId: string
  title: string
  authorName: string | null
}

type GalatRingkasan = { id: string; pesan: string }

const LABEL_BERULANG: Record<BerulangSiaran, string> = {
  tidak: 'Tidak berulang',
  harian: 'Harian',
  mingguan: 'Mingguan',
}

function buatFormKosong(jenis: JenisSiaran = 'youtube'): FormSiaranState {
  return {
    jenis,
    judul: '',
    pemateri: '',
    url: '',
    videoId: '',
    isSiaranLangsung: false,
    qari: '05',
    qariNama: 'Misyari Rasyid Al-Afasi',
    suratNomor: '',
    suratNama: '',
    daftar: [],
    mulai: '',
    selesai: '',
    berulang: 'tidak',
    berulangSampai: '',
    aktif: true,
  }
}

function buatFormDariItem(item: SiaranItem, zona: ZonaWaktu): FormSiaranState {
  // Pada playlist, kolom tunggal hanya salinan item pertama; pemilih dikosongkan.
  const adaPlaylist = item.daftar.length > 0
  return {
    id: item.id,
    jenis: item.jenis,
    judul: item.judul,
    pemateri: item.pemateri ?? '',
    url: adaPlaylist ? '' : (item.url ?? item.videoId ?? ''),
    videoId: adaPlaylist ? '' : (item.videoId ?? ''),
    isSiaranLangsung: adaPlaylist ? false : item.isSiaranLangsung,
    qari: (item.qari as KodeQari | null) ?? '05',
    qariNama: item.qariNama ?? 'Misyari Rasyid Al-Afasi',
    suratNomor:
      item.suratNomor !== null && !adaPlaylist ? String(item.suratNomor) : '',
    suratNama: adaPlaylist ? '' : (item.suratNama ?? ''),
    daftar: item.daftar,
    mulai: keNilaiDatetimeLocal(item.mulaiIso, zona),
    selesai: keNilaiDatetimeLocal(item.selesaiIso, zona),
    berulang: item.berulang,
    berulangSampai: item.berulangSampai ?? '',
    aktif: item.aktif,
  }
}

function kePayloadSiaran(
  f: FormSiaranState,
  zona: ZonaWaktu,
  audioMurottalUrl: string | null = null,
) {
  const isYoutube = f.jenis === 'youtube'
  const adaPlaylist = f.daftar.length > 0
  const urlBersih = adaPlaylist ? '' : f.url.trim()
  const videoIdYoutube =
    isYoutube && !adaPlaylist
      ? ekstrakIdYoutube(urlBersih) || f.videoId.trim() || null
      : null

  return {
    id: f.id,
    jenis: f.jenis,
    judul: f.judul,
    pemateri: isYoutube ? f.pemateri || null : null,
    url: isYoutube
      ? urlBersih || null
      : adaPlaylist
        ? null
        : audioMurottalUrl || null,
    videoId: videoIdYoutube,
    isSiaranLangsung: isYoutube && !adaPlaylist ? f.isSiaranLangsung : false,
    qari: isYoutube ? null : f.qari,
    qariNama: isYoutube ? null : f.qariNama || null,
    suratNomor:
      isYoutube || adaPlaylist || f.suratNomor.trim() === ''
        ? null
        : Number(f.suratNomor),
    suratNama: isYoutube || adaPlaylist ? null : f.suratNama || null,
    daftar: f.daftar,
    mulai: dariDatetimeLocal(f.mulai, zona) ?? '',
    selesai: dariDatetimeLocal(f.selesai, zona) ?? '',
    berulang: f.berulang,
    berulangSampai:
      f.berulang !== 'tidak' && f.berulangSampai ? f.berulangSampai : null,
    aktif: f.aktif,
  }
}

function idKolomSiaran(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'daftar') return 'siaran-daftar'
  if (k === 'url' || k === 'videoId') return 'siaran-url'
  if (k === 'judul') return 'siaran-judul'
  if (k === 'pemateri') return 'siaran-pemateri'
  if (k === 'qari') return 'siaran-qari'
  if (k === 'suratNomor') return 'siaran-surat'
  if (k === 'mulai') return 'siaran-mulai'
  if (k === 'selesai') return 'siaran-selesai'
  if (k === 'berulangSampai') return 'siaran-berulang-sampai'
  return 'form-siaran'
}

function periksaFormSiaran(
  f: FormSiaranState,
  zona: ZonaWaktu,
): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaSiaran.safeParse(kePayloadSiaran(f, zona))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomSiaran(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function keSiaranItem(baris: {
  id: number
  jenis: string
  judul: string
  pemateri: string | null
  videoId: string | null
  url: string | null
  isSiaranLangsung: boolean
  qari: string | null
  qariNama: string | null
  suratNomor: number | null
  suratNama: string | null
  daftar: ItemPlaylist[]
  mulai: Date | string
  selesai: Date | string
  berulang: string
  berulangSampai: string | null
  aktif: boolean
}): SiaranItem {
  const mulaiDate =
    baris.mulai instanceof Date ? baris.mulai : new Date(baris.mulai)
  const selesaiDate =
    baris.selesai instanceof Date ? baris.selesai : new Date(baris.selesai)

  return {
    id: baris.id,
    jenis: baris.jenis === 'murottal' ? 'murottal' : 'youtube',
    judul: baris.judul,
    pemateri: baris.pemateri,
    videoId: baris.videoId,
    url: baris.url,
    isSiaranLangsung: baris.isSiaranLangsung,
    qari: baris.qari,
    qariNama: baris.qariNama,
    suratNomor: baris.suratNomor,
    suratNama: baris.suratNama,
    daftar: baris.daftar,
    mulaiIso: mulaiDate.toISOString(),
    selesaiIso: selesaiDate.toISOString(),
    berulang:
      baris.berulang === 'harian' || baris.berulang === 'mingguan'
        ? baris.berulang
        : 'tidak',
    berulangSampai: baris.berulangSampai,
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

export function SiaranClient({
  daftarAwal,
  zona,
  nowMsAwal,
}: {
  daftarAwal: SiaranItem[]
  zona: ZonaWaktu
  nowMsAwal: number
}) {
  const router = useRouter()
  const [daftar, setDaftar] = useState<SiaranItem[]>(daftarAwal)

  const [awalForm, setAwalForm] = useState<FormSiaranState>(() =>
    buatFormKosong('youtube'),
  )
  const [form, setForm] = useState<FormSiaranState>(() =>
    buatFormKosong('youtube'),
  )
  const [judulTersentuh, setJudulTersentuh] = useState(false)

  const [sedangCekYoutube, setSedangCekYoutube] = useState(false)
  const [infoYoutube, setInfoYoutube] =
    useState<InfoYoutubeTerverifikasi | null>(null)
  const [galatCekYoutube, setGalatCekYoutube] = useState<string | null>(null)
  const [pesanPlaylist, setPesanPlaylist] = useState<string | null>(null)
  const [pengumumanPlaylist, setPengumumanPlaylist] = useState('')

  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [mengubahAktifId, setMengubahAktifId] = useState<number | null>(null)
  const [statusUmum, setStatusUmum] = useState('')

  const [konfirmasiHapus, setKonfirmasiHapus] = useState<SiaranItem | null>(
    null,
  )
  const [menghapusId, setMenghapusId] = useState<number | null>(null)
  const [galatAksiList, setGalatAksiList] = useState<string | null>(null)

  const ringkasanRef = useRef<HTMLDivElement>(null)
  const urlInputRef = useRef<HTMLInputElement>(null)
  const suratTriggerRef = useRef<HTMLButtonElement>(null)
  // Playlist milik tab yang sedang tidak aktif: berpindah tab tidak boleh menghapus daftar yang sudah disusun.
  const daftarTabLain = useRef<Partial<Record<JenisSiaran, ItemPlaylist[]>>>({})
  const judulInputRef = useRef<HTMLInputElement>(null)

  const murottalQuery = useQuery({
    queryKey: ['equran-murottal'],
    queryFn: () => ambilJsonApi<HasilInfoMurottal>('/api/equran/murottal'),
    staleTime: 24 * 60 * 60 * 1000,
    enabled: form.jenis === 'murottal',
  })

  const qariList = useMemo(
    () => murottalQuery.data?.qariList ?? [],
    [murottalQuery.data],
  )
  const daftarSurat = useMemo(
    () => murottalQuery.data?.daftarSurat ?? [],
    [murottalQuery.data],
  )

  const suratTerpilih = useMemo(() => {
    if (!form.suratNomor) return undefined
    const nomor = Number(form.suratNomor)
    return daftarSurat.find((s) => s.nomor === nomor)
  }, [daftarSurat, form.suratNomor])

  const audioUrl = useMemo(() => {
    if (form.jenis !== 'murottal' || !suratTerpilih) return null
    return suratTerpilih.audioFull[form.qari] ?? null
  }, [form.jenis, form.qari, suratTerpilih])

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awalForm),
    [form, awalForm],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan jadwal siaran belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (failTick > 0) ringkasanRef.current?.focus()
  }, [failTick])

  function validasiKolom(id: string, nilai: FormSiaranState) {
    const { kolom } = periksaFormSiaran(nilai, zona)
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

  function gantiTabJenis(jenisBaru: JenisSiaran) {
    if (jenisBaru === form.jenis) return
    daftarTabLain.current[form.jenis] = form.daftar
    const dipulihkan = daftarTabLain.current[jenisBaru] ?? []
    setForm((s) => ({
      ...s,
      jenis: jenisBaru,
      daftar: dipulihkan,
    }))
    setPengumumanPlaylist('')
    setGalatKolom({})
    setRingkasanGalat([])
    setGalatCekYoutube(null)
    setPesanPlaylist(null)
  }

  function resetForm(jenis: JenisSiaran = form.jenis) {
    const kosong = buatFormKosong(jenis)
    setForm(kosong)
    setAwalForm(kosong)
    daftarTabLain.current = {}
    setPengumumanPlaylist('')
    setJudulTersentuh(false)
    setInfoYoutube(null)
    setGalatCekYoutube(null)
    setPesanPlaylist(null)
    setGalatKolom({})
    setRingkasanGalat([])
  }

  function muatEdit(item: SiaranItem) {
    const terisi = buatFormDariItem(item, zona)
    setForm(terisi)
    setAwalForm(terisi)
    daftarTabLain.current = {}
    setPengumumanPlaylist('')
    setJudulTersentuh(true)
    setInfoYoutube(null)
    setGalatCekYoutube(null)
    setPesanPlaylist(null)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    if (item.jenis === 'youtube') {
      urlInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    } else {
      judulInputRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }
  }

  async function cekVideoYoutube() {
    if (sedangCekYoutube) return
    const masukan = form.url.trim()
    if (!masukan) {
      setInfoYoutube(null)
      setGalatCekYoutube(
        'Masukkan tautan atau ID video YouTube terlebih dahulu',
      )
      return
    }

    setSedangCekYoutube(true)
    setGalatCekYoutube(null)
    setInfoYoutube(null)
    try {
      const res = await fetch(
        `/api/siaran/cek-youtube?url=${encodeURIComponent(masukan)}`,
      )
      const json = (await res.json()) as
        HasilCekOembedYoutube | { error?: string }

      if (!res.ok) {
        setGalatCekYoutube(
          'error' in json && json.error
            ? json.error
            : 'Tautan atau ID video YouTube tidak valid',
        )
        return
      }

      const hasil = json as HasilCekOembedYoutube
      if (!hasil.ok) {
        setGalatCekYoutube(hasil.error)
        return
      }

      setInfoYoutube({
        videoId: hasil.videoId,
        title: hasil.title,
        authorName: hasil.authorName,
      })
      setForm((s) => ({
        ...s,
        videoId: hasil.videoId,
        judul: s.judul.trim() === '' ? hasil.title : s.judul,
        pemateri:
          s.pemateri.trim() === '' && hasil.authorName
            ? hasil.authorName
            : s.pemateri,
      }))
      setGalatKolom((prev) => {
        const salinan = { ...prev }
        delete salinan['siaran-url']
        if (hasil.title) delete salinan['siaran-judul']
        return salinan
      })
    } catch (err) {
      setGalatCekYoutube(
        err instanceof Error ? err.message : 'Gagal memeriksa video YouTube',
      )
    } finally {
      setSedangCekYoutube(false)
    }
  }

  function pilihQari(qariId: KodeQari) {
    const qariObj = qariList.find((q) => q.id === qariId)
    setForm((s) => ({
      ...s,
      qari: qariId,
      qariNama: qariObj?.nama ?? s.qariNama,
    }))
  }

  function pilihSurat(nomorStr: string) {
    const nomor = Number(nomorStr)
    const surat = daftarSurat.find((s) => s.nomor === nomor)
    const namaSurat = surat?.namaLatin ?? ''
    setForm((s) => {
      // Pada playlist judul mengikuti surat pertama; pilihan berikutnya tidak mengubahnya.
      const harusIsiJudul =
        s.judul.trim() === '' || (!judulTersentuh && s.daftar.length === 0)
      return {
        ...s,
        suratNomor: nomorStr,
        suratNama: namaSurat,
        judul: harusIsiJudul && namaSurat ? `Murottal ${namaSurat}` : s.judul,
      }
    })
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      delete salinan['siaran-surat']
      if (namaSurat) delete salinan['siaran-judul']
      return salinan
    })
  }

  function ubahDaftar(daftarBaru: ItemPlaylist[]) {
    setForm((s) => ({ ...s, daftar: daftarBaru }))
    setPesanPlaylist(null)
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      delete salinan['siaran-daftar']
      return salinan
    })
  }

  function fokusKePemilih() {
    if (form.jenis === 'youtube') urlInputRef.current?.focus()
    else suratTriggerRef.current?.focus()
  }

  function pindahItemPlaylist(indeks: number, arah: -1 | 1) {
    const item = form.daftar[indeks]
    if (!item) return
    ubahDaftar(pindahItem(form.daftar, indeks, arah))
    setPengumumanPlaylist(
      `${namaItemPlaylist(item, form.jenis)} dipindah ke posisi ${indeks + arah + 1} dari ${form.daftar.length}`,
    )
  }

  function hapusItemPlaylist(indeks: number) {
    const item = form.daftar[indeks]
    if (!item) return
    const sisa = hapusItem(form.daftar, indeks)
    ubahDaftar(sisa)
    setPengumumanPlaylist(
      `${namaItemPlaylist(item, form.jenis)} dihapus dari playlist. Sisa ${sisa.length} item`,
    )
    // Daftar kosong menghilang bersama tombol yang berfokus; arahkan ke tempat menambah item.
    if (sisa.length === 0) fokusKePemilih()
  }

  function blokPlaylist(jenis: JenisSiaran) {
    const tersedia = form.daftar.length
    const penuh = tersedia >= MAKS_ITEM_PLAYLIST
    return (
      <div className="grid gap-2">
        {tersedia > 0 && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">
                Playlist ({tersedia}/{MAKS_ITEM_PLAYLIST})
              </span>
            </div>
            <DaftarPlaylist
              id="siaran-daftar"
              items={form.daftar}
              jenis={jenis}
              jumlahAyat={(nomor) =>
                daftarSurat.find((s) => s.nomor === nomor)?.jumlahAyat
              }
              onPindah={pindahItemPlaylist}
              onHapus={hapusItemPlaylist}
            />
          </>
        )}
        {penuh && (
          <p className="text-xs text-muted-foreground">
            Playlist sudah penuh (maksimal {MAKS_ITEM_PLAYLIST} item).
          </p>
        )}
        {pesanPlaylist && (
          <p role="alert" className="text-xs text-destructive">
            {pesanPlaylist}
          </p>
        )}
        {galatKolom['siaran-daftar'] && (
          <p role="alert" className="text-xs text-destructive">
            {galatKolom['siaran-daftar']}
          </p>
        )}
        {tersedia > 0 && (
          <p className="text-xs text-muted-foreground">
            {jenis === 'youtube'
              ? 'Video diputar berurutan; setelah video terakhir, daftar diulang dari awal sampai jam selesai.'
              : 'Surat diputar berurutan. Setelah surat terakhir, daftar diulang dari awal sampai jam selesai.'}
          </p>
        )}
      </div>
    )
  }

  function tambahVideoKePlaylist() {
    if (!infoYoutube) return
    if (form.isSiaranLangsung) {
      setPesanPlaylist('Siaran langsung tidak bisa dimasukkan ke playlist')
      return
    }
    const hasil = tambahItem(
      form.daftar,
      { videoId: infoYoutube.videoId, judul: infoYoutube.title },
      { kunci: (it) => it.videoId },
    )
    if (!hasil.ok) {
      setPesanPlaylist(hasil.pesan)
      return
    }
    ubahDaftar(hasil.daftar)
    setForm((s) => ({ ...s, url: '', videoId: '' }))
    setInfoYoutube(null)
    setPengumumanPlaylist(
      `${infoYoutube.title} ditambahkan ke playlist. Total ${hasil.daftar.length} item`,
    )
    // Kotak info (dan tombolnya) menghilang; fokus ke kolom tautan untuk video berikutnya.
    urlInputRef.current?.focus()
  }

  function tambahSuratKePlaylist() {
    if (!suratTerpilih) {
      setPesanPlaylist('Pilih surat terlebih dahulu')
      return
    }
    const hasil = tambahItem(
      form.daftar,
      { suratNomor: suratTerpilih.nomor, suratNama: suratTerpilih.namaLatin },
      { kunci: (it) => it.suratNomor },
    )
    if (!hasil.ok) {
      setPesanPlaylist(hasil.pesan)
      return
    }
    ubahDaftar(hasil.daftar)
    setForm((s) => ({ ...s, suratNomor: '', suratNama: '' }))
    setPengumumanPlaylist(
      `${suratTerpilih.namaLatin} ditambahkan ke playlist. Total ${hasil.daftar.length} item`,
    )
    suratTriggerRef.current?.focus()
  }

  async function kirimForm(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpan) return

    const qariObj = qariList.find((q) => q.id === form.qari)
    const formSiap: FormSiaranState =
      form.jenis === 'murottal'
        ? {
            ...form,
            qariNama: qariObj?.nama ?? form.qariNama,
            suratNama: suratTerpilih?.namaLatin ?? form.suratNama,
          }
        : form

    const { kolom, ringkasan } = periksaFormSiaran(formSiap, zona)
    const tertunda = pilihanBelumDitambahkan(formSiap)
    if (tertunda && !kolom[tertunda.id]) {
      kolom[tertunda.id] = tertunda.pesan
      ringkasan.push({ id: tertunda.id, pesan: tertunda.pesan })
    }
    if (ringkasan.length > 0) {
      setGalatKolom(kolom)
      setRingkasanGalat(ringkasan)
      setStatusUmum('')
      setFailTick((n) => n + 1)
      return
    }

    setMenyimpan(true)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    try {
      const payload = kePayloadSiaran(formSiap, zona, audioUrl)
      const res = await simpanSiaranAction(payload)
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-siaran', pesan: res.error }])
        setFailTick((n) => n + 1)
        return
      }

      const itemBaru = keSiaranItem(res.baris)
      setDaftar((prev) => {
        const tanpa = prev.filter((d) => d.id !== itemBaru.id)
        return [...tanpa, itemBaru].sort(
          (a, b) =>
            new Date(a.mulaiIso).getTime() - new Date(b.mulaiIso).getTime() ||
            a.id - b.id,
        )
      })
      const adalahEdit = form.id !== undefined
      resetForm(itemBaru.jenis)
      setStatusUmum(
        adalahEdit
          ? `Siaran "${itemBaru.judul}" diperbarui`
          : `Siaran "${itemBaru.judul}" ditambahkan`,
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan siaran'
      setRingkasanGalat([{ id: 'form-siaran', pesan }])
      setFailTick((n) => n + 1)
    } finally {
      setMenyimpan(false)
    }
  }

  async function ubahAktif(item: SiaranItem, aktif: boolean) {
    if (mengubahAktifId !== null) return
    setMengubahAktifId(item.id)
    setGalatAksiList(null)
    try {
      const res = await ubahAktifSiaranAction({ id: item.id, aktif })
      if (!res.ok) {
        setGalatAksiList(res.error)
        return
      }
      const diperbarui = keSiaranItem(res.baris)
      setDaftar((prev) =>
        prev.map((d) => (d.id === diperbarui.id ? diperbarui : d)),
      )
      if (form.id === diperbarui.id) {
        setForm((s) => ({ ...s, aktif }))
        setAwalForm((s) => ({ ...s, aktif }))
      }
      setStatusUmum(
        aktif
          ? `Siaran "${item.judul}" diaktifkan di TV`
          : `Siaran "${item.judul}" dinonaktifkan dari TV`,
      )
      router.refresh()
    } catch (err) {
      setGalatAksiList(
        err instanceof Error ? err.message : 'Gagal mengubah status siaran',
      )
    } finally {
      setMengubahAktifId(null)
    }
  }

  async function eksekusiHapus(item: SiaranItem) {
    if (menghapusId !== null) return
    setMenghapusId(item.id)
    setGalatAksiList(null)
    try {
      const res = await hapusSiaranAction(item.id)
      if (!res.ok) {
        setGalatAksiList(res.error)
        return
      }
      setDaftar((prev) => prev.filter((d) => d.id !== item.id))
      if (form.id === item.id) {
        resetForm(item.jenis)
      }
      setKonfirmasiHapus(null)
      setStatusUmum(`Siaran "${item.judul}" dihapus`)
      router.refresh()
    } catch (err) {
      setGalatAksiList(
        err instanceof Error ? err.message : 'Gagal menghapus siaran',
      )
    } finally {
      setMenghapusId(null)
    }
  }

  const sedangEdit = form.id !== undefined

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Siaran kajian & murottal
        </h1>
        <p className="text-sm text-muted-foreground">
          Jadwalkan tayangan video YouTube kajian atau audio murottal Al-Quran
          di layar TV ({singkatanZona(zona)}).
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
            <h2 className="text-base font-semibold">
              {sedangEdit ? 'Ubah jadwal siaran' : 'Tambah jadwal siaran'}
            </h2>
          </CardTitle>
          <CardDescription>
            Pilih sumber siaran YouTube Kajian atau Murottal Al-Quran lalu
            tentukan jadwal tayangnya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-siaran"
            onSubmit={kirimForm}
            noValidate
            className="grid gap-5"
          >
            {ringkasanGalat.length > 0 && (
              <Alert
                variant="destructive"
                ref={ringkasanRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertTitle>Periksa isian berikut</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {ringkasanGalat.map((g) => (
                      <li key={g.id}>
                        {g.id === 'form-siaran' ? (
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

            <p role="status" aria-live="polite" className="sr-only">
              {pengumumanPlaylist}
            </p>

            <Tabs
              value={form.jenis}
              onValueChange={(v) => gantiTabJenis(v as JenisSiaran)}
            >
              <TabsList className="w-full sm:w-fit">
                <TabsTrigger value="youtube">
                  <Video aria-hidden="true" className="size-4" />
                  <span>YouTube Kajian</span>
                </TabsTrigger>
                <TabsTrigger value="murottal">
                  <Radio aria-hidden="true" className="size-4" />
                  <span>Murottal Al-Quran</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="youtube" className="mt-4 grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="siaran-url">Tautan atau ID YouTube</Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      ref={urlInputRef}
                      id="siaran-url"
                      className="min-h-11 flex-1"
                      maxLength={500}
                      placeholder="https://youtube.com/watch?v=... atau ID 11 karakter"
                      value={form.url}
                      aria-invalid={Boolean(galatKolom['siaran-url'])}
                      aria-describedby={
                        galatKolom['siaran-url']
                          ? 'siaran-url-galat'
                          : undefined
                      }
                      onChange={(e) => {
                        const val = e.target.value
                        setForm((s) => ({ ...s, url: val }))
                        setInfoYoutube(null)
                        setGalatCekYoutube(null)
                      }}
                      onBlur={() => validasiKolom('siaran-url', form)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 shrink-0"
                      aria-busy={sedangCekYoutube}
                      onClick={() => void cekVideoYoutube()}
                    >
                      {sedangCekYoutube ? 'Memeriksa…' : 'Cek video'}
                    </Button>
                  </div>
                  {galatKolom['siaran-url'] && (
                    <p
                      id="siaran-url-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['siaran-url']}
                    </p>
                  )}
                  {galatCekYoutube && (
                    <Alert variant="destructive" role="alert" className="mt-1">
                      <AlertDescription>{galatCekYoutube}</AlertDescription>
                    </Alert>
                  )}
                  {infoYoutube && (
                    <div className="mt-1 flex flex-col gap-1.5 rounded-lg border bg-muted/40 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default" className="gap-1">
                          <CheckCircle2 aria-hidden="true" className="size-3" />
                          <span>Siap diputar</span>
                        </Badge>
                        {infoYoutube.authorName && (
                          <Badge variant="secondary">
                            {infoYoutube.authorName}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          ID: {infoYoutube.videoId}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        {infoYoutube.title}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        className="mt-1 min-h-11 w-full sm:w-fit"
                        disabled={form.daftar.length >= MAKS_ITEM_PLAYLIST}
                        onClick={tambahVideoKePlaylist}
                      >
                        <ListPlus aria-hidden="true" />
                        Tambah ke playlist
                      </Button>
                    </div>
                  )}
                </div>

                {blokPlaylist('youtube')}

                <div className="grid gap-1.5">
                  <Label htmlFor="siaran-pemateri">Pemateri (opsional)</Label>
                  <Input
                    id="siaran-pemateri"
                    className="min-h-11"
                    maxLength={120}
                    placeholder="Contoh: Ust. Adi Hidayat / Masjid Al Akhyar TV"
                    value={form.pemateri}
                    aria-invalid={Boolean(galatKolom['siaran-pemateri'])}
                    aria-describedby={
                      galatKolom['siaran-pemateri']
                        ? 'siaran-pemateri-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, pemateri: val }))
                    }}
                    onBlur={() => validasiKolom('siaran-pemateri', form)}
                  />
                  {galatKolom['siaran-pemateri'] && (
                    <p
                      id="siaran-pemateri-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['siaran-pemateri']}
                    </p>
                  )}
                </div>

                <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="grid gap-0.5">
                    <Label htmlFor="siaran-live">Siaran langsung</Label>
                    <span className="text-xs text-muted-foreground">
                      {form.daftar.length > 0
                        ? 'Siaran langsung tidak bisa digabung dalam playlist.'
                        : 'Tandai bila tautan berasal dari YouTube Live streaming.'}
                    </span>
                  </div>
                  <Switch
                    id="siaran-live"
                    checked={form.isSiaranLangsung}
                    disabled={form.daftar.length > 0}
                    onCheckedChange={(checked) =>
                      setForm((s) => ({ ...s, isSiaranLangsung: checked }))
                    }
                  />
                </div>
              </TabsContent>

              <TabsContent value="murottal" className="mt-4 grid gap-4">
                {murottalQuery.isLoading && (
                  <p role="status" className="text-sm text-muted-foreground">
                    Memuat daftar qari dan surat Al-Quran…
                  </p>
                )}

                {murottalQuery.isError && (
                  <Alert variant="destructive" role="alert">
                    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {murottalQuery.error instanceof Error
                          ? murottalQuery.error.message
                          : 'Gagal memuat data murottal dari equran.id'}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        onClick={() => void murottalQuery.refetch()}
                      >
                        Coba lagi
                      </Button>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="siaran-qari">Qari</Label>
                    <Select
                      value={form.qari}
                      onValueChange={(val) => pilihQari(val as KodeQari)}
                    >
                      <SelectTrigger
                        id="siaran-qari"
                        className="min-h-11 w-full"
                        aria-invalid={Boolean(galatKolom['siaran-qari'])}
                      >
                        <SelectValue placeholder="Pilih qari" />
                      </SelectTrigger>
                      <SelectContent>
                        {qariList.length > 0 ? (
                          qariList.map((q) => (
                            <SelectItem key={q.id} value={q.id}>
                              {q.id} · {q.nama}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value={form.qari}>
                            {form.qari} · {form.qariNama || 'Misyari Rasyid'}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    {galatKolom['siaran-qari'] && (
                      <p className="text-xs text-destructive">
                        {galatKolom['siaran-qari']}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-1.5">
                    <Label htmlFor="siaran-surat">Surat Al-Quran</Label>
                    <Select
                      value={form.suratNomor}
                      onValueChange={pilihSurat}
                      disabled={
                        daftarSurat.length === 0 && form.suratNomor === ''
                      }
                    >
                      <SelectTrigger
                        ref={suratTriggerRef}
                        id="siaran-surat"
                        className="min-h-11 w-full"
                        aria-invalid={Boolean(galatKolom['siaran-surat'])}
                      >
                        <SelectValue placeholder="Pilih surat (1–114)" />
                      </SelectTrigger>
                      <SelectContent>
                        {daftarSurat.length > 0 ? (
                          daftarSurat.map((s) => (
                            <SelectItem key={s.nomor} value={String(s.nomor)}>
                              {s.nomor}. {s.namaLatin} ({s.jumlahAyat} ayat)
                            </SelectItem>
                          ))
                        ) : form.suratNomor ? (
                          <SelectItem value={form.suratNomor}>
                            {form.suratNomor}. {form.suratNama || 'Surat'}
                          </SelectItem>
                        ) : null}
                      </SelectContent>
                    </Select>
                    {galatKolom['siaran-surat'] && (
                      <p className="text-xs text-destructive">
                        {galatKolom['siaran-surat']}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 w-full sm:w-fit"
                    disabled={form.daftar.length >= MAKS_ITEM_PLAYLIST}
                    onClick={tambahSuratKePlaylist}
                  >
                    <ListPlus aria-hidden="true" />
                    Tambah ke playlist
                  </Button>
                  {blokPlaylist('murottal')}
                </div>

                {audioUrl && (
                  <div className="grid gap-2 rounded-lg border bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">
                      Pratinjau audio murottal
                      {suratTerpilih
                        ? ` · ${suratTerpilih.namaLatin} (${form.qariNama})`
                        : ''}
                    </span>
                    <audio
                      key={audioUrl}
                      controls
                      preload="none"
                      src={audioUrl}
                      className="w-full"
                    />
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <div className="grid gap-1.5">
              <Label htmlFor="siaran-judul">Judul tayangan</Label>
              <Input
                ref={judulInputRef}
                id="siaran-judul"
                className="min-h-11"
                maxLength={140}
                placeholder={
                  form.jenis === 'youtube'
                    ? 'Contoh: Kajian Kitab Riyadhus Shalihin'
                    : 'Contoh: Murottal Al-Kahfi'
                }
                value={form.judul}
                aria-invalid={Boolean(galatKolom['siaran-judul'])}
                aria-describedby={
                  galatKolom['siaran-judul'] ? 'siaran-judul-galat' : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setJudulTersentuh(val.trim().length > 0)
                  setForm((s) => ({ ...s, judul: val }))
                }}
                onBlur={() => validasiKolom('siaran-judul', form)}
              />
              {galatKolom['siaran-judul'] && (
                <p id="siaran-judul-galat" className="text-xs text-destructive">
                  {galatKolom['siaran-judul']}
                </p>
              )}
            </div>

            <div className="grid gap-4 rounded-lg border p-4">
              <h3 className="text-sm font-semibold">Jadwal & perulangan</h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="siaran-mulai">
                    Waktu mulai ({singkatanZona(zona)})
                  </Label>
                  <Input
                    id="siaran-mulai"
                    type="datetime-local"
                    className="min-h-11"
                    value={form.mulai}
                    aria-invalid={Boolean(galatKolom['siaran-mulai'])}
                    aria-describedby={
                      galatKolom['siaran-mulai']
                        ? 'siaran-mulai-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, mulai: val }))
                    }}
                    onBlur={() => validasiKolom('siaran-mulai', form)}
                  />
                  {galatKolom['siaran-mulai'] && (
                    <p
                      id="siaran-mulai-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['siaran-mulai']}
                    </p>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="siaran-selesai">
                    Waktu selesai ({singkatanZona(zona)})
                  </Label>
                  <Input
                    id="siaran-selesai"
                    type="datetime-local"
                    className="min-h-11"
                    value={form.selesai}
                    aria-invalid={Boolean(galatKolom['siaran-selesai'])}
                    aria-describedby={
                      galatKolom['siaran-selesai']
                        ? 'siaran-selesai-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, selesai: val }))
                    }}
                    onBlur={() => validasiKolom('siaran-selesai', form)}
                  />
                  {galatKolom['siaran-selesai'] && (
                    <p
                      id="siaran-selesai-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['siaran-selesai']}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="siaran-berulang">Berulang</Label>
                  <Select
                    value={form.berulang}
                    onValueChange={(val) =>
                      setForm((s) => ({
                        ...s,
                        berulang: val as BerulangSiaran,
                        berulangSampai: val === 'tidak' ? '' : s.berulangSampai,
                      }))
                    }
                  >
                    <SelectTrigger
                      id="siaran-berulang"
                      className="min-h-11 w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tidak">Tidak berulang</SelectItem>
                      <SelectItem value="harian">Harian</SelectItem>
                      <SelectItem value="mingguan">Mingguan</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {form.berulang !== 'tidak' && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="siaran-berulang-sampai">
                      Berulang sampai (opsional)
                    </Label>
                    <Input
                      id="siaran-berulang-sampai"
                      type="date"
                      className="min-h-11"
                      value={form.berulangSampai}
                      aria-invalid={Boolean(
                        galatKolom['siaran-berulang-sampai'],
                      )}
                      aria-describedby={
                        galatKolom['siaran-berulang-sampai']
                          ? 'siaran-berulang-sampai-galat'
                          : undefined
                      }
                      onChange={(e) => {
                        const val = e.target.value
                        setForm((s) => ({ ...s, berulangSampai: val }))
                      }}
                      onBlur={() =>
                        validasiKolom('siaran-berulang-sampai', form)
                      }
                    />
                    {galatKolom['siaran-berulang-sampai'] && (
                      <p
                        id="siaran-berulang-sampai-galat"
                        className="text-xs text-destructive"
                      >
                        {galatKolom['siaran-berulang-sampai']}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex min-h-11 items-center justify-between gap-3 border-t pt-3">
                <div className="grid gap-0.5">
                  <Label htmlFor="siaran-aktif">Aktif di TV</Label>
                  <span className="text-xs text-muted-foreground">
                    Tayangkan otomatis di layar TV pada rentang waktu di atas.
                  </span>
                </div>
                <Switch
                  id="siaran-aktif"
                  checked={form.aktif}
                  onCheckedChange={(checked) =>
                    setForm((s) => ({ ...s, aktif: checked }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpan}
              >
                {menyimpan
                  ? 'Menyimpan…'
                  : sedangEdit
                    ? 'Perbarui siaran'
                    : 'Simpan siaran'}
              </Button>
              {sedangEdit && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={() => resetForm(form.jenis)}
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
            <h2 className="text-base font-semibold">Daftar siaran terjadwal</h2>
          </CardTitle>
          <CardDescription>
            Kelola status aktif, ubah jadwal, atau hapus siaran yang sudah
            terjadwal.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {galatAksiList && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatAksiList}</AlertDescription>
            </Alert>
          )}

          {daftar.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada siaran yang terjadwal.
            </p>
          ) : (
            <div className="grid gap-3">
              {daftar.map((item) => {
                const sudahLewat =
                  item.berulang === 'tidak' &&
                  new Date(item.selesaiIso).getTime() < nowMsAwal

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {item.judul}
                          </span>
                          <Badge variant="outline">
                            {item.jenis === 'youtube' ? 'YouTube' : 'Murottal'}
                          </Badge>
                          {item.jenis === 'youtube' &&
                            item.isSiaranLangsung && (
                              <Badge variant="destructive">
                                Siaran langsung
                              </Badge>
                            )}
                          {item.daftar.length > 1 && (
                            <Badge variant="outline">
                              Playlist · {item.daftar.length}{' '}
                              {item.jenis === 'youtube' ? 'video' : 'surat'}
                            </Badge>
                          )}
                          {item.berulang !== 'tidak' && (
                            <Badge variant="outline">
                              {LABEL_BERULANG[item.berulang]}
                            </Badge>
                          )}
                          <Badge variant={item.aktif ? 'default' : 'secondary'}>
                            {item.aktif ? 'Aktif' : 'Nonaktif'}
                          </Badge>
                          {sudahLewat && (
                            <Badge variant="outline">Sudah lewat</Badge>
                          )}
                        </div>

                        <p className="text-sm text-foreground">
                          {formatWaktuZona(item.mulaiIso, zona)} –{' '}
                          {formatWaktuZona(item.selesaiIso, zona)}
                        </p>

                        {item.jenis === 'youtube' ? (
                          <p className="text-xs text-muted-foreground">
                            {item.pemateri
                              ? `Pemateri: ${item.pemateri} · `
                              : ''}
                            ID video: {item.videoId ?? '-'}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground">
                            Qari: {item.qariNama ?? item.qari ?? '-'} · Surat:{' '}
                            {item.suratNama ??
                              (item.suratNomor !== null
                                ? `Surat ${item.suratNomor}`
                                : '-')}
                          </p>
                        )}

                        {item.berulang !== 'tidak' && item.berulangSampai && (
                          <p className="text-xs text-muted-foreground">
                            Berulang sampai{' '}
                            {formatTanggalPendek(item.berulangSampai)}
                          </p>
                        )}
                      </div>

                      <div className="flex min-h-11 items-center gap-2 self-start">
                        <Switch
                          id={`aktif-siaran-${item.id}`}
                          aria-label={`Aktifkan siaran ${item.judul}`}
                          checked={item.aktif}
                          disabled={mengubahAktifId === item.id}
                          onCheckedChange={(checked) =>
                            void ubahAktif(item, checked)
                          }
                        />
                        <Label
                          htmlFor={`aktif-siaran-${item.id}`}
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
                        className="min-h-11 flex-1 sm:flex-none"
                        onClick={() => muatEdit(item)}
                      >
                        Ubah
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className="min-h-11 flex-1 sm:flex-none"
                        onClick={() => {
                          setGalatAksiList(null)
                          setKonfirmasiHapus(item)
                        }}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                )
              })}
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
            <DialogTitle>Hapus siaran</DialogTitle>
            <DialogDescription>
              {konfirmasiHapus
                ? `Hapus jadwal siaran "${konfirmasiHapus.judul}" dari daftar?`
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
              {menghapusId !== null ? 'Menghapus…' : 'Hapus siaran'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
