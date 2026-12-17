'use client'

import Link from 'next/link'
import { ExternalLink, Volume2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LayarNormal } from '#/components/tv/LayarNormal'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { useWilayahQuery } from '#/hooks/useWilayahQuery'
import {
  BUNYI_PENGINGAT,
  DAFTAR_TEMA,
  KECEPATAN_TICKER,
  SkemaKecepatanTicker,
  SkemaPengaturanSuara,
  SkemaProfilMasjid,
  SkemaTampilkanKas,
  SkemaTema,
  ZONA_WAKTU,
} from '#/lib/admin/skema'
import type { InputProfilMasjid, KecepatanTicker } from '#/lib/admin/skema'
import type { JadwalHari } from '#/lib/jadwal/types'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import type { NamaTema, TvSnapshot } from '#/lib/tv/snapshot'
import { TEMA, varsTema } from '#/lib/tv/tema'
import { kompresGambarKeWebp, unggahGambar } from '#/lib/upload/gambar-klien'
import { tambahHari, tanggalDiZona, zonaDariProvinsi } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  ambilDaftarKabkotaAction,
  ambilDaftarProvinsiAction,
  simpanFotoLatarAction,
  simpanKecepatanTickerAction,
  simpanPengaturanSuaraAction,
  simpanProfilMasjidAction,
  simpanTampilkanKasAction,
  simpanTemaAction,
  simpanTemaThumbnailAction,
} from '../actions'

const LABEL_ZONA: Record<ZonaWaktu, string> = {
  'Asia/Jakarta': 'WIB (Asia/Jakarta)',
  'Asia/Makassar': 'WITA (Asia/Makassar)',
  'Asia/Jayapura': 'WIT (Asia/Jayapura)',
}

const LABEL_TEMA: Record<NamaTema, string> = {
  zaitun: 'Zaitun',
  kobalt: 'Kobalt',
  pualam: 'Pualam',
  bata: 'Bata',
  arang: 'Arang',
  foto: 'Foto masjid sendiri',
}

type BunyiPengingat = (typeof BUNYI_PENGINGAT)[number]

const OPSIONAL_KECEPATAN_TICKER: Record<
  KecepatanTicker,
  { label: string; keterangan: string }
> = {
  lambat: {
    label: 'Lambat',
    keterangan: 'Menggulir pelan agar teks panjang mudah dibaca dari jauh.',
  },
  sedang: {
    label: 'Sedang',
    keterangan: 'Kecepatan seimbang untuk penggunaan harian.',
  },
  cepat: {
    label: 'Cepat',
    keterangan: 'Menggulir lebih cepat untuk teks berjalan yang ringkas.',
  },
}

const OPSIONAL_BUNYI_PENGINGAT: Record<
  BunyiPengingat,
  { label: string; keterangan: string }
> = {
  mati: {
    label: 'Mati',
    keterangan: 'Layar TV tetap hening saat masuk waktu salat.',
  },
  bip: {
    label: 'Bip lembut',
    keterangan: 'Nada bip dua tingkat yang singkat dan lembut.',
  },
  nada: {
    label: 'Nada pengingat',
    keterangan: 'Putar audio nada pengingat masjid.',
  },
}

const kelasSelect =
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30'

export type PengaturanAwal = {
  nama: string
  alamat: string
  provinsi: string | null
  kabkota: string | null
  lat: number
  lng: number
  zonaWaktu: ZonaWaktu
  tema: NamaTema
  fotoLatarUrl: string | null
  temaThumbnails: Partial<Record<string, string>>
  bunyiPengingat?: BunyiPengingat
  suaraPengumuman?: boolean
  kecepatanTicker?: KecepatanTicker
  tampilkanKasPublik?: boolean
  tampilkanKasSorotan?: boolean
  tampilkanTerjemahanMurottal?: boolean
  murottalPutarKarousel?: boolean
  audioTarhimUrl?: string | null
  audioTarhimMenitSebelum?: number
  audioTarhimWaktu?: string[]
}

type ProfilFormState = {
  nama: string
  alamat: string
  provinsi: string
  kabkota: string
  lat: string
  lng: string
  zonaWaktu: ZonaWaktu
}

type GalatRingkasan = { id: string; pesan: string }

function buatProfilForm(data: PengaturanAwal): ProfilFormState {
  return {
    nama: data.nama,
    alamat: data.alamat,
    provinsi: data.provinsi ?? '',
    kabkota: data.kabkota ?? '',
    lat: String(data.lat),
    lng: String(data.lng),
    zonaWaktu: data.zonaWaktu,
  }
}

const angka = (s: string) =>
  s.trim() === '' ? NaN : Number(s.replace(',', '.'))

function kePayloadProfil(f: ProfilFormState): InputProfilMasjid {
  return {
    nama: f.nama,
    alamat: f.alamat,
    provinsi: f.provinsi || null,
    kabkota: f.kabkota || null,
    lat: angka(f.lat),
    lng: angka(f.lng),
    zonaWaktu: f.zonaWaktu,
  }
}

function idKolomProfil(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'nama') return 'profil-nama'
  if (k === 'alamat') return 'profil-alamat'
  if (k === 'provinsi') return 'profil-provinsi'
  if (k === 'kabkota') return 'profil-kabkota'
  if (k === 'lat') return 'profil-lat'
  if (k === 'lng') return 'profil-lng'
  if (k === 'zonaWaktu') return 'profil-zona'
  return 'form-profil'
}

