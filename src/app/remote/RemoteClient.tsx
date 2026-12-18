'use client'

import Link from 'next/link'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Moon,
  Palette,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
  Sun,
  Trash2,
  Tv,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { authClient } from '#/lib/auth/klien'
import { parsePayloadQrPairing } from '#/lib/remote/qr'
import { TEMA_TV_CEPAT } from '#/lib/remote/types'
import type { JenisPerintahTv, StatusTerakhirTv } from '#/lib/remote/types'
import { LABEL_TEMA } from '#/lib/tv/tema'
import { cn } from '#/lib/utils'
import { SelectNative } from '@/components/ui/native-select'
import { TabKontenRemote } from './TabKontenRemote'

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>
}

type PenggunaRemoteClient = {
  id: string
  nama: string
  email: string
  peran: string[]
  diizinkan: boolean
  adalahAdmin: boolean
}

type PerangkatItem = {
  id: string
  nama: string
  versiPerintah: number
  sesiAktifSampai: string | null
  versiApp: string | null
  statusTerakhir: StatusTerakhirTv
  terakhirTerlihat: string | null
  dibuatPada: string
}

type StatusMasjidResponse = {
  masjid: {
    nama: string
    alamat: string
    zonaWaktu: string
    tema: string
  }
  waktuServerMs: number
  keadaanLayar: string
  terkunciSalat: boolean
  daruratAktif: {
    id: number
    judul: string
    isi: string
    mulai: string
    selesai: string
  } | null
  siaranMurottal: {
    id: number
    judul: string
    qariNama: string | null
    selesai: string
    daftar: Array<{
      indeks: number
      suratNomor: number
      suratNama: string
    }>
  } | null
}

type RiwayatItem = {
  id: number
  perangkatId: string
  jenis: string
  dibuatOlehNama: string
  dibuatPada: string
  status: string
  dieksekusiPada: string | null
  catatan: string | null
}

const LABEL_MODE_LAYAR: Record<string, string> = {
  normal: 'Normal',
  menjelang: 'Menjelang Salat',
  iqamah: 'Iqamah',
  salat: 'Salat',
  jumat: 'Khutbah Jumat',
  murottal: 'Murottal',
  youtube: 'Siaran YouTube',
  posterSorotan: 'Sorotan Poster',
  kasSorotan: 'Sorotan Kas',
  donasiSorotan: 'Sorotan Donasi',
  darurat: 'Pengumuman Darurat',
  duka: 'Kabar Duka',
}

function labelModeLayar(mode: string | null | undefined): string {
  if (!mode) return 'Normal'
  return LABEL_MODE_LAYAR[mode] ?? mode
}

type TabRemote = 'kontrol' | 'konten' | 'darurat' | 'diagnostik'

const PRESET_DARURAT = [
  {
    label: 'Kendaraan menghalangi jalan',
    judul: 'Mohon perhatian pemilik kendaraan',
    isi: 'Kendaraan Anda menghalangi pintu keluar masjid. Mohon segera dipindahkan.',
    durasiMenit: 15 as const,
  },
  {
    label: 'Mohon jaga ketenangan',
    judul: 'Mohon menjaga ketenangan',
    isi: 'Harap senyapkan ponsel dan jaga ketenangan di dalam ruang utama masjid.',
    durasiMenit: 15 as const,
  },
  {
    label: 'Anak / barang ditemukan',
    judul: 'Informasi pengurus masjid',
    isi: 'Silakan menuju meja sekretariat masjid untuk mengambil barang atau menjemput putra/putri Anda.',
    durasiMenit: 15 as const,
  },
]

const LABEL_PERINTAH: Record<string, string> = {
  putar_jeda: 'Putar / Jeda murottal',
  berikutnya: 'Surat berikutnya',
  sebelumnya: 'Surat sebelumnya',
  lompat_surat: 'Lompat ke surat',
  bisu: 'Bisu / Bunyikan TV',
  atur_volume: 'Atur volume TV',
  segarkan_snapshot: 'Sinkronkan jadwal & konten',
  muat_ulang: 'Muat ulang layar TV',
  cek_update: 'Cek pembaruan APK TV',
  ganti_tema: 'Ganti tema layar TV',
}

const TEMA_CEPAT_PWA = TEMA_TV_CEPAT.map((id) => ({
  id,
  label: LABEL_TEMA[id].replace(/\s*\(.*\)$/, ''),
}))

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function statusKoneksiTv(terakhirTerlihat: string | null): {
  label: string
  aktif: boolean
} {
  if (!terakhirTerlihat) return { label: 'Belum terhubung', aktif: false }
  const selisihDetik = Math.floor(
    (Date.now() - Date.parse(terakhirTerlihat)) / 1000,
  )
  if (selisihDetik <= 45) return { label: 'Terhubung', aktif: true }
  if (selisihDetik <= 180) return { label: 'Siaga', aktif: true }
  return { label: 'Offline', aktif: false }
}

function formatJamSingkat(iso: string | null): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

