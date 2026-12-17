import { useCallback, useEffect, useRef, useState } from 'react'
import {
  cekPembaruanApk,
  masukPengurusBearer,
  normalisasiUrlServer,
  parsePayloadQrPairing,
  type InfoPembaruanApk,
  type JenisPerintahTv,
  type PerangkatLanTerdeteksi,
  type StatusTerakhirTv,
} from '@simasjid/klien-core'
import { adaNativeAndroid, penyimpananRemote, RemoteNative } from './lib/native'
import { TabKontenApk } from './TabKontenApk'

type SesiLokal = {
  serverUrl: string
  token: string
  user: { id: string; name: string; email: string }
}

type PerangkatItem = {
  id: string
  nama: string
  lanSecret?: string
  versiApp: string | null
  statusTerakhir: StatusTerakhirTv
  terakhirTerlihat: string | null
}

const PRESET_DARURAT = [
  {
    label: 'Kendaraan menghalangi',
    judul: 'Mohon Perhatian Pemilik Kendaraan',
    isi: 'Kendaraan mohon segera dipindahkan karena menghalangi akses keluar-masuk masjid.',
  },
  {
    label: 'Jaga ketenangan',
    judul: 'Mohon Menjaga Ketenangan',
    isi: 'Mohon menonaktifkan suara ponsel dan menjaga ketenangan di dalam ruang utama masjid.',
  },
  {
    label: 'Barang tertinggal',
    judul: 'Informasi Barang Tertinggal',
    isi: 'Terdapat barang tertinggal diamankan di sekretariat masjid. Silakan menghubungi pengurus.',
  },
] as const

const PILIHAN_DURASI_DARURAT = [15, 60, 180, 720] as const

const PILIHAN_TEMA_CEPAT = [
  { id: 'zaitun', label: 'Zaitun' },
  { id: 'kobalt', label: 'Kobalt' },
  { id: 'pualam', label: 'Pualam' },
  { id: 'bata', label: 'Bata' },
  { id: 'arang', label: 'Arang' },
  { id: 'raudhah', label: 'Raudhah' },
  { id: 'andalusia', label: 'Andalusia' },
  { id: 'nabawi', label: 'Nabawi' },
  { id: 'fajar', label: 'Fajar' },
  { id: 'qibla', label: 'Qibla' },
] as const

type StatusMasjid = {
  masjid: { nama: string; zonaWaktu: string }
  keadaanLayar: string
  terkunciSalat: boolean
  daruratAktif: { id: number; judul: string; isi: string } | null
  siaranMurottal: {
    judul: string
    qariNama: string | null
    daftar: Array<{ indeks: number; suratNomor: number; suratNama: string }>
  } | null
}

type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue?: string }>>
}

const KUNCI_SESI = 'remote:sesi:v1'