function periksaProfil(f: ProfilFormState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaProfilMasjid.safeParse(kePayloadProfil(f))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomProfil(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

type PratinjauSiap = {
  snapshot: TvSnapshot
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  ramadan: boolean
}

function siapkanPratinjau(
  snapshot: TvSnapshot | null,
  nowMs: number,
): PratinjauSiap | null {
  if (!snapshot) return null
  const zona = snapshot.masjid.zonaWaktu
  const hariIniTanggal = tanggalDiZona(nowMs, zona)
  const kemarinTanggal = tambahHari(hariIniTanggal, -1)
  const besokTanggal = tambahHari(hariIniTanggal, 1)

  const hariIni = snapshot.jadwal.find((j) => j.tanggal === hariIniTanggal)
  const besok = snapshot.jadwal.find((j) => j.tanggal === besokTanggal)
  const kemarin = snapshot.jadwal.find((j) => j.tanggal === kemarinTanggal)
  if (!hariIni || !besok) return null

  const ramadan =
    snapshot.ramadan !== null &&
    hariIniTanggal >= snapshot.ramadan.mulai &&
    hariIniTanggal <= snapshot.ramadan.selesai

  let keadaan = hitungKeadaan({
    nowMs,
    kemarin,
    hariIni,
    besok,
    zona,
    iqamahMenit: snapshot.pengaturan.iqamahMenit,
    durasiSalatMenit: snapshot.pengaturan.durasiSalatMenit,
    durasiJumatMenit: snapshot.pengaturan.durasiJumatMenit,
    ramadan,
  })

  if (keadaan.jenis !== 'normal' && keadaan.jenis !== 'menjelang') {
    keadaan = hitungKeadaan({
      nowMs,
      kemarin,
      hariIni,
      besok,
      zona,
      iqamahMenit: { subuh: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
      durasiSalatMenit: 0,
      durasiJumatMenit: 0,
      ramadan,
    })
  }

  if (keadaan.jenis !== 'normal' && keadaan.jenis !== 'menjelang') {
    return null
  }

  return { snapshot, hariIni, besok, keadaan, ramadan }
}

function TemaKartuPratinjau({
  tema,
  pratinjau,
  nowMs,
  thumbnailUrl,
  fotoLatarUrl,
}: {
  tema: NamaTema
  pratinjau: PratinjauSiap | null
  nowMs: number
  thumbnailUrl?: string | null
  fotoLatarUrl?: string | null
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [skala, setSkala] = useState<number | null>(null)

  useEffect(() => {
    if (thumbnailUrl || (tema === 'foto' && fotoLatarUrl)) return
    const el = containerRef.current
    if (!el) return
    const perbarui = () => {
      const lebar = el.clientWidth
      if (lebar > 0) setSkala(lebar / 1920)
    }
    perbarui()
    const observer = new ResizeObserver(perbarui)
    observer.observe(el)
    return () => observer.disconnect()
  }, [thumbnailUrl, tema, fotoLatarUrl])

  const t = TEMA[tema]

  if (thumbnailUrl) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none relative aspect-video w-full overflow-hidden rounded border select-none"
        style={{ background: t.bg }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbnailUrl}
          alt={`Pratinjau tema ${LABEL_TEMA[tema]}`}
          className="h-full w-full object-cover"
        />
      </div>
    )
  }

  if (tema === 'foto' && fotoLatarUrl) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none relative aspect-video w-full overflow-hidden rounded border select-none"
        style={{ background: t.bg }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fotoLatarUrl}
          alt="Pratinjau foto latar masjid"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 flex flex-col justify-between bg-black/45 p-2.5">
          <span
            className="w-fit rounded px-2 py-0.5 text-[10px] font-semibold"
            style={{ background: t.panel, color: t.accent }}
          >
            {pratinjau?.snapshot.masjid.nama ?? 'Foto masjid'}
          </span>
          <div
            className="rounded px-2 py-1 text-[10px] font-medium"
            style={{ background: t.panel, color: t.text }}
          >
            Jadwal salat di atas foto masjid
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none relative aspect-video w-full overflow-hidden rounded border select-none bg-tv-bg"
      style={varsTema(t)}
    >
      {pratinjau && skala !== null && (
        <div
          className="absolute top-0 left-0 w-480 h-270 bg-tv-bg text-tv-text font-tv tabular-nums origin-top-left"
          style={{ transform: `scale(${skala})` }}
        >
          <LayarNormal
            snapshot={pratinjau.snapshot}
            hariIni={pratinjau.hariIni}
            besok={pratinjau.besok}
            keadaan={pratinjau.keadaan}
            nowMs={nowMs}
            ramadan={pratinjau.ramadan}
            basi={null}
            t={t}
            sebagaiPratinjau
          />
        </div>
      )}
    </div>
  )
}

export function PengaturanClient({
  awal,
  snapshotPratinjau,
  nowMsAwal,
}: {
  awal: PengaturanAwal
  snapshotPratinjau: TvSnapshot | null
  nowMsAwal: number
}) {
  const router = useRouter()

  const [awalProfil, setAwalProfil] = useState<ProfilFormState>(() =>
    buatProfilForm(awal),
  )
  const [profil, setProfil] = useState<ProfilFormState>(() =>
    buatProfilForm(awal),
  )
  const [galatProfilKolom, setGalatProfilKolom] = useState<
    Record<string, string>
  >({})
  const [ringkasanProfil, setRingkasanProfil] = useState<GalatRingkasan[]>([])
  const [profilFailTick, setProfilFailTick] = useState(0)
  const [menyimpanProfil, setMenyimpanProfil] = useState(false)

  const { provinsiDaftar, provinsiGagal, kabkotaDaftar, kabkotaGagal } =
    useWilayahQuery({
      aktif: true,
      provinsiTerpilih: profil.provinsi,
      ambilProvinsi: ambilDaftarProvinsiAction,
      ambilKabkota: ambilDaftarKabkotaAction,
    })
  const [infoLokasi, setInfoLokasi] = useState<string | null>(null)

  const [awalTema, setAwalTema] = useState<NamaTema>(awal.tema)
  const [tema, setTema] = useState<NamaTema>(awal.tema)
  const [fotoLatarUrl, setFotoLatarUrl] = useState<string | null>(
    awal.fotoLatarUrl,
  )
  const [temaThumbnails, setTemaThumbnails] = useState<
    Partial<Record<string, string>>
  >(awal.temaThumbnails)
  const [targetThumbnailTema, setTargetThumbnailTema] = useState<NamaTema>(
    awal.tema,
  )
  const [mengunggahFotoLatar, setMengunggahFotoLatar] = useState(false)
  const [mengunggahThumbnail, setMengunggahThumbnail] = useState(false)
  const [galatFotoLatar, setGalatFotoLatar] = useState<string | null>(null)
  const [galatThumbnail, setGalatThumbnail] = useState<string | null>(null)
  const [galatTema, setGalatTema] = useState<string | null>(null)
  const [temaFailTick, setTemaFailTick] = useState(0)
  const [menyimpanTema, setMenyimpanTema] = useState(false)

  const [awalKecepatanTicker, setAwalKecepatanTicker] =
    useState<KecepatanTicker>(awal.kecepatanTicker ?? 'sedang')
  const [kecepatanTicker, setKecepatanTicker] = useState<KecepatanTicker>(
    awal.kecepatanTicker ?? 'sedang',
  )
  const [galatTicker, setGalatTicker] = useState<string | null>(null)
  const [menyimpanTicker, setMenyimpanTicker] = useState(false)

  const [awalBunyiPengingat, setAwalBunyiPengingat] = useState<BunyiPengingat>(
    awal.bunyiPengingat ?? 'mati',
  )
  const [bunyiPengingat, setBunyiPengingat] = useState<BunyiPengingat>(
    awal.bunyiPengingat ?? 'mati',
  )
  const [awalSuaraPengumuman, setAwalSuaraPengumuman] = useState<boolean>(
    Boolean(awal.suaraPengumuman),
  )
  const [suaraPengumuman, setSuaraPengumuman] = useState<boolean>(
    Boolean(awal.suaraPengumuman),
  )
  const [awalTerjemahanMurottal, setAwalTerjemahanMurottal] = useState<boolean>(
    Boolean(awal.tampilkanTerjemahanMurottal),
  )
  const [tampilkanTerjemahanMurottal, setTampilkanTerjemahanMurottal] =
    useState<boolean>(Boolean(awal.tampilkanTerjemahanMurottal))
  const [awalMurottalKarousel, setAwalMurottalKarousel] = useState<boolean>(
    awal.murottalPutarKarousel ?? true,
  )
  const [murottalPutarKarousel, setMurottalPutarKarousel] = useState<boolean>(
    awal.murottalPutarKarousel ?? true,
  )
  const [awalAudioTarhimUrl, setAwalAudioTarhimUrl] = useState<string>(
    awal.audioTarhimUrl ?? '',
  )
  const [audioTarhimUrl, setAudioTarhimUrl] = useState<string>(
    awal.audioTarhimUrl ?? '',
  )
  const [awalTarhimMenit, setAwalTarhimMenit] = useState<number>(
    awal.audioTarhimMenitSebelum ?? 10,
  )
  const [tarhimMenit, setTarhimMenit] = useState<number>(
    awal.audioTarhimMenitSebelum ?? 10,
  )
  const [awalTarhimWaktu, setAwalTarhimWaktu] = useState<string[]>(
    awal.audioTarhimWaktu ?? ['subuh', 'maghrib'],
  )
  const [tarhimWaktu, setTarhimWaktu] = useState<string[]>(
    awal.audioTarhimWaktu ?? ['subuh', 'maghrib'],
  )
  const [mengunggahTarhim, setMengunggahTarhim] = useState(false)
  const [galatSuara, setGalatSuara] = useState<string | null>(null)
  const [infoPratinjauSuara, setInfoPratinjauSuara] = useState<string | null>(
    null,
  )
  const [menyimpanSuara, setMenyimpanSuara] = useState(false)

  const [awalTampilkanKas, setAwalTampilkanKas] = useState<boolean>(
    awal.tampilkanKasPublik ?? true,
  )
  const [tampilkanKasPublik, setTampilkanKasPublik] = useState<boolean>(
    awal.tampilkanKasPublik ?? true,
  )
  const [awalKasSorotan, setAwalKasSorotan] = useState<boolean>(
    Boolean(awal.tampilkanKasSorotan),
  )
  const [tampilkanKasSorotan, setTampilkanKasSorotan] = useState<boolean>(
    Boolean(awal.tampilkanKasSorotan),
  )
  const [galatKasPublik, setGalatKasPublik] = useState<string | null>(null)
  const [menyimpanKasPublik, setMenyimpanKasPublik] = useState(false)

  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanProfilRef = useRef<HTMLDivElement>(null)
  const ringkasanTemaRef = useRef<HTMLDivElement>(null)
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const pratinjau = useMemo(
    () => siapkanPratinjau(snapshotPratinjau, nowMsAwal),
    [snapshotPratinjau, nowMsAwal],
  )

  const isDirtyProfil = useMemo(
    () => JSON.stringify(profil) !== JSON.stringify(awalProfil),
    [profil, awalProfil],
  )
  const isDirtyTema = tema !== awalTema
  const isDirtyTicker = kecepatanTicker !== awalKecepatanTicker
  const isDirtySuara =
    bunyiPengingat !== awalBunyiPengingat ||
    suaraPengumuman !== awalSuaraPengumuman ||
    tampilkanTerjemahanMurottal !== awalTerjemahanMurottal ||
    murottalPutarKarousel !== awalMurottalKarousel ||
    audioTarhimUrl !== awalAudioTarhimUrl ||
    tarhimMenit !== awalTarhimMenit ||
    JSON.stringify([...tarhimWaktu].sort()) !==
      JSON.stringify([...awalTarhimWaktu].sort())
  const isDirtyKasPublik =
    tampilkanKasPublik !== awalTampilkanKas ||
    tampilkanKasSorotan !== awalKasSorotan
  const isDirty =
    isDirtyProfil ||
    isDirtyTema ||
    isDirtyTicker ||
    isDirtySuara ||
    isDirtyKasPublik

  useDirtyGuard(
    isDirty,
    'Perubahan pengaturan belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (profilFailTick > 0) ringkasanProfilRef.current?.focus()
  }, [profilFailTick])

  useEffect(() => {
    if (temaFailTick > 0) ringkasanTemaRef.current?.focus()
  }, [temaFailTick])

  function hentikanPratinjauSuara() {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause()
      audioPreviewRef.current.currentTime = 0
      audioPreviewRef.current = null
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined)
      audioCtxRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      hentikanPratinjauSuara()
    }
  }, [])

  async function putarAudioContoh(src: string) {
    hentikanPratinjauSuara()
    setInfoPratinjauSuara(null)
    try {
      const audio = new Audio(src)
      audioPreviewRef.current = audio
      await audio.play()
    } catch {
      setInfoPratinjauSuara(
        'Audio pratinjau tidak dapat diputar di peramban ini',
      )
    }
  }

  function putarBipLembut() {
    hentikanPratinjauSuara()
    setInfoPratinjauSuara(null)
    const AudioCtx =
      window.AudioContext ||
      (
        window as unknown as {
          webkitAudioContext?: typeof AudioContext
        }
      ).webkitAudioContext
    if (!AudioCtx) {
      setInfoPratinjauSuara('Peramban tidak mendukung sintesis Web Audio')
      return
    }
    try {
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const now = ctx.currentTime
      const nada = [
        { freq: 523.25, start: 0, dur: 0.16 },
        { freq: 659.25, start: 0.18, dur: 0.24 },
      ]
      for (const n of nada) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(n.freq, now + n.start)
        gain.gain.setValueAtTime(0.001, now + n.start)
        gain.gain.exponentialRampToValueAtTime(0.14, now + n.start + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + n.start)
        osc.stop(now + n.start + n.dur + 0.02)
      }
    } catch {
      setInfoPratinjauSuara('Gagal memutar bunyi bip lembut')
    }
  }

  function dengarkanBunyiPengingat() {
    if (bunyiPengingat === 'mati') {
      setInfoPratinjauSuara(
        'Pilih "Bip lembut" atau "Nada pengingat" untuk mendengarkan bunyi.',
      )
      return
    }
    if (bunyiPengingat === 'bip') {
      putarBipLembut()
      return
    }
    void putarAudioContoh('/suara/nada-pengingat.mp3')
  }

  async function kirimKecepatanTicker(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanTicker) return
    const valid = SkemaKecepatanTicker.safeParse({ kecepatanTicker })
    if (!valid.success) {
      setGalatTicker(
        valid.error.issues[0]?.message ?? 'Kecepatan teks berjalan tidak valid',
      )
      setStatusUmum('')
      return
    }

    setMenyimpanTicker(true)
    setGalatTicker(null)
    setStatusUmum('')
    try {
      const res = await simpanKecepatanTickerAction({ kecepatanTicker })
      if (!res.ok) {
        setGalatTicker(res.error)
        return
      }
      setAwalKecepatanTicker(kecepatanTicker)
      setStatusUmum('Kecepatan teks berjalan tersimpan')
      router.refresh()
    } catch (err) {
      setGalatTicker(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan kecepatan teks berjalan',
      )
    } finally {
      setMenyimpanTicker(false)
    }
  }

  async function unggahAudioTarhim(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setMengunggahTarhim(true)
    setGalatSuara(null)
    try {
      const fd = new FormData()
      fd.set('kategori', 'audio-tarhim')
      fd.set('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = (await res.json().catch(() => ({}))) as {
        url?: string
        error?: string
      }
      if (!res.ok || !data.url) {
        setGalatSuara(data.error ?? 'Gagal mengunggah audio tarhim')
        return
      }
      setAudioTarhimUrl(data.url)
    } catch {
      setGalatSuara('Gagal mengunggah audio tarhim')
    } finally {
      setMengunggahTarhim(false)
    }
  }

  function toggleWaktuTarhim(w: string) {
    setTarhimWaktu((prev) =>
      prev.includes(w) ? prev.filter((item) => item !== w) : [...prev, w],
    )
  }

  async function kirimPengaturanSuara(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanSuara) return
    const valid = SkemaPengaturanSuara.safeParse({
      bunyiPengingat,
      suaraPengumuman,
      tampilkanTerjemahanMurottal,
      murottalPutarKarousel,
      audioTarhimUrl: audioTarhimUrl.trim() || null,
      audioTarhimMenitSebelum: tarhimMenit,
      audioTarhimWaktu: tarhimWaktu,
    })
    if (!valid.success) {
      setGalatSuara(
        valid.error.issues[0]?.message ?? 'Pengaturan suara tidak valid',
      )
      setStatusUmum('')
      return
    }

    setMenyimpanSuara(true)
    setGalatSuara(null)
    setStatusUmum('')
    try {
      const res = await simpanPengaturanSuaraAction({
        bunyiPengingat,
        suaraPengumuman,
        tampilkanTerjemahanMurottal,
        murottalPutarKarousel,
        audioTarhimUrl: audioTarhimUrl.trim() || null,
        audioTarhimMenitSebelum: tarhimMenit,
        audioTarhimWaktu: valid.data.audioTarhimWaktu,
      })
      if (!res.ok) {
        setGalatSuara(res.error)
        return
      }
      setAwalBunyiPengingat(bunyiPengingat)
      setAwalSuaraPengumuman(suaraPengumuman)
      setAwalTerjemahanMurottal(tampilkanTerjemahanMurottal)
      setAwalMurottalKarousel(murottalPutarKarousel)
      setAwalAudioTarhimUrl(audioTarhimUrl)
      setAwalTarhimMenit(tarhimMenit)
      setAwalTarhimWaktu(tarhimWaktu)
      setStatusUmum('Pengaturan suara TV tersimpan')
      router.refresh()
    } catch (err) {
      setGalatSuara(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pengaturan suara TV',
      )
    } finally {
      setMenyimpanSuara(false)
    }
  }

  async function kirimTampilkanKas(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanKasPublik) return
    const sorotEfektif = tampilkanKasPublik ? tampilkanKasSorotan : false
    const valid = SkemaTampilkanKas.safeParse({
      tampilkan: tampilkanKasPublik,
      sorotTv: sorotEfektif,
    })
    if (!valid.success) {
      setGalatKasPublik(
        valid.error.issues[0]?.message ?? 'Pengaturan kas publik tidak valid',
      )
      return
    }

    setMenyimpanKasPublik(true)
    setGalatKasPublik(null)
    setStatusUmum('')
    try {
      const res = await simpanTampilkanKasAction({
        tampilkan: tampilkanKasPublik,
        sorotTv: sorotEfektif,
      })
      if (!res.ok) {
        setGalatKasPublik(res.error)
        return
      }
      setAwalTampilkanKas(tampilkanKasPublik)
      setAwalKasSorotan(sorotEfektif)
      setTampilkanKasSorotan(sorotEfektif)
      setStatusUmum(
        tampilkanKasPublik
          ? sorotEfektif
            ? 'Kas masjid tampil di portal publik dan layar penuh TV'
            : 'Kas masjid ditampilkan di portal publik dan TV'
          : 'Kas masjid disembunyikan dari portal publik dan TV',
      )
      router.refresh()
    } catch (err) {
      setGalatKasPublik(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pengaturan kas publik',
      )
    } finally {
      setMenyimpanKasPublik(false)
    }
  }

  function pilihProvinsi(nilai: string) {
    setProfil((s) => ({
      ...s,
      provinsi: nilai,
      kabkota: '',
      zonaWaktu: nilai ? zonaDariProvinsi(nilai) : s.zonaWaktu,
    }))
  }

  function pakaiLokasi() {
    setInfoLokasi(null)
    if (!('geolocation' in navigator)) {
      setInfoLokasi('Peramban ini tidak mendukung lokasi. Isi koordinat manual')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setProfil((s) => ({
          ...s,
          lat: p.coords.latitude.toFixed(5),
          lng: p.coords.longitude.toFixed(5),
        }))
        setInfoLokasi('Koordinat terisi dari lokasi Anda')
      },
      () => setInfoLokasi('Lokasi tidak bisa dibaca. Isi koordinat manual'),
    )
  }

  function validasiKolomProfil(id: string, nilai: ProfilFormState) {
    const { kolom } = periksaProfil(nilai)
    setGalatProfilKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[id]) {
        salinan[id] = kolom[id]
      } else {
        delete salinan[id]
      }
      return salinan
    })
  }

  async function kirimProfil(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanProfil) return
    const { kolom, ringkasan } = periksaProfil(profil)
    if (ringkasan.length > 0) {
      setGalatProfilKolom(kolom)
      setRingkasanProfil(ringkasan)
      setStatusUmum('')
      setProfilFailTick((n) => n + 1)
      return
    }

    setMenyimpanProfil(true)
    setGalatProfilKolom({})
    setRingkasanProfil([])
    setStatusUmum('')
    try {
      const res = await simpanProfilMasjidAction(kePayloadProfil(profil))
      if (!res.ok) {
        setRingkasanProfil([{ id: 'form-profil', pesan: res.error }])
        setProfilFailTick((n) => n + 1)
        return
      }
      setAwalProfil(profil)
      setStatusUmum(
        res.lokasiBerubah
          ? 'Profil masjid dan jadwal lokasi tersimpan'
          : 'Profil masjid tersimpan',
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan profil masjid'
      setRingkasanProfil([{ id: 'form-profil', pesan }])
      setProfilFailTick((n) => n + 1)
    } finally {
      setMenyimpanProfil(false)
    }
  }

  async function kirimTema(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpanTema) return
    const valid = SkemaTema.safeParse({ tema })
    if (!valid.success) {
      setGalatTema(valid.error.issues[0]?.message ?? 'Tema tidak valid')
      setStatusUmum('')
      setTemaFailTick((n) => n + 1)
      return
    }
    if (tema === 'foto' && !fotoLatarUrl?.trim()) {
      setGalatTema(
        'Unggah foto latar masjid terlebih dahulu sebelum memilih tema Foto masjid sendiri',
      )
      setStatusUmum('')
      setTemaFailTick((n) => n + 1)
      return
    }

    setMenyimpanTema(true)
    setGalatTema(null)
    setStatusUmum('')
    try {
      const res = await simpanTemaAction({ tema })
      if (!res.ok) {
        setGalatTema(res.error)
        setTemaFailTick((n) => n + 1)
        return
      }
      setAwalTema(tema)
      setStatusUmum('Tema tersimpan')
      router.refresh()
    } catch (err) {
      setGalatTema(err instanceof Error ? err.message : 'Gagal menyimpan tema')
      setTemaFailTick((n) => n + 1)
    } finally {
      setMenyimpanTema(false)
    }
  }

  async function unggahFotoMasjid(file: File) {
    if (mengunggahFotoLatar) return
    setMengunggahFotoLatar(true)
    setGalatFotoLatar(null)
    setStatusUmum('')
    try {
      const { blob } = await kompresGambarKeWebp(file)
      const url = await unggahGambar(blob, 'foto-tema')
      const res = await simpanFotoLatarAction({ fotoLatarUrl: url })
      if (!res.ok) {
        setGalatFotoLatar(res.error)
        return
      }
      setFotoLatarUrl(url)
      setGalatTema(null)
      setStatusUmum('Foto latar masjid tersimpan')
      router.refresh()
    } catch (err) {
      setGalatFotoLatar(
        err instanceof Error ? err.message : 'Gagal mengunggah foto latar',
      )
    } finally {
      setMengunggahFotoLatar(false)
    }
  }

  async function hapusFotoMasjid() {
    if (mengunggahFotoLatar) return
    setMengunggahFotoLatar(true)
    setGalatFotoLatar(null)
    setStatusUmum('')
    try {
      const res = await simpanFotoLatarAction({ fotoLatarUrl: null })
      if (!res.ok) {
        setGalatFotoLatar(res.error)
        return
      }
      setFotoLatarUrl(null)
      setStatusUmum('Foto latar masjid dihapus')
      router.refresh()
    } catch (err) {
      setGalatFotoLatar(
        err instanceof Error ? err.message : 'Gagal menghapus foto latar',
      )
    } finally {
      setMengunggahFotoLatar(false)
    }
  }

  async function unggahThumbnailTema(file: File) {
    if (mengunggahThumbnail) return
    setMengunggahThumbnail(true)
    setGalatThumbnail(null)
    setStatusUmum('')
    try {
      const { blob } = await kompresGambarKeWebp(file, 960)
      const url = await unggahGambar(blob, 'thumbnail-tema')
      const res = await simpanTemaThumbnailAction({
        tema: targetThumbnailTema,
        url,
      })
      if (!res.ok) {
        setGalatThumbnail(res.error)
        return
      }
      setTemaThumbnails((prev) => ({ ...prev, [targetThumbnailTema]: url }))
      setStatusUmum(
        `Thumbnail pratinjau tema ${LABEL_TEMA[targetThumbnailTema]} tersimpan`,
      )
      router.refresh()
    } catch (err) {
      setGalatThumbnail(
        err instanceof Error ? err.message : 'Gagal mengunggah thumbnail tema',
      )
    } finally {
      setMengunggahThumbnail(false)
    }
  }

  async function hapusThumbnailTema() {
    if (mengunggahThumbnail) return
    setMengunggahThumbnail(true)
    setGalatThumbnail(null)
    setStatusUmum('')
    try {
      const res = await simpanTemaThumbnailAction({
        tema: targetThumbnailTema,
        url: null,
      })
      if (!res.ok) {
        setGalatThumbnail(res.error)
        return
      }
      setTemaThumbnails((prev) => {
        const salinan = { ...prev }
        delete salinan[targetThumbnailTema]
        return salinan
      })
      setStatusUmum(
        `Thumbnail kustom tema ${LABEL_TEMA[targetThumbnailTema]} dihapus`,
      )
      router.refresh()
    } catch (err) {
      setGalatThumbnail(
        err instanceof Error ? err.message : 'Gagal menghapus thumbnail tema',
      )
    } finally {
      setMengunggahThumbnail(false)
    }
  }

  const sebagaiInput = provinsiGagal || kabkotaGagal

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan masjid</h1>
        <p className="text-sm text-muted-foreground">
          Identitas masjid, lokasi penentu jadwal, dan tema tampilan layar TV.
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
            <h2 className="text-base font-semibold">Profil dan lokasi</h2>
          </CardTitle>
          <CardDescription>
            Mengubah lokasi atau zona waktu akan mengambil ulang jadwal Kemenag.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-profil"
            onSubmit={kirimProfil}
            noValidate
            className="grid gap-4"
          >
            {ringkasanProfil.length > 0 && (
              <Alert
                variant="destructive"
                ref={ringkasanProfilRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertTitle>Periksa isian berikut</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {ringkasanProfil.map((g) => (
                      <li key={g.id}>
                        {g.id === 'form-profil' ? (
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
              <Label htmlFor="profil-nama">Nama masjid</Label>
              <Input
                id="profil-nama"
                value={profil.nama}
                aria-invalid={Boolean(galatProfilKolom['profil-nama'])}
                aria-describedby={
                  galatProfilKolom['profil-nama']
                    ? 'profil-nama-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setProfil((s) => ({ ...s, nama: val }))
                }}
                onBlur={() => validasiKolomProfil('profil-nama', profil)}
              />
              {galatProfilKolom['profil-nama'] && (
                <p id="profil-nama-galat" className="text-xs text-destructive">
                  {galatProfilKolom['profil-nama']}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="profil-alamat">Alamat</Label>
              <Input
                id="profil-alamat"
                value={profil.alamat}
                aria-invalid={Boolean(galatProfilKolom['profil-alamat'])}
                aria-describedby={
                  galatProfilKolom['profil-alamat']
                    ? 'profil-alamat-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setProfil((s) => ({ ...s, alamat: val }))
                }}
                onBlur={() => validasiKolomProfil('profil-alamat', profil)}
              />
              {galatProfilKolom['profil-alamat'] && (
                <p
                  id="profil-alamat-galat"
                  className="text-xs text-destructive"
                >
                  {galatProfilKolom['profil-alamat']}
                </p>
              )}
            </div>

            {sebagaiInput && (
              <Alert>
                <AlertDescription>
                  Daftar wilayah tidak bisa dimuat. Ketik nama provinsi dan
                  kabupaten/kota sesuai jadwal Kemenag.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="profil-provinsi">Provinsi</Label>
                {provinsiGagal ? (
                  <Input
                    id="profil-provinsi"
                    value={profil.provinsi}
                    onChange={(e) => pilihProvinsi(e.target.value)}
                  />
                ) : (
                  <select
                    id="profil-provinsi"
                    className={kelasSelect}
                    disabled={provinsiDaftar === null}
                    value={profil.provinsi}
                    onChange={(e) => pilihProvinsi(e.target.value)}
                  >
                    <option value="">
                      {provinsiDaftar === null
                        ? 'Memuat daftar…'
                        : 'Pilih provinsi'}
                    </option>
                    {profil.provinsi &&
                      provinsiDaftar &&
                      !provinsiDaftar.includes(profil.provinsi) && (
                        <option value={profil.provinsi}>
                          {profil.provinsi}
                        </option>
                      )}
                    {(provinsiDaftar ?? []).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="profil-kabkota">Kabupaten atau kota</Label>
                {sebagaiInput ? (
                  <Input
                    id="profil-kabkota"
                    value={profil.kabkota}
                    onChange={(e) => {
                      const val = e.target.value
                      setProfil((s) => ({ ...s, kabkota: val }))
                    }}
                  />
                ) : (
                  <select
                    id="profil-kabkota"
                    className={kelasSelect}
                    disabled={kabkotaDaftar.length === 0 && !profil.kabkota}
                    value={profil.kabkota}
                    onChange={(e) => {
                      const val = e.target.value
                      setProfil((s) => ({ ...s, kabkota: val }))
                    }}
                  >
                    <option value="">Pilih kabupaten atau kota</option>
                    {profil.kabkota &&
                      !kabkotaDaftar.includes(profil.kabkota) && (
                        <option value={profil.kabkota}>{profil.kabkota}</option>
                      )}
                    {kabkotaDaftar.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="profil-lat">Lintang</Label>
                <Input
                  id="profil-lat"
                  inputMode="decimal"
                  value={profil.lat}
                  aria-invalid={Boolean(galatProfilKolom['profil-lat'])}
                  aria-describedby={
                    galatProfilKolom['profil-lat']
                      ? 'profil-lat-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setProfil((s) => ({ ...s, lat: val }))
                  }}
                  onBlur={() => validasiKolomProfil('profil-lat', profil)}
                />
                {galatProfilKolom['profil-lat'] && (
                  <p id="profil-lat-galat" className="text-xs text-destructive">
                    {galatProfilKolom['profil-lat']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="profil-lng">Bujur</Label>
                <Input
                  id="profil-lng"
                  inputMode="decimal"
                  value={profil.lng}
                  aria-invalid={Boolean(galatProfilKolom['profil-lng'])}
                  aria-describedby={
                    galatProfilKolom['profil-lng']
                      ? 'profil-lng-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setProfil((s) => ({ ...s, lng: val }))
                  }}
                  onBlur={() => validasiKolomProfil('profil-lng', profil)}
                />
                {galatProfilKolom['profil-lng'] && (
                  <p id="profil-lng-galat" className="text-xs text-destructive">
                    {galatProfilKolom['profil-lng']}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-1">
              <div>
                <Button type="button" variant="outline" onClick={pakaiLokasi}>
                  Pakai lokasi saya
                </Button>
              </div>
              {infoLokasi && (
                <p role="status" className="text-sm text-muted-foreground">
                  {infoLokasi}
                </p>
              )}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="profil-zona">Zona waktu</Label>
              <select
                id="profil-zona"
                className={kelasSelect}
                value={profil.zonaWaktu}
                onChange={(e) => {
                  const val = e.target.value as ZonaWaktu
                  setProfil((s) => ({ ...s, zonaWaktu: val }))
                }}
                onBlur={() => validasiKolomProfil('profil-zona', profil)}
              >
                {ZONA_WAKTU.map((z) => (
                  <option key={z} value={z}>
                    {LABEL_ZONA[z]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Button type="submit" aria-busy={menyimpanProfil}>
                {menyimpanProfil ? 'Menyimpan…' : 'Simpan profil'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Tema layar TV</h2>
          </CardTitle>
          <CardDescription>
            Pilih tampilan warna untuk layar TV masjid.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <form onSubmit={kirimTema} noValidate className="grid gap-4">
            {galatTema && (
              <Alert
                variant="destructive"
                ref={ringkasanTemaRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertDescription>{galatTema}</AlertDescription>
              </Alert>
            )}

            <fieldset className="grid gap-3">
              <legend className="text-sm font-medium">Pilih tema</legend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {DAFTAR_TEMA.map((t) => {
                  const terpilih = tema === t
                  return (
                    <div
                      key={t}
                      className={
                        terpilih
                          ? 'grid gap-2 rounded-lg border-2 border-primary p-3'
                          : 'grid gap-2 rounded-lg border p-3'
                      }
                    >
                      <TemaKartuPratinjau
                        tema={t}
                        pratinjau={pratinjau}
                        nowMs={nowMsAwal}
                        thumbnailUrl={temaThumbnails[t] ?? null}
                        fotoLatarUrl={fotoLatarUrl}
                      />
                      <label
                        htmlFor={`tema-${t}`}
                        className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium"
                      >
                        <input
                          id={`tema-${t}`}
                          type="radio"
                          name="tema"
                          value={t}
                          checked={terpilih}
                          onChange={() => {
                            setTema(t)
                            setTargetThumbnailTema(t)
                            setGalatTema(null)
                          }}
                          className="size-4 accent-primary"
                        />
                        <span>{LABEL_TEMA[t]}</span>
                      </label>
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanTema}
              >
                {menyimpanTema ? 'Menyimpan…' : 'Simpan tema'}
              </Button>
            </div>
          </form>

          <Separator />

          <div
            className={
              tema === 'foto'
                ? 'grid gap-3 rounded-lg border-2 border-primary/50 p-4'
                : 'grid gap-3 rounded-lg border p-4'
            }
          >
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold">Foto masjid sendiri</h3>
              <p className="text-xs text-muted-foreground">
                Digunakan sebagai latar belakang saat memilih tema Foto masjid
                sendiri.
              </p>
            </div>

            <Alert>
              <AlertDescription>
                Pastikan foto cukup gelap atau memiliki ruang kosong agar teks
                tetap terbaca
              </AlertDescription>
            </Alert>

            <div className="grid gap-1.5">
              <Label htmlFor="foto-latar-file">Unggah foto masjid</Label>
              <Input
                id="foto-latar-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="min-h-11 py-2"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void unggahFotoMasjid(file)
                }}
              />
              {mengunggahFotoLatar && (
                <p role="status" className="text-xs font-medium">
                  Memproses foto latar…
                </p>
              )}
              {galatFotoLatar && (
                <p role="alert" className="text-xs text-destructive">
                  {galatFotoLatar}
                </p>
              )}
            </div>

            {fotoLatarUrl && (
              <div className="grid gap-3 sm:max-w-sm">
                <div className="overflow-hidden rounded-md border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fotoLatarUrl}
                    alt="Foto latar masjid saat ini"
                    className="aspect-video w-full object-cover"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  aria-busy={mengunggahFotoLatar}
                  onClick={() => void hapusFotoMasjid()}
                >
                  Hapus foto latar
                </Button>
              </div>
            )}
          </div>

          <div className="grid gap-3 rounded-lg border p-4">
            <div className="grid gap-1">
              <h3 className="text-sm font-semibold">
                Thumbnail pratinjau tema
              </h3>
              <p className="text-xs text-muted-foreground">
                Unggah gambar thumbnail khusus untuk kartu pratinjau tema di
                halaman pengaturan ini.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="thumbnail-tema-pilih">Pilih tema target</Label>
                <Select
                  value={targetThumbnailTema}
                  onValueChange={(val) =>
                    setTargetThumbnailTema(val as NamaTema)
                  }
                >
                  <SelectTrigger
                    id="thumbnail-tema-pilih"
                    className="min-h-11 w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DAFTAR_TEMA.map((t) => (
                      <SelectItem key={t} value={t}>
                        {LABEL_TEMA[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="thumbnail-tema-file">
                  Unggah gambar thumbnail
                </Label>
                <Input
                  id="thumbnail-tema-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="min-h-11 py-2"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void unggahThumbnailTema(file)
                  }}
                />
              </div>
            </div>

            {mengunggahThumbnail && (
              <p role="status" className="text-xs font-medium">
                Memproses thumbnail tema…
              </p>
            )}
            {galatThumbnail && (
              <p role="alert" className="text-xs text-destructive">
                {galatThumbnail}
              </p>
            )}

            {temaThumbnails[targetThumbnailTema] && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/30 p-3">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={temaThumbnails[targetThumbnailTema]}
                    alt={`Thumbnail ${LABEL_TEMA[targetThumbnailTema]}`}
                    className="h-12 w-20 rounded border object-cover"
                  />
                  <span className="text-xs font-medium text-foreground">
                    Thumbnail kustom aktif untuk{' '}
                    {LABEL_TEMA[targetThumbnailTema]}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  aria-busy={mengunggahThumbnail}
                  onClick={() => void hapusThumbnailTema()}
                >
                  Hapus thumbnail
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Teks berjalan TV</h2>
          </CardTitle>
          <CardDescription>
            Atur kecepatan gulir teks berjalan di bagian bawah layar TV.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={kirimKecepatanTicker}
            noValidate
            className="grid gap-4"
          >
            {galatTicker && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatTicker}</AlertDescription>
              </Alert>
            )}

            <fieldset className="grid gap-3">
              <legend className="text-sm font-medium">
                Kecepatan teks berjalan
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {KECEPATAN_TICKER.map((opsi) => {
                  const terpilih = kecepatanTicker === opsi
                  const detail = OPSIONAL_KECEPATAN_TICKER[opsi]
                  return (
                    <label
                      key={opsi}
                      htmlFor={`ticker-${opsi}`}
                      className={
                        terpilih
                          ? 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 border-primary p-3'
                          : 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3'
                      }
                    >
                      <input
                        id={`ticker-${opsi}`}
                        type="radio"
                        name="kecepatanTicker"
                        value={opsi}
                        checked={terpilih}
                        onChange={() => {
                          setKecepatanTicker(opsi)
                          setGalatTicker(null)
                        }}
                        className="mt-1 size-4 shrink-0 accent-primary"
                      />
                      <span className="grid gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          {detail.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {detail.keterangan}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div>
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanTicker}
              >
                {menyimpanTicker ? 'Menyimpan…' : 'Simpan kecepatan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Pengingat & suara TV</h2>
          </CardTitle>
          <CardDescription>
            Atur bunyi penanda masuk waktu salat dan suara pengumuman di TV.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={kirimPengaturanSuara}
            noValidate
            className="grid gap-5"
          >
            {galatSuara && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatSuara}</AlertDescription>
              </Alert>
            )}

            <fieldset className="grid gap-3">
              <legend className="text-sm font-medium">
                Bunyi pengingat adzan
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {BUNYI_PENGINGAT.map((opsi) => {
                  const terpilih = bunyiPengingat === opsi
                  const detail = OPSIONAL_BUNYI_PENGINGAT[opsi]
                  return (
                    <label
                      key={opsi}
                      htmlFor={`bunyi-${opsi}`}
                      className={
                        terpilih
                          ? 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 border-primary p-3'
                          : 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3'
                      }
                    >
                      <input
                        id={`bunyi-${opsi}`}
                        type="radio"
                        name="bunyiPengingat"
                        value={opsi}
                        checked={terpilih}
                        onChange={() => {
                          setBunyiPengingat(opsi)
                          setGalatSuara(null)
                          setInfoPratinjauSuara(null)
                        }}
                        className="mt-1 size-4 shrink-0 accent-primary"
                      />
                      <span className="grid gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          {detail.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {detail.keterangan}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                disabled={bunyiPengingat === 'mati'}
                onClick={dengarkanBunyiPengingat}
              >
                <Volume2 aria-hidden="true" className="size-4" />
                <span>Dengarkan bunyi</span>
              </Button>
              {bunyiPengingat === 'mati' && (
                <span className="text-xs text-muted-foreground">
                  Pilih Bip lembut atau Nada pengingat untuk mendengarkan contoh
                  bunyi.
                </span>
              )}
            </div>

            <Separator />

            <div className="grid gap-3 rounded-lg border p-4">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <div className="grid gap-0.5">
                  <Label htmlFor="suara-pengumuman">
                    Putar suara pengumuman sebelum salat dan iqamah
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    Memutar rekaman pengingat saat menjelang adzan dan 1 menit
                    menjelang iqamah.
                  </span>
                </div>
                <Switch
                  id="suara-pengumuman"
                  checked={suaraPengumuman}
                  onCheckedChange={(checked) => setSuaraPengumuman(checked)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => void putarAudioContoh('/suara/menjelang.mp3')}
                >
                  <Volume2 aria-hidden="true" className="size-4" />
                  <span>Contoh menjelang</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() =>
                    void putarAudioContoh('/suara/iqamah-1-menit.mp3')
                  }
                >
                  <Volume2 aria-hidden="true" className="size-4" />
                  <span>Contoh iqamah</span>
                </Button>
              </div>
            </div>

            <div className="grid gap-3 rounded-lg border p-4">
              <div className="grid gap-0.5">
                <Label htmlFor="unggah-audio-tarhim">
                  Audio Tarhim / Pengingat MP3 Kustom (Opsional)
                </Label>
                <span className="text-xs text-muted-foreground">
                  Unggah rekaman tarhim/shalawat (MP3/M4A/OGG/WAV ≤ 5 MB) yang
                  diputar otomatis di TV sebelum waktu salat pilihan dan
                  berhenti tepat menjelang adzan.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Input
                  id="unggah-audio-tarhim"
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/mp4,audio/ogg,audio/wav,.mp3,.m4a,.ogg,.wav"
                  disabled={mengunggahTarhim}
                  onChange={(e) => void unggahAudioTarhim(e)}
                  className="max-w-xs"
                />
                {audioTarhimUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-10"
                    onClick={() => setAudioTarhimUrl('')}
                  >
                    Hapus audio tarhim
                  </Button>
                )}
              </div>

              {mengunggahTarhim && (
                <p className="text-xs text-muted-foreground">
                  Mengunggah berkas audio tarhim…
                </p>
              )}

              {audioTarhimUrl && (
                <div className="grid gap-3 rounded-md bg-muted/40 p-3">
                  <audio controls src={audioTarhimUrl} className="w-full" />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1">
                      <Label htmlFor="tarhim-menit">
                        Mulai putar (menit sebelum adzan)
                      </Label>
                      <Input
                        id="tarhim-menit"
                        type="number"
                        min={1}
                        max={30}
                        value={tarhimMenit}
                        onChange={(e) =>
                          setTarhimMenit(
                            Math.min(
                              30,
                              Math.max(1, Number(e.target.value) || 10),
                            ),
                          )
                        }
                      />
                    </div>
                    <div className="grid gap-1">
                      <span className="text-sm font-medium">
                        Waktu salat aktif
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['subuh', 'Subuh'],
                            ['dzuhur', 'Dzuhur'],
                            ['ashar', 'Ashar'],
                            ['maghrib', 'Maghrib'],
                            ['isya', 'Isya'],
                          ] as const
                        ).map(([kode, label]) => {
                          const aktif = tarhimWaktu.includes(kode)
                          return (
                            <Button
                              key={kode}
                              type="button"
                              size="sm"
                              variant={aktif ? 'default' : 'outline'}
                              onClick={() => toggleWaktuTarhim(kode)}
                              aria-pressed={aktif}
                            >
                              {label}
                            </Button>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <fieldset className="grid gap-3 border-0 p-0">
              <legend className="mb-1 text-sm font-semibold text-foreground">
                Mode tampilan panel kanan saat murottal
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    {
                      nilai: true,
                      id: 'murottal-karousel',
                      label: 'Tampilkan karousel',
                      keterangan:
                        'Bergantian antara ayat murottal dan info masjid (agenda, kas, QRIS) dengan strip sedang diputar.',
                    },
                    {
                      nilai: false,
                      id: 'murottal-fokus',
                      label: 'Hanya murottal',
                      keterangan:
                        'Tetap menampilkan surat dan ayat murottal tanpa berpindah ke slide info lain.',
                    },
                  ] as const
                ).map((opsi) => {
                  const terpilih = murottalPutarKarousel === opsi.nilai
                  return (
                    <label
                      key={opsi.id}
                      htmlFor={opsi.id}
                      className={
                        terpilih
                          ? 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 border-primary p-3'
                          : 'flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3'
                      }
                    >
                      <input
                        id={opsi.id}
                        type="radio"
                        name="murottalPutarKarousel"
                        checked={terpilih}
                        onChange={() => {
                          setMurottalPutarKarousel(opsi.nilai)
                          setGalatSuara(null)
                        }}
                        className="mt-1 size-4 shrink-0 accent-primary"
                      />
                      <span className="grid gap-0.5">
                        <span className="text-sm font-medium text-foreground">
                          {opsi.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {opsi.keterangan}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <div className="flex min-h-11 items-center justify-between gap-3 rounded-lg border p-4">
              <div className="grid gap-0.5">
                <Label htmlFor="tampilkan-terjemahan-murottal">
                  Tampilkan terjemahan ayat saat murottal
                </Label>
                <span className="text-xs text-muted-foreground">
                  Secara bawaan hanya teks Arab ayat yang ditampilkan agar lebih
                  besar dan mudah dibaca di layar TV.
                </span>
              </div>
              <Switch
                id="tampilkan-terjemahan-murottal"
                checked={tampilkanTerjemahanMurottal}
                onCheckedChange={(checked) => {
                  setTampilkanTerjemahanMurottal(checked)
                  setGalatSuara(null)
                }}
              />
            </div>

            {infoPratinjauSuara && (
              <p role="status" className="text-xs text-muted-foreground">
                {infoPratinjauSuara}
              </p>
            )}

            <div>
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanSuara}
              >
                {menyimpanSuara ? 'Menyimpan…' : 'Simpan pengaturan suara'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                <h2 className="text-base font-semibold">Kas publik</h2>
              </CardTitle>
              <CardDescription>
                Kontrol visibilitas ringkasan kas pada portal jamaah dan layar
                TV.
              </CardDescription>
            </div>
            <span
              className={
                tampilkanKasPublik
                  ? 'rounded-full border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3 py-1 text-xs font-semibold text-[var(--semantic-masuk-fg)]'
                  : 'rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground'
              }
            >
              {tampilkanKasPublik
                ? tampilkanKasSorotan
                  ? 'Aktif · Layar penuh TV'
                  : 'Aktif di TV & Beranda'
                : 'Disembunyikan'}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={kirimTampilkanKas} noValidate className="grid gap-4">
            {galatKasPublik && (
              <Alert variant="destructive" role="alert">
                <AlertDescription>{galatKasPublik}</AlertDescription>
              </Alert>
            )}

            <div className="flex min-h-11 items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div className="grid gap-1">
                <Label htmlFor="tampilkan-kas-publik">
                  Tampilkan kas ke publik
                </Label>
                <span className="text-xs text-muted-foreground">
                  Menampilkan ringkasan kas di layar TV, halaman utama (/), dan
                  laporan (/kas)
                </span>
              </div>
              <Switch
                id="tampilkan-kas-publik"
                checked={tampilkanKasPublik}
                onCheckedChange={(checked) => {
                  setTampilkanKasPublik(checked)
                  if (!checked) setTampilkanKasSorotan(false)
                  setGalatKasPublik(null)
                }}
              />
            </div>

            <div className="flex min-h-11 items-center justify-between gap-4 rounded-lg border border-border p-4">
              <div className="grid gap-1">
                <Label htmlFor="tampilkan-kas-sorotan">
                  Tampilkan laporan kas layar penuh di TV
                </Label>
                <span className="text-xs text-muted-foreground">
                  Bergantian dengan poster sorotan dalam mode layar penuh
                  dilengkapi indikator progres di layar TV.
                </span>
              </div>
              <Switch
                id="tampilkan-kas-sorotan"
                disabled={!tampilkanKasPublik}
                checked={tampilkanKasPublik && tampilkanKasSorotan}
                onCheckedChange={(checked) => {
                  setTampilkanKasSorotan(checked)
                  setGalatKasPublik(null)
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpanKasPublik}
              >
                {menyimpanKasPublik ? 'Menyimpan…' : 'Simpan pengaturan kas'}
              </Button>
              {awalTampilkanKas && (
                <Link
                  href="/kas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                >
                  <span>Buka laporan kas publik</span>
                  <ExternalLink className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