export function RemoteClient({
  penggunaAwal,
  namaMasjid,
}: {
  penggunaAwal: PenggunaRemoteClient | null
  namaMasjid: string
}) {
  const [modeGelap, setModeGelap] = useState(true)
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  )
  const [tab, setTab] = useState<TabRemote>('kontrol')
  const [promptPasang, setPromptPasang] =
    useState<BeforeInstallPromptEvent | null>(null)

  // State login inline (untuk pengguna PWA standalone)
  const [email, setEmail] = useState('')
  const [sandi, setSandi] = useState('')
  const [galatLogin, setGalatLogin] = useState<string | null>(null)
  const [sedangLogin, setSedangLogin] = useState(false)

  // Data remote
  const [perangkat, setPerangkat] = useState<PerangkatItem[]>([])
  const [perangkatAktifId, setPerangkatAktifId] = useState<string>('')
  const [statusMasjid, setStatusMasjid] = useState<StatusMasjidResponse | null>(
    null,
  )
  const [riwayat, setRiwayat] = useState<RiwayatItem[]>([])
  const [memuatData, setMemuatData] = useState(false)
  const [daftarMasjid, setDaftarMasjid] = useState<
    Array<{ id: number; nama: string; slug: string }>
  >([])
  const [masjidAktifId, setMasjidAktifId] = useState<number | null>(null)

  // Umpan balik 2 tahap
  const [pesanStatus, setPesanStatus] = useState<{
    jenis: 'info' | 'ok' | 'galat'
    teks: string
  } | null>(null)
  const [sedangKirim, setSedangKirim] = useState(false)

  // Volume lokal untuk slider responsif
  const [volumeDraft, setVolumeDraft] = useState<{
    id: string
    nilai: number
  } | null>(null)
  const timerVolumeRef = useRef<number | null>(null)

  // Form pairing TV baru + pemindai QR + ubah nama perangkat
  const [bukaPairing, setBukaPairing] = useState(false)
  const [kodePairing, setKodePairing] = useState('')
  const [namaTvBaru, setNamaTvBaru] = useState('')
  const [sedangPairing, setSedangPairing] = useState(false)
  const [bukaPindaiQr, setBukaPindaiQr] = useState(false)
  const [galatKamera, setGalatKamera] = useState<string | null>(null)
  const videoQrRef = useRef<HTMLVideoElement | null>(null)

  const [ubahNamaId, setUbahNamaId] = useState<string | null>(null)
  const [namaEditTv, setNamaEditTv] = useState('')
  const [sedangUbahNama, setSedangUbahNama] = useState(false)

  // Form darurat cepat
  const [judulDarurat, setJudulDarurat] = useState('')
  const [isiDarurat, setIsiDarurat] = useState('')
  const [durasiDarurat, setDurasiDarurat] = useState<15 | 60 | 180 | 720>(15)
  const [konfirmasiGanti, setKonfirmasiGanti] = useState<string | null>(null)
  const [sedangKirimDarurat, setSedangKirimDarurat] = useState(false)

  const perangkatAktif =
    perangkat.find((p) => p.id === perangkatAktifId) ?? perangkat[0] ?? null
  const volumeLokal =
    volumeDraft && volumeDraft.id === perangkatAktif?.id
      ? volumeDraft.nilai
      : (perangkatAktif?.statusTerakhir.volume ?? 70)

  // Registrasi Service Worker PWA /remote & prompt pemasangan
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setPromptPasang(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw-remote.js', { scope: '/remote' })
        .catch(() => undefined)
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
    }
  }, [])

  const headerMasjid = useCallback(
    (extra: Record<string, string> = {}): Record<string, string> => ({
      ...extra,
      ...(masjidAktifId ? { 'X-Masjid-Id': String(masjidAktifId) } : {}),
    }),
    [masjidAktifId],
  )

  useEffect(() => {
    if (!penggunaAwal?.diizinkan) return
    let aktif = true
    const t0 = window.setTimeout(() => {
      void fetch('/api/remote/masjid', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            d: {
              masjidAktifId?: number
              daftar?: Array<{ id: number; nama: string; slug: string }>
            } | null,
          ) => {
            if (!aktif || !d?.daftar) return
            setDaftarMasjid(d.daftar)
            if (d.masjidAktifId) {
              setMasjidAktifId((prev) => prev ?? d.masjidAktifId!)
            }
          },
        )
        .catch(() => undefined)
    }, 0)
    return () => {
      aktif = false
      window.clearTimeout(t0)
    }
  }, [penggunaAwal?.diizinkan])

  const muatSemua = useCallback(async () => {
    if (!penggunaAwal?.diizinkan) return
    try {
      const hdr = headerMasjid()
      const [resDev, resMasjid] = await Promise.all([
        fetch('/api/remote/perangkat', { cache: 'no-store', headers: hdr }),
        fetch('/api/remote/status-masjid', { cache: 'no-store', headers: hdr }),
      ])
      if (resDev.ok) {
        const d = (await resDev.json()) as { perangkat: PerangkatItem[] }
        setPerangkat(d.perangkat)
        setPerangkatAktifId((prev) => {
          if (prev && d.perangkat.some((p) => p.id === prev)) return prev
          return d.perangkat[0]?.id ?? ''
        })
      }
      if (resMasjid.ok) {
        const m = (await resMasjid.json()) as StatusMasjidResponse
        setStatusMasjid(m)
      }
    } catch {
      // Abaikan bila offline sementara
    } finally {
      setMemuatData(false)
    }
  }, [penggunaAwal?.diizinkan, headerMasjid])

  const muatRiwayat = useCallback(
    async (id: string) => {
      if (!penggunaAwal?.diizinkan || !id) return
      try {
        const res = await fetch(
          `/api/remote/perintah/riwayat?perangkatId=${encodeURIComponent(id)}`,
          { cache: 'no-store', headers: headerMasjid() },
        )
        if (res.ok) {
          const data = (await res.json()) as { riwayat: RiwayatItem[] }
          setRiwayat(data.riwayat)
        }
      } catch {
        // Abaikan
      }
    },
    [penggunaAwal?.diizinkan, headerMasjid],
  )

  useEffect(() => {
    if (!penggunaAwal?.diizinkan) return
    const t0 = window.setTimeout(() => {
      void muatSemua()
    }, 0)
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void muatSemua()
    }, 5000)
    return () => {
      window.clearTimeout(t0)
      window.clearInterval(id)
    }
  }, [penggunaAwal?.diizinkan, muatSemua])

  // Perpanjang sesi aktif (2 dtk polling di TV) saat Remote terbuka
  useEffect(() => {
    if (!penggunaAwal?.diizinkan || !perangkatAktif?.id) return
    const aktifId = perangkatAktif.id
    const ping = () => {
      if (document.visibilityState !== 'visible') return
      void fetch('/api/remote/sesi', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ perangkatId: aktifId }),
      }).catch(() => undefined)
    }
    ping()
    const id = window.setInterval(ping, 120_000)
    return () => window.clearInterval(id)
  }, [penggunaAwal?.diizinkan, perangkatAktif?.id, headerMasjid])

  useEffect(() => {
    if (tab !== 'diagnostik' || !perangkatAktif?.id) return
    const idTarget = perangkatAktif.id
    const t0 = window.setTimeout(() => {
      void muatRiwayat(idTarget)
    }, 0)
    return () => window.clearTimeout(t0)
  }, [tab, perangkatAktif?.id, muatRiwayat])

  async function masukInline(e: React.FormEvent) {
    e.preventDefault()
    setSedangLogin(true)
    setGalatLogin(null)
    try {
      const { error } = await authClient.signIn.email({
        email,
        password: sandi,
      })
      if (error) {
        setGalatLogin(
          error.status === 429
            ? 'Terlalu banyak percobaan. Tunggu 1 menit.'
            : 'Email atau kata sandi salah.',
        )
        return
      }
      window.location.reload()
    } catch {
      setGalatLogin('Gagal terhubung ke server.')
    } finally {
      setSedangLogin(false)
    }
  }

  async function keluarAkun() {
    try {
      await authClient.signOut()
    } finally {
      window.location.reload()
    }
  }

  async function kirimPerintah(
    jenis: JenisPerintahTv,
    payload: Record<string, unknown> = {},
  ) {
    if (!perangkatAktif) return
    setSedangKirim(true)
    setPesanStatus({ jenis: 'info', teks: 'Mengirim perintah ke TV…' })
    try {
      const res = await fetch('/api/remote/perintah', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          perangkatId: perangkatAktif.id,
          jenis,
          payload,
        }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        pesan?: string
        error?: string
      }
      if (!res.ok || data.ok === false) {
        setPesanStatus({
          jenis: 'galat',
          teks: data.pesan ?? data.error ?? 'Perintah ditolak server.',
        })
        return
      }
      setPesanStatus({
        jenis: 'ok',
        teks: `${LABEL_PERINTAH[jenis] ?? jenis} terkirim ke ${perangkatAktif.nama}.`,
      })
      void muatSemua()
      if (tab === 'diagnostik') void muatRiwayat(perangkatAktif.id)
    } catch {
      setPesanStatus({
        jenis: 'galat',
        teks: 'Koneksi terputus saat mengirim perintah.',
      })
    } finally {
      setSedangKirim(false)
    }
  }

  function ubahVolumeSlider(nilaiBaru: number) {
    if (!perangkatAktif) return
    const terbatasi = Math.max(0, Math.min(100, Math.round(nilaiBaru)))
    setVolumeDraft({ id: perangkatAktif.id, nilai: terbatasi })
    if (timerVolumeRef.current !== null) {
      window.clearTimeout(timerVolumeRef.current)
    }
    timerVolumeRef.current = window.setTimeout(() => {
      void kirimPerintah('atur_volume', { volume: terbatasi })
    }, 250)
  }

  // Kamera pemindai QR Pairing TV (BarcodeDetector API)
  useEffect(() => {
    if (!bukaPindaiQr) return
    let aktif = true
    let stream: MediaStream | null = null
    let timerDeteksi: number | null = null

    async function mulaiKamera() {
      const ctor = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }
      ).BarcodeDetector
      if (!ctor || !navigator.mediaDevices?.getUserMedia) {
        if (aktif) {
          setGalatKamera(
            'Pemindai QR otomatis belum didukung browser ini. Ketik kode 6 huruf secara manual.',
          )
        }
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
        if (!aktif) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        const video = videoQrRef.current
        if (video) {
          video.srcObject = stream
          await video.play()
        }
        const detector = new ctor({ formats: ['qr_code'] })
        const pindai = async () => {
          if (!aktif || !videoQrRef.current) return
          try {
            const hasil = await detector.detect(videoQrRef.current)
            for (const item of hasil) {
              const parsed = parsePayloadQrPairing(item.rawValue ?? '')
              if (parsed) {
                setKodePairing(parsed.kode)
                setPesanStatus({
                  jenis: 'ok',
                  teks: `QR TV terbaca (${parsed.kode}). Isi nama TV lalu pasangkan.`,
                })
                setGalatKamera(null)
                setBukaPindaiQr(false)
                return
              }
            }
          } catch {
            // Lanjutkan frame berikutnya
          }
          if (aktif) {
            timerDeteksi = window.setTimeout(() => void pindai(), 350)
          }
        }
        void pindai()
      } catch {
        if (aktif) {
          setGalatKamera(
            'Izin kamera ditolak atau tidak tersedia. Masukkan kode 6 huruf secara manual.',
          )
        }
      }
    }

    void mulaiKamera()
    return () => {
      aktif = false
      if (timerDeteksi !== null) window.clearTimeout(timerDeteksi)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [bukaPindaiQr])

  async function pasangkanTv(e: React.FormEvent) {
    e.preventDefault()
    setSedangPairing(true)
    setPesanStatus(null)
    try {
      const res = await fetch('/api/remote/perangkat/pasangkan', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          kode: kodePairing.trim().toUpperCase(),
          nama: namaTvBaru.trim(),
        }),
      })
      const data = (await res.json()) as {
        perangkatId?: string
        nama?: string
        error?: string
      }
      if (!res.ok) {
        setPesanStatus({
          jenis: 'galat',
          teks: data.error ?? 'Gagal memasangkan perangkat TV.',
        })
        return
      }
      setKodePairing('')
      setNamaTvBaru('')
      setBukaPairing(false)
      if (data.perangkatId) setPerangkatAktifId(data.perangkatId)
      setPesanStatus({
        jenis: 'ok',
        teks: `Perangkat "${data.nama}" berhasil dipasangkan.`,
      })
      await muatSemua()
    } catch {
      setPesanStatus({
        jenis: 'galat',
        teks: 'Gagal menghubungi server untuk pairing.',
      })
    } finally {
      setSedangPairing(false)
    }
  }

  async function simpanNamaTv(e: React.FormEvent) {
    e.preventDefault()
    if (!ubahNamaId) return
    const namaBaru = namaEditTv.trim()
    if (!namaBaru) return
    setSedangUbahNama(true)
    setPesanStatus(null)
    try {
      const res = await fetch(`/api/remote/perangkat/${ubahNamaId}`, {
        method: 'PATCH',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ nama: namaBaru }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setPesanStatus({
          jenis: 'galat',
          teks: data.error ?? 'Gagal mengganti nama TV.',
        })
        return
      }
      setUbahNamaId(null)
      setNamaEditTv('')
      setPesanStatus({
        jenis: 'ok',
        teks: `Nama perangkat diubah menjadi "${namaBaru}".`,
      })
      await muatSemua()
    } catch {
      setPesanStatus({
        jenis: 'galat',
        teks: 'Koneksi gagal saat mengganti nama TV.',
      })
    } finally {
      setSedangUbahNama(false)
    }
  }

  async function cabutTv(id: string, nama: string) {
    setPesanStatus({ jenis: 'info', teks: `Mencabut akses ${nama}…` })
    try {
      const res = await fetch(`/api/remote/perangkat/${id}`, {
        method: 'DELETE',
        headers: headerMasjid(),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok) {
        setPesanStatus({
          jenis: 'galat',
          teks: data.error ?? 'Gagal mencabut perangkat TV.',
        })
        return
      }
      setPesanStatus({
        jenis: 'ok',
        teks: `Akses "${nama}" telah dicabut.`,
      })
      await muatSemua()
    } catch {
      setPesanStatus({
        jenis: 'galat',
        teks: 'Koneksi gagal saat mencabut TV.',
      })
    }
  }

  async function kirimDarurat(gantiAktif = false) {
    setSedangKirimDarurat(true)
    setPesanStatus(null)
    try {
      const res = await fetch('/api/remote/darurat', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          judul: judulDarurat.trim(),
          isi: isiDarurat.trim(),
          durasiMenit: durasiDarurat,
          gantiAktif,
        }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        butuhKonfirmasi?: boolean
        aktifSaatIni?: { judul: string }
        error?: string
      }
      if (res.status === 409 && data.butuhKonfirmasi) {
        setKonfirmasiGanti(data.aktifSaatIni?.judul ?? 'Pengumuman aktif')
        return
      }
      if (!res.ok) {
        setPesanStatus({
          jenis: 'galat',
          teks: data.error ?? 'Gagal mengirim pengumuman darurat.',
        })
        return
      }
      setKonfirmasiGanti(null)
      setJudulDarurat('')
      setIsiDarurat('')
      setPesanStatus({
        jenis: 'ok',
        teks: 'Pengumuman darurat langsung dikirim ke layar TV.',
      })
      await muatSemua()
    } catch {
      setPesanStatus({
        jenis: 'galat',
        teks: 'Gagal menghubungi server untuk darurat.',
      })
    } finally {
      setSedangKirimDarurat(false)
    }
  }

  async function hentikanDarurat(id: number) {
    setSedangKirimDarurat(true)
    try {
      const res = await fetch('/api/remote/darurat/hentikan', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ id }),
      })
      if (res.ok) {
        setPesanStatus({
          jenis: 'ok',
          teks: 'Pengumuman darurat dihentikan.',
        })
        await muatSemua()
      }
    } finally {
      setSedangKirimDarurat(false)
    }
  }

  const temaLatar = modeGelap
    ? 'bg-[#0E231A] text-[#F4F1E8]'
    : 'bg-[#F5F4EE] text-[#15201B]'
  const temaKartu = modeGelap
    ? 'border-[#274B3B] bg-[#132B20] text-[#F4F1E8]'
    : 'border-[#DFE2DA] bg-white text-[#15201B] shadow-xs'
  const temaRedup = modeGelap ? 'text-[#B7C8BF]' : 'text-[#47554D]'
  const temaInput = modeGelap
    ? 'border-[#274B3B] bg-[#0E231A] text-[#F4F1E8] placeholder:text-[#7E9689]'
    : 'border-[#C4CAC0] bg-white text-[#15201B] placeholder:text-[#5E6D65]'

  // Layar masuk inline bila belum login
  if (!penggunaAwal) {
    return (
      <div
        className={cn(
          'flex min-h-screen flex-col items-center justify-center p-4',
          temaLatar,
        )}
      >
        <div
          className={cn('w-full max-w-sm rounded-2xl border p-6', temaKartu)}
        >
          <div className="mb-6 flex items-center gap-3">
            <LogoSiMasjid size={40} />
            <div>
              <h1 className="font-serif text-xl font-bold">SiMasjid Remote</h1>
              <p className={cn('text-xs', temaRedup)}>{namaMasjid}</p>
            </div>
          </div>

          <form onSubmit={masukInline} className="grid gap-4">
            {galatLogin && (
              <div
                role="alert"
                className="rounded-lg border border-red-400/50 bg-red-950/50 px-3 py-2 text-sm text-red-200"
              >
                {galatLogin}
              </div>
            )}
            <div className="grid gap-1.5">
              <label htmlFor="remote-email" className="text-sm font-medium">
                Email pengurus
              </label>
              <input
                id="remote-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cn(
                  'min-h-12 rounded-xl border px-3.5 text-sm outline-none focus:ring-2 focus:ring-[#C99B45]',
                  temaInput,
                )}
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="remote-sandi" className="text-sm font-medium">
                Kata sandi
              </label>
              <input
                id="remote-sandi"
                type="password"
                required
                autoComplete="current-password"
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                className={cn(
                  'min-h-12 rounded-xl border px-3.5 text-sm outline-none focus:ring-2 focus:ring-[#C99B45]',
                  temaInput,
                )}
              />
            </div>
            <button
              type="submit"
              disabled={sedangLogin}
              className="mt-1 min-h-12 w-full rounded-xl bg-[#C99B45] px-4 text-sm font-bold text-[#15201B] transition hover:bg-[#D8AD5C] disabled:opacity-60"
            >
              {sedangLogin ? 'Memproses…' : 'Masuk ke Remote'}
            </button>
          </form>

          <div className="mt-5 flex justify-between text-xs">
            <Link href="/" className={cn('underline', temaRedup)}>
              Beranda masjid
            </Link>
            <Link href="/admin" className="text-[#E8C476] underline">
              Panel Admin
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Tolak peran bendahara murni (sesuai PRD §5.5 & §7 US-B2)
  if (!penggunaAwal.diizinkan) {
    return (
      <div
        className={cn(
          'flex min-h-screen flex-col items-center justify-center p-4',
          temaLatar,
        )}
      >
        <div
          className={cn(
            'w-full max-w-sm space-y-4 rounded-2xl border p-6 text-center',
            temaKartu,
          )}
        >
          <ShieldAlert className="mx-auto size-10 text-[#E8C476]" />
          <h1 className="font-serif text-xl font-bold">Akses terbatas</h1>
          <p className={cn('text-sm', temaRedup)}>
            Akses Remote TV khusus untuk peran <strong>Admin</strong> atau{' '}
            <strong>Editor</strong>. Akun Anda ({penggunaAwal.email}) tidak
            memiliki izin kendali layar TV.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#185C3E] px-4 text-sm font-semibold text-white"
            >
              <ArrowLeft className="size-4" />
              Ke panel admin
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const terkunciSalat = statusMasjid?.terkunciSalat ?? false
  const statusTv = perangkatAktif?.statusTerakhir ?? {}
  const koneksiTv = statusKoneksiTv(perangkatAktif?.terakhirTerlihat ?? null)
  const murottalAktif = statusMasjid?.siaranMurottal ?? null
  const sedangPutar = statusTv.statusMurottal === 'memutar'
  const sedangBisu = statusTv.bisu === true

  return (
    <div className={cn('min-h-screen pb-24 transition-colors', temaLatar)}>
      <header
        className={cn(
          'sticky top-0 z-20 border-b px-4 py-3 backdrop-blur',
          modeGelap
            ? 'border-[#274B3B] bg-[#132B20]/95'
            : 'border-[#DFE2DA] bg-white/95',
        )}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <LogoSiMasjid size={34} />
            <div className="min-w-0">
              <h1 className="truncate font-serif text-base leading-tight font-bold">
                SiMasjid Remote
              </h1>
              <p className={cn('truncate text-xs', temaRedup)}>
                {statusMasjid?.masjid.nama ?? namaMasjid}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {promptPasang && (
              <button
                type="button"
                onClick={() => {
                  void promptPasang.prompt().then(() => setPromptPasang(null))
                }}
                className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-[#C99B45]/60 bg-[#C99B45]/15 px-2.5 text-xs font-semibold text-[#E8C476]"
              >
                <Download className="size-3.5" />
                Pasang
              </button>
            )}
            <button
              type="button"
              onClick={() => setModeGelap((v) => !v)}
              aria-label={
                modeGelap ? 'Ubah ke tema terang' : 'Ubah ke tema gelap'
              }
              className={cn(
                'inline-flex size-10 items-center justify-center rounded-lg border',
                modeGelap
                  ? 'border-[#274B3B] bg-[#0E231A] text-[#E8C476]'
                  : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#15201B]',
              )}
            >
              {modeGelap ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void keluarAkun()}
              aria-label="Keluar dari Remote"
              className={cn(
                'inline-flex size-10 items-center justify-center rounded-lg border',
                modeGelap
                  ? 'border-[#274B3B] bg-[#0E231A] text-[#B7C8BF]'
                  : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#47554D]',
              )}
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-lg gap-4 p-4">
        {!online && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/60 px-3.5 py-2.5 text-xs font-medium text-amber-200"
          >
            <WifiOff className="size-4 shrink-0" />
            <span>
              Koneksi HP sedang terputus. Perintah tidak dapat dikirim sampai
              kembali online.
            </span>
          </div>
        )}

        {pesanStatus && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
              pesanStatus.jenis === 'ok'
                ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
                : pesanStatus.jenis === 'galat'
                  ? 'border-red-500/40 bg-red-950/60 text-red-200'
                  : 'border-[#C99B45]/40 bg-[#153527] text-[#E8C476]',
            )}
          >
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{pesanStatus.teks}</span>
          </div>
        )}

        {daftarMasjid.length > 1 && (
          <section
            aria-label="Pilih masjid aktif"
            className={cn(
              'flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5',
              temaKartu,
            )}
          >
            <label
              htmlFor="remote-pilih-masjid"
              className={cn('shrink-0 text-xs font-semibold', temaRedup)}
            >
              Masjid aktif
            </label>
            <SelectNative
              id="remote-pilih-masjid"
              wrapperClassName="min-w-0 flex-1"
              value={masjidAktifId ?? daftarMasjid[0]?.id ?? ''}
              onChange={(e) => {
                setMasjidAktifId(Number(e.target.value))
                setPerangkatAktifId('')
                setPesanStatus({
                  jenis: 'info',
                  teks: 'Berpindah masjid aktif…',
                })
              }}
              className={cn(
                'min-h-10 rounded-xl py-1.5 pr-9 pl-3 text-xs font-semibold',
                modeGelap
                  ? 'border-[#274B3B] bg-[#0E231A] text-white focus-visible:border-[#C99B45] focus-visible:ring-[#C99B45]/35'
                  : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#15201B] focus-visible:border-[#185C3E] focus-visible:ring-[#185C3E]/25',
              )}
              iconClassName={
                modeGelap
                  ? 'right-3 text-[#9FB8AC] peer-hover:text-white peer-focus-visible:text-[#E5B85C]'
                  : 'right-3 text-[#526059] peer-hover:text-[#15201B] peer-focus-visible:text-[#185C3E]'
              }
            >
              {daftarMasjid.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </SelectNative>
          </section>
        )}

        {/* Pemilih Perangkat TV */}
        <section className={cn('rounded-2xl border p-4', temaKartu)}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Tv className="size-4 text-[#C99B45]" />
              <h2 className="text-sm font-semibold">Perangkat TV Masjid</h2>
            </div>
            <button
              type="button"
              onClick={() => setBukaPairing((v) => !v)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-[#185C3E] px-3 text-xs font-semibold text-white hover:bg-[#124830]"
            >
              <Plus className="size-3.5" />
              Hubungkan TV
            </button>
          </div>

          {bukaPairing && (
            <form
              onSubmit={pasangkanTv}
              className={cn(
                'mb-3 grid gap-2.5 rounded-xl border p-3',
                modeGelap
                  ? 'border-[#274B3B] bg-[#0E231A]'
                  : 'border-[#DFE2DA] bg-[#F5F4EE]',
              )}
            >
              <p className={cn('text-xs', temaRedup)}>
                Pindai QR Code atau masukkan kode 6 karakter yang tampil pada
                layar onboarding aplikasi Android TV SiMasjid.
              </p>
              {bukaPindaiQr && (
                <div className="overflow-hidden rounded-lg border border-[#274B3B] bg-black">
                  <video
                    ref={videoQrRef}
                    playsInline
                    muted
                    className="max-h-56 w-full object-cover"
                  />
                  {galatKamera && (
                    <p className="p-2 text-xs text-red-300">{galatKamera}</p>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={6}
                  required
                  placeholder="Kode (cth. A7K9M2)"
                  value={kodePairing}
                  onChange={(e) => setKodePairing(e.target.value.toUpperCase())}
                  className={cn(
                    'min-h-11 rounded-lg border px-3 text-sm font-mono tracking-widest uppercase',
                    temaInput,
                  )}
                />
                <input
                  type="text"
                  maxLength={60}
                  required
                  placeholder="Nama (TV Ruang Utama)"
                  value={namaTvBaru}
                  onChange={(e) => setNamaTvBaru(e.target.value)}
                  className={cn(
                    'min-h-11 rounded-lg border px-3 text-sm',
                    temaInput,
                  )}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setGalatKamera(null)
                    setBukaPindaiQr((v) => !v)
                  }}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#143024] text-[#F6F4EC]'
                      : 'border-[#DFE2DA] bg-white text-[#15201B]',
                  )}
                >
                  <Camera className="size-3.5" />
                  {bukaPindaiQr ? 'Tutup QR' : 'Pindai QR TV'}
                </button>
                <button
                  type="submit"
                  disabled={sedangPairing || !online}
                  className="min-h-11 flex-1 rounded-lg bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-60"
                >
                  {sedangPairing ? 'Memasangkan…' : 'Pasangkan TV sekarang'}
                </button>
              </div>
            </form>
          )}

          {perangkat.length === 0 ? (
            <p className={cn('text-xs leading-relaxed', temaRedup)}>
              Belum ada perangkat Android TV yang dipasangkan. Buka aplikasi
              SiMasjid TV lalu tekan <strong>Hubungkan TV</strong> di atas.
            </p>
          ) : (
            <div className="grid gap-2">
              <div className="flex gap-2">
                <SelectNative
                  aria-label="Pilih perangkat TV"
                  wrapperClassName="min-w-0 flex-1"
                  value={perangkatAktif?.id ?? ''}
                  onChange={(e) => {
                    setPerangkatAktifId(e.target.value)
                    setUbahNamaId(null)
                  }}
                  className={cn(
                    'rounded-xl text-sm font-medium',
                    temaInput,
                    modeGelap
                      ? 'focus-visible:border-[#C99B45] focus-visible:ring-[#C99B45]/35'
                      : 'focus-visible:border-[#185C3E] focus-visible:ring-[#185C3E]/25',
                  )}
                  iconClassName={
                    modeGelap
                      ? 'text-[#9FB8AC] peer-hover:text-[#F4F1E8] peer-focus-visible:text-[#E5B85C]'
                      : 'text-[#526059] peer-hover:text-[#15201B] peer-focus-visible:text-[#185C3E]'
                  }
                >
                  {perangkat.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama}
                    </option>
                  ))}
                </SelectNative>
                {perangkatAktif && ubahNamaId !== perangkatAktif.id && (
                  <button
                    type="button"
                    aria-label="Ubah nama TV"
                    onClick={() => {
                      setUbahNamaId(perangkatAktif.id)
                      setNamaEditTv(perangkatAktif.nama)
                    }}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-1 rounded-xl border px-3 text-xs font-medium',
                      modeGelap
                        ? 'border-[#274B3B] bg-[#0E231A] text-[#F6F4EC]'
                        : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#15201B]',
                    )}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Ubah nama</span>
                  </button>
                )}
              </div>

              {ubahNamaId && (
                <form
                  onSubmit={simpanNamaTv}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    maxLength={60}
                    required
                    aria-label="Nama baru perangkat TV"
                    value={namaEditTv}
                    onChange={(e) => setNamaEditTv(e.target.value)}
                    className={cn(
                      'min-h-11 flex-1 rounded-lg border px-3 text-sm',
                      temaInput,
                    )}
                  />
                  <button
                    type="submit"
                    disabled={sedangUbahNama || !online}
                    className="min-h-11 rounded-lg bg-[#C99B45] px-3 text-xs font-bold text-[#15201B] disabled:opacity-60"
                  >
                    {sedangUbahNama ? 'Menyimpan…' : 'Simpan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUbahNamaId(null)}
                    className={cn(
                      'min-h-11 rounded-lg border px-3 text-xs font-medium',
                      modeGelap
                        ? 'border-[#274B3B] text-[#B7C8BF]'
                        : 'border-[#DFE2DA] text-[#55615B]',
                    )}
                  >
                    Batal
                  </button>
                </form>
              )}

              {perangkatAktif && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <Wifi
                      className={cn(
                        'size-3.5',
                        koneksiTv.aktif ? 'text-emerald-400' : 'text-amber-400',
                      )}
                    />
                    <strong>{koneksiTv.label}</strong>
                    <span className={temaRedup}>
                      · Mode:{' '}
                      {labelModeLayar(
                        statusTv.modeLayar ?? statusMasjid?.keadaanLayar,
                      )}
                    </span>
                  </span>
                  <span className={temaRedup}>
                    Terlihat {formatJamSingkat(perangkatAktif.terakhirTerlihat)}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Peringatan terkunci saat salat */}
        {terkunciSalat && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-2xl border border-[#C99B45]/50 bg-[#C99B45]/15 p-3.5 text-xs"
          >
            <Lock className="mt-0.5 size-4 shrink-0 text-[#E8C476]" />
            <div>
              <p className="font-semibold text-[#E8C476]">
                Kontrol media terkunci otomatis menjelang/selama waktu salat
              </p>
              <p className={cn('mt-0.5', temaRedup)}>
                Keadaan masjid saat ini:{' '}
                <strong>{statusMasjid?.keadaanLayar}</strong>. Pengumuman
                darurat & sinkron tetap dapat diakses.
              </p>
            </div>
          </div>
        )}

        {/* TAB 1: KONTROL MEDIA & VOLUME */}
        {tab === 'kontrol' && (
          <>
            <section
              className={cn('grid gap-4 rounded-2xl border p-4', temaKartu)}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C99B45]/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#E8C476] uppercase">
                    <Radio className="size-3" />
                    Murottal
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-bold">
                    {statusTv.suratNama ??
                      murottalAktif?.judul ??
                      'Tidak ada siaran murottal aktif'}
                    {statusTv.ayatNomor ? (
                      <span className="ml-2 inline-flex rounded-full bg-[#C99B45]/20 px-2 py-0.5 font-sans text-xs font-semibold text-[#E8C476] tabular-nums">
                        Ayat {statusTv.ayatNomor}
                        {statusTv.ayatTotal ? `/${statusTv.ayatTotal}` : ''}
                      </span>
                    ) : null}
                  </h3>
                  <p className={cn('text-xs', temaRedup)}>
                    {statusTv.qariNama ??
                      murottalAktif?.qariNama ??
                      'Jadwalkan murottal dari panel admin /admin/siaran'}
                  </p>
                </div>
                {statusTv.statusMurottal && (
                  <span className="rounded-full border border-[#274B3B] px-2.5 py-1 text-[11px] font-semibold capitalize">
                    {sedangBisu ? 'Dibisukan' : statusTv.statusMurottal}
                  </span>
                )}
              </div>

              {/* Tombol utama satu tangan >= 48x48px */}
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  disabled={
                    !perangkatAktif || terkunciSalat || sedangKirim || !online
                  }
                  onClick={() => void kirimPerintah('sebelumnya')}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold disabled:opacity-40',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#0E231A] hover:bg-[#1B3C2D]'
                      : 'border-[#DFE2DA] bg-[#F5F4EE] hover:bg-[#ECEAE2]',
                  )}
                >
                  <SkipBack className="size-5" />
                  <span>Sebelumnya</span>
                </button>

                <button
                  type="button"
                  disabled={
                    !perangkatAktif || terkunciSalat || sedangKirim || !online
                  }
                  onClick={() => void kirimPerintah('putar_jeda')}
                  className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl bg-[#C99B45] text-xs font-bold text-[#15201B] hover:bg-[#D8AD5C] disabled:opacity-40"
                >
                  {sedangPutar ? (
                    <Pause className="size-5" />
                  ) : (
                    <Play className="size-5" />
                  )}
                  <span>{sedangPutar ? 'Jeda' : 'Putar / Jeda'}</span>
                </button>

                <button
                  type="button"
                  disabled={
                    !perangkatAktif || terkunciSalat || sedangKirim || !online
                  }
                  onClick={() => void kirimPerintah('berikutnya')}
                  className={cn(
                    'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold disabled:opacity-40',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#0E231A] hover:bg-[#1B3C2D]'
                      : 'border-[#DFE2DA] bg-[#F5F4EE] hover:bg-[#ECEAE2]',
                  )}
                >
                  <SkipForward className="size-5" />
                  <span>Berikutnya</span>
                </button>
              </div>

              {/* Volume Hardware TV */}
              <div
                className={cn(
                  'grid gap-3 rounded-xl border p-3.5',
                  modeGelap
                    ? 'border-[#274B3B] bg-[#0E231A]'
                    : 'border-[#DFE2DA] bg-[#F5F4EE]',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    {sedangBisu ? (
                      <VolumeX className="size-4 text-red-400" />
                    ) : (
                      <Volume2 className="size-4 text-[#C99B45]" />
                    )}
                    Volume TV: {volumeLokal}%
                  </span>
                  <button
                    type="button"
                    disabled={
                      !perangkatAktif || terkunciSalat || sedangKirim || !online
                    }
                    onClick={() =>
                      void kirimPerintah('bisu', { bisu: !sedangBisu })
                    }
                    className={cn(
                      'min-h-10 rounded-lg border px-3 text-xs font-semibold disabled:opacity-40',
                      sedangBisu
                        ? 'border-red-400/50 bg-red-950/60 text-red-200'
                        : 'border-[#274B3B] bg-[#132B20] text-[#E8C476]',
                    )}
                  >
                    {sedangBisu ? 'Bunyikan TV' : 'Bisukan TV'}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!perangkatAktif || terkunciSalat || !online}
                    onClick={() => ubahVolumeSlider(volumeLokal - 10)}
                    className="min-h-11 min-w-11 rounded-lg border border-[#274B3B] text-sm font-bold disabled:opacity-40"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    aria-label="Volume TV"
                    min={0}
                    max={100}
                    value={volumeLokal}
                    disabled={!perangkatAktif || terkunciSalat || !online}
                    onChange={(e) => ubahVolumeSlider(Number(e.target.value))}
                    className="h-2 flex-1 accent-[#C99B45]"
                  />
                  <button
                    type="button"
                    disabled={!perangkatAktif || terkunciSalat || !online}
                    onClick={() => ubahVolumeSlider(volumeLokal + 10)}
                    className="min-h-11 min-w-11 rounded-lg border border-[#274B3B] text-sm font-bold disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Playlist surat aktif */}
              {murottalAktif && murottalAktif.daftar.length > 1 && (
                <div className="grid gap-2">
                  <p className={cn('text-xs font-semibold', temaRedup)}>
                    Antrean Playlist ({murottalAktif.daftar.length} surat)
                  </p>
                  <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
                    {murottalAktif.daftar.map((item) => {
                      const aktif = statusTv.indeksPlaylist === item.indeks
                      return (
                        <button
                          key={`${item.indeks}-${item.suratNomor}`}
                          type="button"
                          disabled={!perangkatAktif || terkunciSalat || !online}
                          onClick={() =>
                            void kirimPerintah('lompat_surat', {
                              indeks: item.indeks,
                            })
                          }
                          className={cn(
                            'flex min-h-11 shrink-0 items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium disabled:opacity-40',
                            aktif
                              ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                              : modeGelap
                                ? 'border-[#274B3B] bg-[#0E231A]'
                                : 'border-[#DFE2DA] bg-[#F5F4EE]',
                          )}
                        >
                          <span>
                            {item.indeks + 1}. {item.suratNama}
                          </span>
                          <span className={temaRedup}>
                            QS {item.suratNomor}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: PENGUMUMAN DARURAT CEPAT */}
        {tab === 'darurat' && (
          <section
            className={cn('grid gap-4 rounded-2xl border p-4', temaKartu)}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-red-400" />
              <h3 className="text-sm font-semibold">
                Pengumuman Darurat Cepat
              </h3>
            </div>

            {statusMasjid?.daruratAktif && (
              <div className="grid gap-2 rounded-xl border border-red-400/50 bg-red-950/60 p-3.5 text-xs text-red-100">
                <p className="font-bold">
                  Sedang tayang: {statusMasjid.daruratAktif.judul}
                </p>
                <p className="text-red-200">{statusMasjid.daruratAktif.isi}</p>
                <button
                  type="button"
                  disabled={sedangKirimDarurat || !online}
                  onClick={() =>
                    void hentikanDarurat(statusMasjid.daruratAktif!.id)
                  }
                  className="mt-1 min-h-11 rounded-lg bg-red-600 px-3 font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Hentikan pengumuman sekarang
                </button>
              </div>
            )}

            <div className="grid gap-2">
              <p className={cn('text-xs font-medium', temaRedup)}>
                Templat sekali ketuk:
              </p>
              <div className="flex flex-wrap gap-2">
                {PRESET_DARURAT.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setJudulDarurat(p.judul)
                      setIsiDarurat(p.isi)
                      setDurasiDarurat(p.durasiMenit)
                    }}
                    className={cn(
                      'min-h-10 rounded-lg border px-3 text-xs font-medium',
                      modeGelap
                        ? 'border-[#274B3B] bg-[#0E231A] hover:bg-[#1B3C2D]'
                        : 'border-[#DFE2DA] bg-[#F5F4EE]',
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void kirimDarurat(false)
              }}
              className="grid gap-3"
            >
              <input
                type="text"
                required
                maxLength={80}
                placeholder="Judul pengumuman (maks 80 karakter)"
                value={judulDarurat}
                onChange={(e) => setJudulDarurat(e.target.value)}
                className={cn(
                  'min-h-11 rounded-xl border px-3 text-sm',
                  temaInput,
                )}
              />
              <textarea
                required
                maxLength={200}
                rows={3}
                placeholder="Isi pengumuman (maks 200 karakter)"
                value={isiDarurat}
                onChange={(e) => setIsiDarurat(e.target.value)}
                className={cn('rounded-xl border p-3 text-sm', temaInput)}
              />
              <div className="grid grid-cols-4 gap-2">
                {([15, 60, 180, 720] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurasiDarurat(m)}
                    className={cn(
                      'min-h-11 rounded-xl border text-xs font-semibold',
                      durasiDarurat === m
                        ? 'border-[#C99B45] bg-[#C99B45] text-[#15201B]'
                        : modeGelap
                          ? 'border-[#274B3B] bg-[#0E231A]'
                          : 'border-[#DFE2DA] bg-[#F5F4EE]',
                    )}
                  >
                    {m < 60 ? `${m} mnt` : `${m / 60} jam`}
                  </button>
                ))}
              </div>

              {konfirmasiGanti && (
                <div className="grid gap-2 rounded-xl border border-amber-400/50 bg-amber-950/60 p-3 text-xs text-amber-100">
                  <p>
                    Ganti pengumuman yang sedang tayang (
                    <strong>{konfirmasiGanti}</strong>)?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void kirimDarurat(true)}
                      className="min-h-10 flex-1 rounded-lg bg-[#C99B45] font-bold text-[#15201B]"
                    >
                      Ya, ganti sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => setKonfirmasiGanti(null)}
                      className="min-h-10 rounded-lg border border-amber-400/50 px-3"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={sedangKirimDarurat || !online}
                className="min-h-12 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {sedangKirimDarurat
                  ? 'Mengirim…'
                  : 'Kirim pengumuman darurat ke TV'}
              </button>
            </form>
          </section>
        )}

        {tab === 'konten' && (
          <TabKontenRemote
            modeGelap={modeGelap}
            online={online}
            masjidId={masjidAktifId}
            onStatus={(st) => {
              setPesanStatus(st)
              if (st.jenis === 'ok') void muatSemua()
            }}
          />
        )}

        {/* TAB 3: AKSI CEPAT & DIAGNOSTIK TV */}
        {tab === 'diagnostik' && (
          <section
            className={cn('grid gap-4 rounded-2xl border p-4', temaKartu)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="size-4 text-[#C99B45]" />
                <h3 className="text-sm font-semibold">
                  Aksi Cepat & Diagnostik TV
                </h3>
              </div>
              <button
                type="button"
                disabled={memuatData}
                onClick={() => {
                  setMemuatData(true)
                  void muatSemua()
                  if (perangkatAktif) void muatRiwayat(perangkatAktif.id)
                }}
                className={cn('text-xs underline', temaRedup)}
              >
                Segarkan
              </button>
            </div>

            <div className="grid gap-2.5">
              <button
                type="button"
                disabled={!perangkatAktif || sedangKirim || !online}
                onClick={() => void kirimPerintah('segarkan_snapshot')}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#185C3E] px-4 text-xs font-bold text-white disabled:opacity-40"
              >
                <RefreshCw className="size-4" />
                Paksa sinkron jadwal & konten TV
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={!perangkatAktif || sedangKirim || !online}
                  onClick={() => void kirimPerintah('muat_ulang')}
                  className={cn(
                    'flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-40',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#0E231A]'
                      : 'border-[#DFE2DA] bg-[#F5F4EE]',
                  )}
                >
                  <RotateCcw className="size-4" />
                  Muat ulang TV
                </button>
                <button
                  type="button"
                  disabled={!perangkatAktif || sedangKirim || !online}
                  onClick={() => void kirimPerintah('cek_update')}
                  className={cn(
                    'flex min-h-12 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-40',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#0E231A]'
                      : 'border-[#DFE2DA] bg-[#F5F4EE]',
                  )}
                >
                  <Download className="size-4" />
                  Cek update APK
                </button>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className={cn('text-xs font-medium', temaRedup)}>
                  Ganti tema layar TV cepat
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TEMA_CEPAT_PWA.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={!perangkatAktif || sedangKirim || !online}
                      onClick={() =>
                        void kirimPerintah('ganti_tema', { tema: t.id })
                      }
                      className={cn(
                        'min-h-10 rounded-lg border px-3 text-xs font-semibold disabled:opacity-40',
                        modeGelap
                          ? 'border-[#274B3B] bg-[#0E231A] hover:border-[#C99B45]'
                          : 'border-[#DFE2DA] bg-[#F5F4EE] hover:border-[#185C3E]',
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {perangkatAktif && (
              <dl
                className={cn(
                  'grid grid-cols-2 gap-2 rounded-xl border p-3 text-xs',
                  modeGelap
                    ? 'border-[#274B3B] bg-[#0E231A]'
                    : 'border-[#DFE2DA] bg-[#F5F4EE]',
                )}
              >
                <div>
                  <dt className={temaRedup}>Versi APK TV</dt>
                  <dd className="font-semibold">
                    {perangkatAktif.versiApp ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className={temaRedup}>Penyimpanan Lokal</dt>
                  <dd className="font-semibold">
                    {statusTv.backendPenyimpanan ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className={temaRedup}>Cache Audio Offline</dt>
                  <dd className="font-semibold">
                    {statusTv.audioOfflineJumlah !== undefined &&
                    statusTv.audioOfflineJumlah !== null
                      ? `${statusTv.audioOfflineJumlah} berkas (${statusTv.audioOfflineMb ?? 0} MB)`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt className={temaRedup}>Sisa Ruang TV</dt>
                  <dd className="font-semibold">
                    {statusTv.bebasDiskMb !== undefined &&
                    statusTv.bebasDiskMb !== null
                      ? `${statusTv.bebasDiskMb} MB`
                      : '—'}
                  </dd>
                </div>
              </dl>
            )}

            {penggunaAwal.adalahAdmin && perangkatAktif && (
              <button
                type="button"
                disabled={!online}
                onClick={() =>
                  void cabutTv(perangkatAktif.id, perangkatAktif.nama)
                }
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-red-400/40 bg-red-950/30 px-3 text-xs font-semibold text-red-300"
              >
                <Trash2 className="size-3.5" />
                Cabut akses {perangkatAktif.nama}
              </button>
            )}

            <div className="grid gap-2">
              <p className={cn('text-xs font-semibold', temaRedup)}>
                Riwayat perintah terakhir
              </p>
              {riwayat.length === 0 ? (
                <p className={cn('text-xs', temaRedup)}>
                  Belum ada riwayat perintah pada perangkat ini.
                </p>
              ) : (
                <ul className="grid gap-1.5">
                  {riwayat.slice(0, 10).map((r) => (
                    <li
                      key={r.id}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3 py-2 text-xs',
                        modeGelap
                          ? 'border-[#274B3B] bg-[#0E231A]'
                          : 'border-[#DFE2DA] bg-[#F5F4EE]',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {LABEL_PERINTAH[r.jenis] ?? r.jenis}
                        </p>
                        <p className={cn('truncate text-[11px]', temaRedup)}>
                          {r.dibuatOlehNama} · {formatJamSingkat(r.dibuatPada)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#274B3B] px-2 py-0.5 text-[11px] font-medium">
                        {r.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Navigasi Bawah Satu Tangan */}
      <nav
        aria-label="Navigasi Remote TV"
        className={cn(
          'fixed inset-x-0 bottom-0 z-20 border-t px-2 py-1.5',
          modeGelap
            ? 'border-[#274B3B] bg-[#132B20]'
            : 'border-[#DFE2DA] bg-white',
        )}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {(
            [
              { id: 'kontrol', label: 'Kontrol', Ikon: Radio },
              { id: 'konten', label: 'Konten', Ikon: Palette },
              { id: 'darurat', label: 'Darurat', Ikon: AlertTriangle },
              { id: 'diagnostik', label: 'Diagnostik', Ikon: Activity },
            ] as const
          ).map(({ id, label, Ikon }) => {
            const aktif = tab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-semibold transition',
                  aktif ? 'bg-[#C99B45]/20 text-[#E8C476]' : temaRedup,
                )}
              >
                <Ikon className="size-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