export function App() {
  const [siap, setSiap] = useState(false)
  const [gelap, setGelap] = useState(true)
  const [sesi, setSesi] = useState<SesiLokal | null>(null)
  const [tab, setTab] = useState<
    'kontrol' | 'konten' | 'darurat' | 'diagnostik'
  >('kontrol')

  // Login
  const [serverInput, setServerInput] = useState(__SERVER_BAWAAN__ || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [galat, setGalat] = useState<string | null>(null)
  const [pesan, setPesan] = useState<string | null>(null)
  const [memproses, setMemproses] = useState(false)

  // Data remote
  const [perangkat, setPerangkat] = useState<PerangkatItem[]>([])
  const [perangkatId, setPerangkatId] = useState('')
  const [masjid, setMasjid] = useState<StatusMasjid | null>(null)
  const [daftarMasjid, setDaftarMasjid] = useState<
    Array<{ id: number; nama: string; slug: string }>
  >([])
  const [masjidAktifId, setMasjidAktifId] = useState<number | null>(null)
  const [volumeDraft, setVolumeDraft] = useState<{
    id: string
    nilai: number
  } | null>(null)
  const timerVolRef = useRef<number | null>(null)

  // Pairing, QR scanner, rename TV & Darurat
  const [kode, setKode] = useState('')
  const [namaTv, setNamaTv] = useState('')
  const [bukaPindaiQr, setBukaPindaiQr] = useState(false)
  const [galatQr, setGalatQr] = useState<string | null>(null)
  const videoQrRef = useRef<HTMLVideoElement | null>(null)

  const [ubahNamaId, setUbahNamaId] = useState<string | null>(null)
  const [namaEdit, setNamaEdit] = useState('')
  const [sedangSimpanNama, setSedangSimpanNama] = useState(false)

  const [judulDarurat, setJudulDarurat] = useState('')
  const [isiDarurat, setIsiDarurat] = useState('')
  const [durasiDarurat, setDurasiDarurat] = useState<number>(15)

  // LAN Direct Fase TV-4 (mDNS/NSD discovery di Android APK)
  const [tvLanMap, setTvLanMap] = useState<
    Record<string, PerangkatLanTerdeteksi>
  >({})
  const [sedangPindaiLan, setSedangPindaiLan] = useState(false)

  // Self-update APK
  const [infoUpdate, setInfoUpdate] = useState<InfoPembaruanApk | null>(null)
  const [sedangCekUpdate, setSedangCekUpdate] = useState(false)

  useEffect(() => {
    void (async () => {
      const s = await penyimpananRemote.ambil<SesiLokal>(KUNCI_SESI)
      if (s?.serverUrl && s.token) {
        setSesi(s)
        setServerInput(s.serverUrl)
      }
      setSiap(true)
    })()
  }, [])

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
          setGalatQr(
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
                setKode(parsed.kode)
                if (parsed.serverUrl && !sesi) {
                  setServerInput(parsed.serverUrl)
                }
                setPesan(`QR TV terbaca (kode ${parsed.kode}).`)
                setGalatQr(null)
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
          setGalatQr(
            'Izin kamera ditolak atau kamera tidak tersedia. Masukkan kode 6 huruf secara manual.',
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
  }, [bukaPindaiQr, sesi])

  const authHeaders = useCallback(
    (s: SesiLokal): Record<string, string> => ({
      'Content-Type': 'application/json',
      ...(s.token ? { Authorization: `Bearer ${s.token}` } : {}),
      ...(masjidAktifId ? { 'X-Masjid-Id': String(masjidAktifId) } : {}),
    }),
    [masjidAktifId],
  )

  useEffect(() => {
    if (!sesi) return
    let aktif = true
    void fetch(`${sesi.serverUrl}/api/remote/masjid`, {
      headers: sesi.token ? { Authorization: `Bearer ${sesi.token}` } : {},
      credentials: 'include',
    })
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
    return () => {
      aktif = false
    }
  }, [sesi])

  const muatData = useCallback(
    async (s: SesiLokal) => {
      try {
        const [rDev, rMasjid] = await Promise.all([
          fetch(`${s.serverUrl}/api/remote/perangkat`, {
            headers: authHeaders(s),
            credentials: 'include',
          }),
          fetch(`${s.serverUrl}/api/remote/status-masjid`, {
            headers: authHeaders(s),
            credentials: 'include',
          }),
        ])
        if (rDev.status === 401 || rDev.status === 403) {
          const err = (await rDev.json().catch(() => ({}))) as {
            error?: string
          }
          setGalat(
            err.error ?? 'Akses Remote khusus untuk peran Admin atau Editor.',
          )
          return
        }
        if (rDev.ok) {
          const d = (await rDev.json()) as { perangkat: PerangkatItem[] }
          setPerangkat(d.perangkat)
          setPerangkatId((prev) =>
            prev && d.perangkat.some((p) => p.id === prev)
              ? prev
              : (d.perangkat[0]?.id ?? ''),
          )
        }
        if (rMasjid.ok) {
          setMasjid((await rMasjid.json()) as StatusMasjid)
        }
      } catch {
        // Offline sementara
      }
    },
    [authHeaders],
  )

  useEffect(() => {
    if (!sesi) return
    const s = sesi
    const t0 = window.setTimeout(() => void muatData(s), 0)
    const id = window.setInterval(() => void muatData(s), 5000)
    return () => {
      window.clearTimeout(t0)
      window.clearInterval(id)
    }
  }, [sesi, muatData])

  useEffect(() => {
    if (!sesi || !perangkatId) return
    const s = sesi
    const ping = () =>
      void fetch(`${s.serverUrl}/api/remote/sesi`, {
        method: 'POST',
        headers: authHeaders(s),
        credentials: 'include',
        body: JSON.stringify({ perangkatId }),
      }).catch(() => undefined)
    ping()
    const id = window.setInterval(ping, 120_000)
    return () => window.clearInterval(id)
  }, [sesi, perangkatId, authHeaders])

  const perangkatAktif = perangkat.find((p) => p.id === perangkatId) ?? null
  const tvLanAktif = perangkatAktif
    ? (tvLanMap[perangkatAktif.id] ?? null)
    : null
  const volume =
    volumeDraft && volumeDraft.id === perangkatAktif?.id
      ? volumeDraft.nilai
      : (perangkatAktif?.statusTerakhir.volume ?? 70)
  const terkunci = masjid?.terkunciSalat ?? false

  const pindaiTvLan = useCallback(async () => {
    if (!adaNativeAndroid()) return
    setSedangPindaiLan(true)
    try {
      const res = await RemoteNative.temukanTvLan({ durasiMs: 2200 })
      const next: Record<string, PerangkatLanTerdeteksi> = {}
      for (const item of res.perangkat ?? []) {
        next[item.deviceId] = item
      }
      setTvLanMap(next)
    } catch {
      // Abaikan bila Wi-Fi / NSD tidak tersedia
    } finally {
      setSedangPindaiLan(false)
    }
  }, [])

  useEffect(() => {
    if (!sesi || !adaNativeAndroid()) return
    void pindaiTvLan()
  }, [sesi, pindaiTvLan])

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault()
    const url = normalisasiUrlServer(serverInput)
    if (!url) {
      setGalat('Masukkan URL server SiMasjid yang valid.')
      return
    }
    setMemproses(true)
    setGalat(null)
    try {
      const hasil = await masukPengurusBearer(url, email, password)
      const baru: SesiLokal = {
        serverUrl: url,
        token: hasil.token,
        user: hasil.user,
      }
      await penyimpananRemote.simpan(KUNCI_SESI, baru)
      setSesi(baru)
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Gagal masuk.')
    } finally {
      setMemproses(false)
    }
  }

  async function keluar() {
    await penyimpananRemote.hapus(KUNCI_SESI)
    setSesi(null)
    setPerangkat([])
    setMasjid(null)
  }

  async function kirimPerintah(
    jenis: JenisPerintahTv,
    payload: Record<string, unknown> = {},
  ) {
    if (!sesi || !perangkatId) return
    setPesan('Mengirim perintah ke TV…')
    setGalat(null)

    // Jalur akselerasi Fase TV-4: LAN Direct (HMAC-SHA256) bila satu Wi-Fi di Android APK
    if (
      adaNativeAndroid() &&
      tvLanAktif &&
      perangkatAktif?.lanSecret &&
      jenis !== 'ganti_tema'
    ) {
      try {
        const lanRes = await RemoteNative.kirimPerintahLan({
          host: tvLanAktif.host,
          port: tvLanAktif.port,
          lanSecret: perangkatAktif.lanSecret,
          jenis,
          payload,
        })
        if (lanRes.ok) {
          setPesan(`Diterima TV via LAN Direct (${lanRes.latensiMs} ms).`)
          void muatData(sesi)
          return
        }
      } catch {
        // Fallback mulus ke Cloud Two-Step Signal
      }
    }

    try {
      const res = await fetch(`${sesi.serverUrl}/api/remote/perintah`, {
        method: 'POST',
        headers: authHeaders(sesi),
        credentials: 'include',
        body: JSON.stringify({ perangkatId, jenis, payload }),
      })
      const d = (await res.json()) as {
        ok?: boolean
        pesan?: string
        error?: string
      }
      if (!res.ok || d.ok === false) {
        setGalat(d.pesan ?? d.error ?? 'Perintah gagal dikirim.')
        setPesan(null)
        return
      }
      setPesan('Perintah terkirim ke TV.')
      void muatData(sesi)
    } catch {
      setGalat('Koneksi terputus saat mengirim perintah.')
      setPesan(null)
    }
  }

  function ubahVolume(v: number) {
    if (!perangkatAktif) return
    const nilai = Math.max(0, Math.min(100, Math.round(v)))
    setVolumeDraft({ id: perangkatAktif.id, nilai })
    if (timerVolRef.current !== null) window.clearTimeout(timerVolRef.current)
    timerVolRef.current = window.setTimeout(() => {
      void kirimPerintah('atur_volume', { volume: nilai })
    }, 250)
  }

  async function pasangkan(e: React.FormEvent) {
    e.preventDefault()
    if (!sesi) return
    setGalat(null)
    const res = await fetch(
      `${sesi.serverUrl}/api/remote/perangkat/pasangkan`,
      {
        method: 'POST',
        headers: authHeaders(sesi),
        credentials: 'include',
        body: JSON.stringify({
          kode: kode.trim().toUpperCase(),
          nama: namaTv.trim(),
        }),
      },
    )
    const d = (await res.json()) as {
      perangkatId?: string
      nama?: string
      error?: string
    }
    if (!res.ok) {
      setGalat(d.error ?? 'Pairing gagal.')
      return
    }
    setKode('')
    setNamaTv('')
    setBukaPindaiQr(false)
    if (d.perangkatId) setPerangkatId(d.perangkatId)
    setPesan(`TV "${d.nama}" berhasil dipasangkan.`)
    void muatData(sesi)
  }

  async function simpanNamaPerangkat(e: React.FormEvent) {
    e.preventDefault()
    if (!sesi || !ubahNamaId) return
    const namaBaru = namaEdit.trim()
    if (!namaBaru) return
    setSedangSimpanNama(true)
    setGalat(null)
    try {
      const res = await fetch(
        `${sesi.serverUrl}/api/remote/perangkat/${ubahNamaId}`,
        {
          method: 'PATCH',
          headers: authHeaders(sesi),
          credentials: 'include',
          body: JSON.stringify({ nama: namaBaru }),
        },
      )
      const d = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setGalat(d.error ?? 'Gagal mengganti nama TV.')
        return
      }
      setUbahNamaId(null)
      setNamaEdit('')
      setPesan(`Nama TV diubah menjadi "${namaBaru}".`)
      void muatData(sesi)
    } catch {
      setGalat('Gagal menghubungi server.')
    } finally {
      setSedangSimpanNama(false)
    }
  }

  async function periksaUpdateApk() {
    setSedangCekUpdate(true)
    setGalat(null)
    try {
      const hasil = await cekPembaruanApk({
        aplikasi: 'remote',
        lingkungan: __LINGKUNGAN__,
        versiSekarang: __VERSI_APP__,
        paksa: true,
        cache: penyimpananRemote,
      })
      setInfoUpdate(hasil)
      setPesan(
        hasil.tersedia && hasil.versiTerbaru
          ? `Tersedia SiMasjid Remote v${hasil.versiTerbaru}.`
          : `Aplikasi sudah versi terbaru (v${__VERSI_APP__}).`,
      )
    } catch (err) {
      setGalat(
        err instanceof Error ? err.message : 'Gagal memeriksa pembaruan APK.',
      )
    } finally {
      setSedangCekUpdate(false)
    }
  }

  async function kirimDarurat(e: React.FormEvent) {
    e.preventDefault()
    if (!sesi) return
    const res = await fetch(`${sesi.serverUrl}/api/remote/darurat`, {
      method: 'POST',
      headers: authHeaders(sesi),
      credentials: 'include',
      body: JSON.stringify({
        judul: judulDarurat.trim(),
        isi: isiDarurat.trim(),
        durasiMenit: durasiDarurat,
        gantiAktif: true,
      }),
    })
    if (res.ok) {
      setJudulDarurat('')
      setIsiDarurat('')
      setPesan('Pengumuman darurat tayang di TV.')
      void muatData(sesi)
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string }
      setGalat(d.error ?? 'Gagal mengirim darurat.')
    }
  }

  async function hentikanDarurat(id: number) {
    if (!sesi) return
    await fetch(`${sesi.serverUrl}/api/remote/darurat/hentikan`, {
      method: 'POST',
      headers: authHeaders(sesi),
      credentials: 'include',
      body: JSON.stringify({ id }),
    })
    setPesan('Pengumuman darurat dihentikan.')
    void muatData(sesi)
  }

  if (!siap) return <div className="r-wrap">Memuat SiMasjid Remote…</div>

  if (!sesi) {
    return (
      <div className={gelap ? '' : 'r-light'} style={{ minHeight: '100vh' }}>
        <div className="r-wrap" style={{ paddingTop: 48 }}>
          <form onSubmit={submitLogin} className="r-card">
            <h1 style={{ margin: 0, fontSize: 22 }}>SiMasjid Remote</h1>
            <p className="r-muted" style={{ margin: 0 }}>
              v{__VERSI_APP__} · Khusus Admin & Editor masjid
            </p>
            {galat && (
              <div style={{ color: '#FCA5A5', fontSize: 13 }}>{galat}</div>
            )}
            <input
              type="url"
              required
              placeholder="URL Server (https://masjid.vercel.app)"
              value={serverInput}
              onChange={(e) => setServerInput(e.target.value)}
              className="r-input"
            />
            <input
              type="email"
              required
              placeholder="Email pengurus"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="r-input"
            />
            <input
              type="password"
              required
              placeholder="Kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="r-input"
            />
            <button
              type="submit"
              disabled={memproses}
              className="r-btn r-btn-accent"
            >
              {memproses ? 'Memproses…' : 'Masuk ke Remote'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className={gelap ? '' : 'r-light'} style={{ minHeight: '100vh' }}>
      <div className="r-wrap">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 18 }}>
              {masjid?.masjid.nama ?? 'SiMasjid Remote'}
            </h1>
            <div className="r-muted">{sesi.user.email}</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="r-btn r-btn-ghost"
              onClick={() => setGelap((v) => !v)}
            >
              {gelap ? 'Terang' : 'Gelap'}
            </button>
            <button
              type="button"
              className="r-btn r-btn-ghost"
              onClick={() => void keluar()}
            >
              Keluar
            </button>
          </div>
        </div>

        {galat && (
          <div className="r-card" style={{ borderColor: '#ef4444' }}>
            {galat}
          </div>
        )}
        {pesan && (
          <div className="r-card" style={{ borderColor: '#c99b45' }}>
            {pesan}
          </div>
        )}

        {daftarMasjid.length > 1 && (
          <div className="r-card">
            <label style={{ fontSize: 12 }} className="r-muted">
              Masjid aktif ({daftarMasjid.length})
            </label>
            <select
              value={masjidAktifId ?? daftarMasjid[0]?.id ?? ''}
              onChange={(e) => {
                setMasjidAktifId(Number(e.target.value))
                setPerangkatId('')
                setPesan('Berpindah masjid aktif…')
              }}
              className="r-input"
            >
              {daftarMasjid.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nama}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="r-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <strong>
              Perangkat TV
              {tvLanAktif ? (
                <span
                  style={{
                    marginLeft: 8,
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    background: '#185C3E',
                    color: '#E8C476',
                  }}
                >
                  LAN Direct
                </span>
              ) : null}
            </strong>
            {perangkatAktif && ubahNamaId !== perangkatAktif.id && (
              <button
                type="button"
                className="r-btn r-btn-ghost"
                style={{ minHeight: 36, padding: '6px 10px', fontSize: 12 }}
                onClick={() => {
                  setUbahNamaId(perangkatAktif.id)
                  setNamaEdit(perangkatAktif.nama)
                }}
              >
                Ubah nama
              </button>
            )}
          </div>
          {perangkat.length > 0 && (
            <select
              value={perangkatId}
              onChange={(e) => {
                setPerangkatId(e.target.value)
                setUbahNamaId(null)
              }}
              className="r-input"
            >
              {perangkat.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          )}

          {ubahNamaId && (
            <form
              onSubmit={simpanNamaPerangkat}
              style={{ display: 'flex', gap: 8 }}
            >
              <input
                maxLength={60}
                required
                placeholder="Nama baru TV"
                value={namaEdit}
                onChange={(e) => setNamaEdit(e.target.value)}
                className="r-input"
                style={{ flex: 1 }}
              />
              <button
                type="submit"
                disabled={sedangSimpanNama}
                className="r-btn r-btn-accent"
              >
                Simpan
              </button>
              <button
                type="button"
                className="r-btn r-btn-ghost"
                onClick={() => setUbahNamaId(null)}
              >
                Batal
              </button>
            </form>
          )}

          <form onSubmit={pasangkan} style={{ display: 'grid', gap: 8 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
              }}
            >
              <input
                maxLength={6}
                required
                placeholder="Kode TV (6 huruf)"
                value={kode}
                onChange={(e) => setKode(e.target.value.toUpperCase())}
                className="r-input"
              />
              <input
                maxLength={60}
                required
                placeholder="Nama TV"
                value={namaTv}
                onChange={(e) => setNamaTv(e.target.value)}
                className="r-input"
              />
            </div>

            {bukaPindaiQr && (
              <div
                style={{
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '1px solid #274B3B',
                  background: '#000',
                }}
              >
                <video
                  ref={videoQrRef}
                  playsInline
                  muted
                  style={{ width: '100%', maxHeight: 220, objectFit: 'cover' }}
                />
                {galatQr && (
                  <p style={{ margin: 8, fontSize: 12, color: '#FCA5A5' }}>
                    {galatQr}
                  </p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="r-btn r-btn-ghost"
                onClick={() => {
                  setGalatQr(null)
                  setBukaPindaiQr((v) => !v)
                }}
              >
                {bukaPindaiQr ? 'Tutup Kamera' : 'Pindai QR TV'}
              </button>
              <button type="submit" className="r-btn" style={{ flex: 1 }}>
                Hubungkan TV Baru
              </button>
            </div>
          </form>
        </div>

        {terkunci && (
          <div className="r-card" style={{ borderColor: '#c99b45' }}>
            <strong>Terkunci otomatis ({masjid?.keadaanLayar})</strong>
            <span className="r-muted">
              Kontrol media dinonaktifkan menjelang/selama waktu salat.
            </span>
          </div>
        )}

        {tab === 'kontrol' && (
          <div className="r-card">
            <strong>
              {perangkatAktif?.statusTerakhir.suratNama ??
                masjid?.siaranMurottal?.judul ??
                'Kontrol Murottal & Volume'}
              {perangkatAktif?.statusTerakhir.ayatNomor
                ? ` · Ayat ${perangkatAktif.statusTerakhir.ayatNomor}${
                    perangkatAktif.statusTerakhir.ayatTotal
                      ? `/${perangkatAktif.statusTerakhir.ayatTotal}`
                      : ''
                  }`
                : ''}
            </strong>
            {perangkatAktif?.statusTerakhir.qariNama && (
              <div className="r-muted">
                Qari: {perangkatAktif.statusTerakhir.qariNama}
                {perangkatAktif.statusTerakhir.statusMurottal
                  ? ` · ${perangkatAktif.statusTerakhir.statusMurottal}`
                  : ''}
              </div>
            )}
            <div className="r-row">
              <button
                type="button"
                disabled={!perangkatId || terkunci}
                onClick={() => void kirimPerintah('sebelumnya')}
                className="r-btn r-btn-ghost"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={!perangkatId || terkunci}
                onClick={() => void kirimPerintah('putar_jeda')}
                className="r-btn r-btn-accent"
              >
                Putar / Jeda
              </button>
              <button
                type="button"
                disabled={!perangkatId || terkunci}
                onClick={() => void kirimPerintah('berikutnya')}
                className="r-btn r-btn-ghost"
              >
                Berikutnya
              </button>
            </div>
            <div>
              <div className="r-muted">Volume TV: {volume}%</div>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                disabled={!perangkatId || terkunci}
                onChange={(e) => ubahVolume(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#c99b45' }}
              />
            </div>
            <button
              type="button"
              disabled={!perangkatId || terkunci}
              onClick={() =>
                void kirimPerintah('bisu', {
                  bisu: !(perangkatAktif?.statusTerakhir.bisu ?? false),
                })
              }
              className="r-btn r-btn-ghost"
            >
              {perangkatAktif?.statusTerakhir.bisu
                ? 'Bunyikan TV'
                : 'Bisukan TV'}
            </button>
          </div>
        )}

        {tab === 'konten' && (
          <TabKontenApk
            serverUrl={sesi.serverUrl}
            token={sesi.token}
            masjidId={masjidAktifId}
            onPesan={(m) => {
              setPesan(m)
              setGalat(null)
            }}
            onGalat={(e) => {
              setGalat(e)
              setPesan(null)
            }}
            onSegarkan={() => void muatData(sesi)}
          />
        )}

        {tab === 'darurat' && (
          <div className="r-card">
            <strong>Pengumuman Darurat Cepat</strong>
            {masjid?.daruratAktif && (
              <button
                type="button"
                onClick={() => void hentikanDarurat(masjid.daruratAktif!.id)}
                className="r-btn r-btn-danger"
              >
                Hentikan: {masjid.daruratAktif.judul}
              </button>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {PRESET_DARURAT.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="r-btn r-btn-ghost"
                  style={{ minHeight: 36, padding: '6px 10px', fontSize: 12 }}
                  onClick={() => {
                    setJudulDarurat(preset.judul)
                    setIsiDarurat(preset.isi)
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <form onSubmit={kirimDarurat} style={{ display: 'grid', gap: 8 }}>
              <input
                required
                maxLength={80}
                placeholder="Judul darurat"
                value={judulDarurat}
                onChange={(e) => setJudulDarurat(e.target.value)}
                className="r-input"
              />
              <textarea
                required
                maxLength={200}
                rows={3}
                placeholder="Isi pengumuman (maks 200 karakter)"
                value={isiDarurat}
                onChange={(e) => setIsiDarurat(e.target.value)}
                className="r-input"
                style={{ padding: 12 }}
              />
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {PILIHAN_DURASI_DARURAT.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`r-btn ${durasiDarurat === m ? 'r-btn-accent' : 'r-btn-ghost'}`}
                    style={{
                      minHeight: 36,
                      padding: '6px 10px',
                      fontSize: 12,
                      flex: 1,
                    }}
                    onClick={() => setDurasiDarurat(m)}
                  >
                    {m < 60 ? `${m} mnt` : `${m / 60} jam`}
                  </button>
                ))}
              </div>
              <button type="submit" className="r-btn r-btn-danger">
                Kirim Pengumuman Darurat (
                {durasiDarurat < 60
                  ? `${durasiDarurat} mnt`
                  : `${durasiDarurat / 60} jam`}
                )
              </button>
            </form>
          </div>
        )}

        {tab === 'diagnostik' && (
          <div className="r-card">
            <strong>Aksi Cepat & Diagnostik</strong>
            <button
              type="button"
              disabled={!perangkatId}
              onClick={() => void kirimPerintah('segarkan_snapshot')}
              className="r-btn"
            >
              Paksa Sinkron Jadwal & Konten
            </button>
            <button
              type="button"
              disabled={!perangkatId}
              onClick={() => void kirimPerintah('muat_ulang')}
              className="r-btn r-btn-ghost"
            >
              Muat Ulang Layar TV
            </button>
            <button
              type="button"
              disabled={!perangkatId}
              onClick={() => void kirimPerintah('cek_update')}
              className="r-btn r-btn-ghost"
            >
              Cek Pembaruan APK TV
            </button>
            <div>
              <div className="r-muted" style={{ marginBottom: 6 }}>
                Ganti Tema Layar TV Cepat
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {PILIHAN_TEMA_CEPAT.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!perangkatId}
                    onClick={() =>
                      void kirimPerintah('ganti_tema', { tema: t.id })
                    }
                    className="r-btn r-btn-ghost"
                    style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            {adaNativeAndroid() && (
              <button
                type="button"
                disabled={sedangPindaiLan}
                onClick={() => void pindaiTvLan()}
                className="r-btn r-btn-ghost"
              >
                {sedangPindaiLan
                  ? 'Memindai TV di Wi-Fi lokal…'
                  : tvLanAktif
                    ? `LAN Direct Terhubung (${tvLanAktif.host}:${tvLanAktif.port})`
                    : 'Pindai TV LAN Direct (Wi-Fi Lokal)'}
              </button>
            )}
            <button
              type="button"
              disabled={sedangCekUpdate}
              onClick={() => void periksaUpdateApk()}
              className="r-btn r-btn-ghost"
            >
              {sedangCekUpdate
                ? 'Memeriksa Pembaruan Remote…'
                : `Cek Pembaruan Remote (v${__VERSI_APP__})`}
            </button>
            {infoUpdate?.tersedia && infoUpdate.urlApk && (
              <button
                type="button"
                className="r-btn r-btn-accent"
                onClick={() => {
                  if (adaNativeAndroid()) {
                    void RemoteNative.pasangApk({ url: infoUpdate.urlApk! })
                  } else {
                    window.open(infoUpdate.urlApk!, '_blank', 'noopener')
                  }
                }}
              >
                Pasang Remote v{infoUpdate.versiTerbaru}
              </button>
            )}
            {perangkatAktif && (
              <div className="r-muted">
                APK TV: {perangkatAktif.versiApp ?? '—'} · Storage:{' '}
                {perangkatAktif.statusTerakhir.backendPenyimpanan ?? '—'} ·
                Audio offline:{' '}
                {perangkatAktif.statusTerakhir.audioOfflineJumlah ?? 0} berkas (
                {perangkatAktif.statusTerakhir.audioOfflineMb ?? 0} MB)
              </div>
            )}
          </div>
        )}
      </div>

      <nav className="r-nav">
        <div
          style={{
            maxWidth: 520,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 6,
          }}
        >
          <button
            type="button"
            className={`r-btn ${tab === 'kontrol' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            style={{ padding: '8px 4px', fontSize: 12 }}
            onClick={() => setTab('kontrol')}
          >
            Kontrol
          </button>
          <button
            type="button"
            className={`r-btn ${tab === 'konten' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            style={{ padding: '8px 4px', fontSize: 12 }}
            onClick={() => setTab('konten')}
          >
            Konten
          </button>
          <button
            type="button"
            className={`r-btn ${tab === 'darurat' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            style={{ padding: '8px 4px', fontSize: 12 }}
            onClick={() => setTab('darurat')}
          >
            Darurat
          </button>
          <button
            type="button"
            className={`r-btn ${tab === 'diagnostik' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            style={{ padding: '8px 4px', fontSize: 12 }}
            onClick={() => setTab('diagnostik')}
          >
            Diagnostik
          </button>
        </div>
      </nav>
    </div>
  )
}
