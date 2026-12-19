import QRCode from 'qrcode'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ambilPerintahTv,
  ambilSinyalTv,
  buatPayloadQrPairing,
  cekPembaruanApk,
  cekStatusPairing,
  ekstrakUrlMediaOffline,
  hitungIntervalSinyalMs,
  hitungRingkasanOfflineTv,
  kirimAckTv,
  mulaiPairing,
  normalisasiUrlServer,
  type InfoPembaruanApk,
  type PerintahTvItem,
  type SnapshotMediaMinimal,
  type SnapshotTvOffline,
  type StatusTerakhirTv,
} from '@simasjid/klien-core'
import {
  adaNativeAndroid,
  penyimpananTv,
  TvNative,
  type InfoMediaLokal,
} from './lib/native'

type KonfigTv = {
  serverUrl: string
  deviceId: string
  deviceToken: string
  nama: string
  masjidSlug?: string
  lanSecret?: string
}

const KUNCI_KONFIG = 'tv:konfig:v1'
const KUNCI_SNAPSHOT = 'tv:snapshot:v1'
const KUNCI_PIN_MENU = 'tv:pin_menu:v1'
const MODE_TERKUNCI_SALAT = new Set(['menjelang', 'iqamah', 'salat', 'jumat'])
const PERINTAH_MEDIA_LAN = new Set([
  'putar_jeda',
  'berikutnya',
  'sebelumnya',
  'lompat_surat',
  'bisu',
  'atur_volume',
])

export function App() {
  const [siap, setSiap] = useState(false)
  const [konfig, setKonfig] = useState<KonfigTv | null>(null)
  const [snapshotLokal, setSnapshotLokal] = useState<SnapshotTvOffline | null>(
    null,
  )
  const [inputServer, setInputServer] = useState(__SERVER_BAWAAN__ || '')
  const [galatSetup, setGalatSetup] = useState<string | null>(null)

  // State pairing aktif + QR SVG
  const [pairing, setPairing] = useState<{
    serverUrl: string
    kode: string
    secretPolling: string
    kadaluwarsaPada: string
  } | null>(null)
  const [qrSvg, setQrSvg] = useState<string | null>(null)
  const [sedangMulaiPairing, setSedangMulaiPairing] = useState(false)

  // Status koneksi & fallback offline cold-boot
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const [iframeSiap, setIframeSiap] = useState(false)
  const [iframeGagal, setIframeGagal] = useState(false)
  const [pesanLayarDiterima, setPesanLayarDiterima] = useState(false)
  const [iframeTerblokir, setIframeTerblokir] = useState(false)
  const [jamOfflineMs, setJamOfflineMs] = useState(() => Date.now())

  // Menu Pengurus tersembunyi (D-Pad `Menu` atau tekan `OK` 5x dalam 3 detik) + PIN opsional
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  const [pinTersimpan, setPinTersimpan] = useState<string | null>(null)
  const [pinDialogTerbuka, setPinDialogTerbuka] = useState(false)
  const [inputPinMasuk, setInputPinMasuk] = useState('')
  const [galatPin, setGalatPin] = useState<string | null>(null)
  const [inputPinBaru, setInputPinBaru] = useState('')
  const [lanPortAktif, setLanPortAktif] = useState<number | null>(null)
  const [autostart, setAutostart] = useState(true)
  const [infoMedia, setInfoMedia] = useState<InfoMediaLokal | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [statusMenu, setStatusMenu] = useState<string | null>(null)
  const [infoUpdate, setInfoUpdate] = useState<InfoPembaruanApk | null>(null)
  const [sedangCekUpdate, setSedangCekUpdate] = useState(false)

  const etagSinyalRef = useRef<string | null>(null)
  const versiSinyalRef = useRef<number>(-1)
  const perintahTerakhirIdRef = useRef<number>(0)
  const sesiAktifSampaiRef = useRef<number | null>(null)
  const ketukOkRef = useRef<number[]>([])
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const telemetriLayarRef = useRef<Partial<StatusTerakhirTv>>({})
  const terakhirKirimTelemetriRef = useRef<number>(0)

  // Pantau status jaringan perangkat
  useEffect(() => {
    const onOnline = () => {
      setOnline(true)
      setIframeGagal(false)
      setReloadNonce((n) => n + 1)
    }
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  // Muat konfigurasi & snapshot lokal dari SQLite Native / IndexedDB + aktifkan keep-screen-on
  useEffect(() => {
    let aktif = true
    async function inisialisasi() {
      if (adaNativeAndroid()) {
        await TvNative.aturTetapMenyala({ aktif: true }).catch(() => undefined)
        const auto = await TvNative.ambilAutostart().catch(() => ({
          aktif: true,
        }))
        if (aktif) setAutostart(auto.aktif)
      }
      const [tersimpan, snap, pinLokal] = await Promise.all([
        penyimpananTv.ambil<KonfigTv>(KUNCI_KONFIG),
        penyimpananTv.ambil<SnapshotTvOffline>(KUNCI_SNAPSHOT),
        penyimpananTv.ambil<string>(KUNCI_PIN_MENU),
      ])
      if (aktif && snap) setSnapshotLokal(snap)
      if (aktif && typeof pinLokal === 'string' && /^\d{4,6}$/.test(pinLokal)) {
        setPinTersimpan(pinLokal)
      }
      if (aktif && tersimpan?.serverUrl && tersimpan.deviceToken) {
        setKonfig(tersimpan)
        setInputServer(tersimpan.serverUrl)
      }
      if (aktif) setSiap(true)
    }
    void inisialisasi()
    return () => {
      aktif = false
    }
  }, [])

  // Buat SVG QR Code saat kode pairing aktif
  useEffect(() => {
    if (!pairing) {
      setQrSvg(null)
      return
    }
    let aktif = true
    const payload = buatPayloadQrPairing(pairing.serverUrl, pairing.kode)
    void QRCode.toString(payload, {
      type: 'svg',
      margin: 2,
      width: 220,
      color: { dark: '#0E231A', light: '#F6F4EC' },
    })
      .then((svg) => {
        if (aktif) setQrSvg(svg)
      })
      .catch(() => {
        if (aktif) setQrSvg(null)
      })
    return () => {
      aktif = false
    }
  }, [pairing])

  // Aktifkan mode cadangan offline bila cold-boot tanpa internet & iframe belum termuat
  const tampilFallbackOffline =
    Boolean(konfig) &&
    Boolean(snapshotLokal) &&
    ((!online && !iframeSiap) || iframeGagal)

  useEffect(() => {
    if (!konfig || online || iframeSiap) return
    const id = window.setTimeout(() => setIframeGagal(true), 4000)
    return () => window.clearTimeout(id)
  }, [konfig, online, iframeSiap, reloadNonce])

  // Watchdog: deteksi bila iframe terblokir (mis. X-Frame-Options: SAMEORIGIN /
  // net::ERR_BLOCKED_BY_RESPONSE) atau halaman /tv tidak mengirim telemetri `simasjid-tv-layar`.
  useEffect(() => {
    setPesanLayarDiterima(false)
    setIframeTerblokir(false)
  }, [konfig, reloadNonce])

  useEffect(() => {
    if (!konfig || !online || tampilFallbackOffline || pesanLayarDiterima) {
      return
    }
    const id = window.setTimeout(() => setIframeTerblokir(true), 12_000)
    return () => window.clearTimeout(id)
  }, [konfig, online, tampilFallbackOffline, pesanLayarDiterima, reloadNonce])

  useEffect(() => {
    if (!tampilFallbackOffline) return
    const id = window.setInterval(() => setJamOfflineMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [tampilFallbackOffline])

  const bukaAtauTutupMenu = useCallback(() => {
    if (menuTerbuka) {
      setMenuTerbuka(false)
      return
    }
    if (pinTersimpan) {
      setInputPinMasuk('')
      setGalatPin(null)
      setPinDialogTerbuka(true)
    } else {
      setMenuTerbuka(true)
    }
  }, [menuTerbuka, pinTersimpan])

  // Pintasan rahasia remote TV: tombol MENU atau OK 5x dalam 3 detik
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'ContextMenu' || e.key === 'Menu' || e.key === 'F2') {
        e.preventDefault()
        bukaAtauTutupMenu()
        return
      }
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') {
        if (pinDialogTerbuka) {
          e.preventDefault()
          setPinDialogTerbuka(false)
          return
        }
        if (menuTerbuka) {
          e.preventDefault()
          setMenuTerbuka(false)
        }
        return
      }
      if (e.key === 'Enter' && konfig && !menuTerbuka && !pinDialogTerbuka) {
        const now = Date.now()
        ketukOkRef.current = [...ketukOkRef.current, now].filter(
          (t) => now - t <= 3000,
        )
        if (ketukOkRef.current.length >= 5) {
          ketukOkRef.current = []
          bukaAtauTutupMenu()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [konfig, menuTerbuka, pinDialogTerbuka, bukaAtauTutupMenu])

  // Polling status pairing saat layar kode tampil
  useEffect(() => {
    if (!pairing) return
    let aktif = true
    const id = window.setInterval(async () => {
      try {
        const res = await cekStatusPairing(
          pairing.serverUrl,
          pairing.kode,
          pairing.secretPolling,
        )
        if (!aktif) return
        if (res.status === 'terhubung') {
          const baru: KonfigTv = {
            serverUrl: pairing.serverUrl,
            deviceId: res.deviceId,
            deviceToken: res.deviceToken,
            nama: res.nama,
            ...(res.masjidSlug ? { masjidSlug: res.masjidSlug } : {}),
            ...(res.lanSecret ? { lanSecret: res.lanSecret } : {}),
          }
          await penyimpananTv.simpan(KUNCI_KONFIG, baru)
          if (adaNativeAndroid()) {
            await TvNative.aturAutostart({ aktif: true }).catch(() => undefined)
          }
          setPairing(null)
          setKonfig(baru)
        } else if (res.status === 'kedaluwarsa') {
          setGalatSetup('Kode pairing kedaluwarsa. Buat kode baru.')
          setPairing(null)
        }
      } catch {
        // Coba lagi di tick berikutnya
      }
    }, 3000)

    return () => {
      aktif = false
      window.clearInterval(id)
    }
  }, [pairing])

  // Terima telemetri langsung dari iframe /tv (`simasjid-tv-layar`) dan laporkan ke server
  useEffect(() => {
    if (!konfig) return
    const cfg = konfig
    function onPesan(e: MessageEvent) {
      const data = e.data as {
        sumber?: string
        status?: Partial<StatusTerakhirTv>
      } | null
      if (!data || data.sumber !== 'simasjid-tv-layar' || !data.status) return

      setPesanLayarDiterima(true)
      setIframeTerblokir(false)
      const sebelum = telemetriLayarRef.current
      const baru = data.status
      const perubahanPenting =
        sebelum.modeLayar !== baru.modeLayar ||
        sebelum.statusMurottal !== baru.statusMurottal ||
        sebelum.suratNomor !== baru.suratNomor ||
        sebelum.indeksPlaylist !== baru.indeksPlaylist ||
        sebelum.bisu !== baru.bisu

      telemetriLayarRef.current = { ...sebelum, ...baru }

      const now = Date.now()
      const sesiAktif =
        sesiAktifSampaiRef.current !== null && sesiAktifSampaiRef.current > now
      const jedaMin = perubahanPenting ? 2_000 : sesiAktif ? 5_000 : 30_000
      if (now - terakhirKirimTelemetriRef.current < jedaMin) return
      terakhirKirimTelemetriRef.current = now

      void kirimAckTv(cfg.serverUrl, cfg.deviceToken, {
        versiApp: __VERSI_APP__,
        statusTerakhir: {
          backendPenyimpanan: penyimpananTv.status.backend,
          ...telemetriLayarRef.current,
        },
      }).catch(() => undefined)
    }

    window.addEventListener('message', onPesan)
    return () => window.removeEventListener('message', onPesan)
  }, [konfig])

  // Prefetch snapshot + media murottal 7 hari bebas CORS lewat TvNativePlugin.unduhMedia
  const sinkronMediaOffline = useCallback(async (cfg: KonfigTv) => {
    try {
      const urlApi = cfg.masjidSlug
        ? `${cfg.serverUrl}/api/tv?masjid=${encodeURIComponent(cfg.masjidSlug)}`
        : `${cfg.serverUrl}/api/tv`
      const res = await fetch(urlApi, { cache: 'no-cache' })
      if (!res.ok) return
      const snapshot = (await res.json()) as SnapshotMediaMinimal &
        SnapshotTvOffline
      await penyimpananTv.simpan(KUNCI_SNAPSHOT, snapshot)
      setSnapshotLokal(snapshot)

      if (adaNativeAndroid()) {
        const urls = ekstrakUrlMediaOffline(snapshot, cfg.serverUrl)
        for (const url of urls) {
          await TvNative.unduhMedia({ url }).catch(() => undefined)
        }
        const info = await TvNative.infoMedia().catch(() => null)
        if (info) setInfoMedia(info)
      }
    } catch {
      // Pertahankan cache SQLite + media lokal
    }
  }, [])

  const periksaUpdateApk = useCallback(async (paksa: boolean = true) => {
    setSedangCekUpdate(true)
    setStatusMenu('Memeriksa pembaruan APK di GitHub Releases…')
    try {
      const hasil = await cekPembaruanApk({
        aplikasi: 'tv',
        lingkungan: __LINGKUNGAN__,
        versiSekarang: __VERSI_APP__,
        paksa,
        cache: penyimpananTv,
      })
      setInfoUpdate(hasil)
      if (hasil.tersedia && hasil.versiTerbaru) {
        setStatusMenu(
          `Pembaruan tersedia: v${hasil.versiTerbaru} (terpasang v${__VERSI_APP__}).`,
        )
      } else {
        setStatusMenu(`Aplikasi sudah versi terbaru (v${__VERSI_APP__}).`)
      }
      return hasil
    } catch (err) {
      setStatusMenu(
        err instanceof Error ? err.message : 'Gagal memeriksa pembaruan APK.',
      )
      return null
    } finally {
      setSedangCekUpdate(false)
    }
  }, [])

  // Eksekutor perintah dari Remote HP (Android / PWA)
  const eksekusiPerintah = useCallback(
    async (cfg: KonfigTv, item: PerintahTvItem) => {
      try {
        let volInfo: { volume: number; bisu: boolean } | null = null
        let catatanTambahan: string | undefined

        if (item.jenis === 'atur_volume' && adaNativeAndroid()) {
          const v = Number(item.payload.volume ?? 70)
          volInfo = await TvNative.aturVolume({ volume: v })
        } else if (item.jenis === 'bisu' && adaNativeAndroid()) {
          const bisu =
            typeof item.payload.bisu === 'boolean' ? item.payload.bisu : true
          volInfo = await TvNative.aturBisu({ bisu })
        } else if (
          item.jenis === 'segarkan_snapshot' ||
          item.jenis === 'ganti_tema'
        ) {
          await sinkronMediaOffline(cfg)
          setIframeGagal(false)
          setReloadNonce((n) => n + 1)
          if (
            item.jenis === 'ganti_tema' &&
            typeof item.payload.tema === 'string'
          ) {
            catatanTambahan = `Tema diubah ke ${item.payload.tema}`
          }
        } else if (item.jenis === 'muat_ulang') {
          setIframeGagal(false)
          setReloadNonce((n) => n + 1)
        } else if (item.jenis === 'cek_update') {
          const hasil = await periksaUpdateApk(true)
          if (hasil?.tersedia && hasil.urlApk) {
            catatanTambahan = `Tersedia v${hasil.versiTerbaru}`
            if (adaNativeAndroid() && item.payload.pasang === true) {
              await TvNative.pasangApk({ url: hasil.urlApk })
            }
          } else {
            catatanTambahan = `Versi terbaru (v${__VERSI_APP__})`
          }
        } else {
          // Teruskan perintah media (putar_jeda, berikutnya, sebelumnya, lompat_surat) ke iframe /tv
          iframeRef.current?.contentWindow?.postMessage(
            { sumber: 'simasjid-tv-shell', perintah: item },
            '*',
          )
        }

        const media = adaNativeAndroid()
          ? await TvNative.infoMedia().catch(() => null)
          : null

        await kirimAckTv(cfg.serverUrl, cfg.deviceToken, {
          ...(item.id > 0 ? { perintahId: item.id } : {}),
          status: 'dieksekusi',
          catatan: catatanTambahan,
          versiApp: __VERSI_APP__,
          statusTerakhir: {
            ...telemetriLayarRef.current,
            backendPenyimpanan: penyimpananTv.status.backend,
            ...(volInfo ? { volume: volInfo.volume, bisu: volInfo.bisu } : {}),
            ...(media
              ? {
                  audioOfflineJumlah: media.jumlahBerkas,
                  audioOfflineMb: media.totalMb,
                  bebasDiskMb: media.bebasDiskMb,
                }
              : {}),
          },
        })
      } catch (err) {
        await kirimAckTv(cfg.serverUrl, cfg.deviceToken, {
          perintahId: item.id,
          status: 'gagal',
          catatan: err instanceof Error ? err.message : 'Gagal eksekusi',
          versiApp: __VERSI_APP__,
        }).catch(() => undefined)
      }
    },
    [sinkronMediaOffline, periksaUpdateApk],
  )

  // LAN Direct Fase TV-4: mulai server lokal + mDNS & terima perintah < 100 ms
  useEffect(() => {
    if (!konfig || !konfig.lanSecret || !adaNativeAndroid()) {
      setLanPortAktif(null)
      return
    }
    const cfg = konfig
    let aktif = true
    let handle: { remove: () => Promise<void> } | null = null

    void TvNative.mulaiLanDirect({
      deviceId: cfg.deviceId,
      lanSecret: cfg.lanSecret!,
      nama: cfg.nama,
    })
      .then((res) => {
        if (aktif && res.aktif) setLanPortAktif(res.port)
      })
      .catch(() => {
        if (aktif) setLanPortAktif(null)
      })

    void TvNative.addListener('perintahLan', (ev) => {
      if (!aktif) return
      const modeSekarang = telemetriLayarRef.current.modeLayar ?? ''
      if (
        PERINTAH_MEDIA_LAN.has(ev.jenis) &&
        MODE_TERKUNCI_SALAT.has(modeSekarang)
      ) {
        return
      }
      void eksekusiPerintah(cfg, {
        id: 0,
        jenis: ev.jenis,
        payload: ev.payload ?? {},
        dibuatPada: new Date(ev.dibuatPada || Date.now()).toISOString(),
        kadaluwarsaPada: new Date(Date.now() + 60_000).toISOString(),
        dibuatOlehNama: 'Remote LAN Direct',
      })
    })
      .then((h) => {
        handle = h
      })
      .catch(() => undefined)

    return () => {
      aktif = false
      void handle?.remove().catch(() => undefined)
      void TvNative.hentikanLanDirect().catch(() => undefined)
    }
  }, [konfig, eksekusiPerintah])

  // Loop Two-Step CDN Signal adaptif (15 dtk siaga / 2 dtk sesi aktif)
  useEffect(() => {
    if (!konfig) return
    const cfg = konfig
    let aktif = true
    let timer: number | null = null

    void sinkronMediaOffline(cfg)
    const intervalMedia = window.setInterval(
      () => void sinkronMediaOffline(cfg),
      15 * 60_000,
    )

    // Laporkan heartbeat awal saat boot
    void (async () => {
      const vol = adaNativeAndroid()
        ? await TvNative.ambilVolume().catch(() => null)
        : null
      const media = adaNativeAndroid()
        ? await TvNative.infoMedia().catch(() => null)
        : null
      await kirimAckTv(cfg.serverUrl, cfg.deviceToken, {
        versiApp: __VERSI_APP__,
        statusTerakhir: {
          modeLayar: 'normal',
          ...telemetriLayarRef.current,
          backendPenyimpanan: penyimpananTv.status.backend,
          ...(vol ? { volume: vol.volume, bisu: vol.bisu } : {}),
          ...(media
            ? {
                audioOfflineJumlah: media.jumlahBerkas,
                audioOfflineMb: media.totalMb,
                bebasDiskMb: media.bebasDiskMb,
              }
            : {}),
        },
      }).catch(() => undefined)
    })()

    async function cekSinyal() {
      if (!aktif) return
      try {
        const res = await ambilSinyalTv(
          cfg.serverUrl,
          cfg.deviceId,
          etagSinyalRef.current,
        )
        if (!aktif) return

        if ('dicabut' in res) {
          await penyimpananTv.hapus(KUNCI_KONFIG)
          setKonfig(null)
          setGalatSetup('Akses TV ini telah dicabut oleh admin masjid.')
          return
        }

        if (res.berubah) {
          etagSinyalRef.current = res.etag
          sesiAktifSampaiRef.current = res.sinyal.sesiAktifSampai

          if (res.sinyal.versi > versiSinyalRef.current) {
            versiSinyalRef.current = res.sinyal.versi
            const d = await ambilPerintahTv(
              cfg.serverUrl,
              cfg.deviceToken,
              perintahTerakhirIdRef.current,
            )
            if (d.dicabut) {
              await penyimpananTv.hapus(KUNCI_KONFIG)
              setKonfig(null)
              return
            }
            for (const item of d.perintah) {
              perintahTerakhirIdRef.current = Math.max(
                perintahTerakhirIdRef.current,
                item.id,
              )
              await eksekusiPerintah(cfg, item)
            }
          }
        }
      } catch {
        // Offline — lanjutkan polling
      } finally {
        if (aktif) {
          const jeda = hitungIntervalSinyalMs(
            sesiAktifSampaiRef.current,
            Date.now(),
          )
          timer = window.setTimeout(() => void cekSinyal(), jeda)
        }
      }
    }

    void cekSinyal()
    return () => {
      aktif = false
      if (timer !== null) window.clearTimeout(timer)
      window.clearInterval(intervalMedia)
    }
  }, [konfig, eksekusiPerintah, sinkronMediaOffline])

  async function mintaKodePairing(e: React.FormEvent) {
    e.preventDefault()
    const serverUrl = normalisasiUrlServer(inputServer)
    if (!serverUrl) {
      setGalatSetup('Masukkan alamat server SiMasjid yang valid.')
      return
    }
    setSedangMulaiPairing(true)
    setGalatSetup(null)
    try {
      const info = adaNativeAndroid()
        ? await TvNative.infoPerangkat().catch(() => ({
            model: 'Android TV',
            osVersi: 'Android',
          }))
        : { model: 'Browser', osVersi: 'Web' }
      const hasil = await mulaiPairing(serverUrl, {
        ...info,
        versiApp: __VERSI_APP__,
        platform: adaNativeAndroid() ? 'android-tv' : 'web',
      })
      setPairing({ serverUrl, ...hasil })
    } catch (err) {
      setGalatSetup(
        err instanceof Error ? err.message : 'Gagal terhubung ke server.',
      )
    } finally {
      setSedangMulaiPairing(false)
    }
  }

  async function toggleAutostart() {
    const baru = !autostart
    setAutostart(baru)
    if (adaNativeAndroid()) {
      await TvNative.aturAutostart({ aktif: baru }).catch(() => undefined)
    }
  }

  async function putuskanPairing() {
    await penyimpananTv.hapus(KUNCI_KONFIG)
    setKonfig(null)
    setMenuTerbuka(false)
  }

  if (!siap) {
    return (
      <div className="tv-shell">
        <p style={{ fontSize: 22, color: '#E8C476' }}>Memuat SiMasjid TV…</p>
      </div>
    )
  }

  if (!konfig) {
    return (
      <div className="tv-shell">
        <div className="tv-card">
          <span className="tv-badge">
            SiMasjid TV v{__VERSI_APP__}
            {__LINGKUNGAN__ === 'staging' ? ' · STAGING' : ''}
          </span>
          <h1 style={{ margin: '14px 0 8px', fontSize: 32 }}>
            Hubungkan Layar TV ke SiMasjid
          </h1>
          <p style={{ margin: '0 0 20px', color: '#B7C8BF', lineHeight: 1.5 }}>
            Masukkan alamat server SiMasjid masjid Anda sekali saja, lalu pindai
            QR Code atau masukkan kode pairing di aplikasi Remote HP (Android /
            PWA).
          </p>

          {galatSetup && (
            <div
              role="alert"
              style={{
                marginBottom: 16,
                padding: '12px 16px',
                borderRadius: 12,
                background: 'rgba(185, 28, 28, 0.25)',
                border: '1px solid rgba(248, 113, 113, 0.5)',
                color: '#FECACA',
              }}
            >
              {galatSetup}
            </div>
          )}

          {!pairing ? (
            <form
              onSubmit={mintaKodePairing}
              style={{ display: 'grid', gap: 14 }}
            >
              <label htmlFor="url-server" style={{ fontWeight: 600 }}>
                Alamat Server SiMasjid
              </label>
              <input
                id="url-server"
                type="url"
                required
                placeholder="https://masjid-anda.vercel.app"
                value={inputServer}
                onChange={(e) => setInputServer(e.target.value)}
                className="tv-input"
              />
              <button
                type="submit"
                disabled={sedangMulaiPairing}
                className="tv-btn tv-btn-accent"
              >
                {sedangMulaiPairing
                  ? 'Membuat kode pairing…'
                  : 'Tampilkan Kode & QR Pairing'}
              </button>
            </form>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: qrSvg ? '1fr 220px' : '1fr',
                gap: 24,
                alignItems: 'center',
              }}
            >
              <div>
                <p style={{ margin: 0, color: '#B7C8BF', lineHeight: 1.5 }}>
                  Buka <strong>{pairing.serverUrl}/remote</strong> atau aplikasi{' '}
                  <strong>SiMasjid Remote</strong>, pilih{' '}
                  <strong>Hubungkan TV</strong>, lalu pindai QR di samping atau
                  masukkan kode:
                </p>
                <div className="tv-kode">{pairing.kode}</div>
                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="button"
                    onClick={() => setPairing(null)}
                    className="tv-btn tv-btn-ghost"
                  >
                    Ubah alamat server
                  </button>
                </div>
              </div>
              {qrSvg && (
                <div
                  aria-label={`QR Code pairing ${pairing.kode}`}
                  style={{
                    background: '#F6F4EC',
                    padding: 12,
                    borderRadius: 16,
                    width: 220,
                    height: 220,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
                  }}
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  const ringkasanOffline = tampilFallbackOffline
    ? hitungRingkasanOfflineTv(snapshotLokal, jamOfflineMs)
    : null
  const targetUrlTv = konfig.masjidSlug
    ? `${konfig.serverUrl}/tv/${encodeURIComponent(konfig.masjidSlug)}`
    : `${konfig.serverUrl}/tv`

  return (
    <div className="tv-shell">
      {!tampilFallbackOffline ? (
        <iframe
          ref={iframeRef}
          key={reloadNonce}
          src={targetUrlTv}
          title={konfig.nama}
          allow="autoplay; fullscreen"
          className="tv-iframe"
          onLoad={() => {
            setIframeSiap(true)
            setIframeGagal(false)
          }}
          onError={() => setIframeGagal(true)}
        />
      ) : (
        ringkasanOffline && (
          <div
            style={{
              width: '100%',
              height: '100%',
              padding: '44px 56px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              background:
                'radial-gradient(circle at top left, #1B4231 0%, #0E231A 65%)',
              color: '#F6F4EC',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 24,
              }}
            >
              <div>
                <h1 style={{ margin: 0, fontSize: 40, fontWeight: 700 }}>
                  {ringkasanOffline.namaMasjid}
                </h1>
                {ringkasanOffline.alamat && (
                  <p
                    style={{
                      margin: '6px 0 0',
                      fontSize: 20,
                      color: '#B7C8BF',
                    }}
                  >
                    {ringkasanOffline.alamat}
                  </p>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 24, fontWeight: 600 }}>
                  {ringkasanOffline.tanggalTeks}
                </div>
                <div
                  style={{
                    marginTop: 8,
                    display: 'inline-block',
                    padding: '6px 14px',
                    borderRadius: 999,
                    background: !ringkasanOffline.jadwalHariIni
                      ? 'rgba(220, 80, 60, 0.22)'
                      : 'rgba(201, 155, 69, 0.2)',
                    border: !ringkasanOffline.jadwalHariIni
                      ? '1px solid rgba(220, 110, 90, 0.6)'
                      : '1px solid rgba(201, 155, 69, 0.5)',
                    color: !ringkasanOffline.jadwalHariIni
                      ? '#FCA5A5'
                      : '#E8C476',
                    fontSize: 15,
                    fontWeight: 600,
                  }}
                >
                  {ringkasanOffline.perkiraanLokal
                    ? 'Mode Offline · Perkiraan jadwal lokal'
                    : ringkasanOffline.jadwalHariIni
                      ? 'Mode Offline · Jadwal dari cache lokal'
                      : 'Mode Offline · Cache jadwal kedaluwarsa'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 40 }}>
              <div
                style={{
                  fontSize: 136,
                  fontWeight: 800,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {ringkasanOffline.jamTeks}
                <span style={{ fontSize: 48, color: '#B7C8BF', marginLeft: 8 }}>
                  {ringkasanOffline.detikTeks}
                </span>
              </div>
              {ringkasanOffline.berikutnya && (
                <div>
                  <div style={{ fontSize: 24, color: '#B7C8BF' }}>
                    Menuju {ringkasanOffline.berikutnya.nama} (
                    {ringkasanOffline.berikutnya.jam})
                  </div>
                  <div
                    style={{
                      fontSize: 56,
                      fontWeight: 800,
                      color: '#E8C476',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {ringkasanOffline.berikutnya.hitungMundur}
                  </div>
                </div>
              )}
            </div>

            {ringkasanOffline.jadwalHariIni ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(6, 1fr)',
                  gap: 16,
                }}
              >
                {(
                  [
                    ['Subuh', ringkasanOffline.jadwalHariIni.subuh],
                    ['Terbit', ringkasanOffline.jadwalHariIni.terbit],
                    ['Dzuhur', ringkasanOffline.jadwalHariIni.dzuhur],
                    ['Ashar', ringkasanOffline.jadwalHariIni.ashar],
                    ['Maghrib', ringkasanOffline.jadwalHariIni.maghrib],
                    ['Isya', ringkasanOffline.jadwalHariIni.isya],
                  ] as const
                ).map(([label, jam]) => {
                  const aktif = ringkasanOffline.berikutnya?.nama === label
                  return (
                    <div
                      key={label}
                      style={{
                        padding: '18px 16px',
                        borderRadius: 16,
                        background: aktif
                          ? '#E8C476'
                          : 'rgba(20, 48, 36, 0.85)',
                        color: aktif ? '#0E231A' : '#F6F4EC',
                        border: aktif
                          ? '2px solid #F6F4EC'
                          : '1px solid #274B3B',
                        textAlign: 'center',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 18,
                          fontWeight: 600,
                          opacity: aktif ? 0.9 : 0.75,
                        }}
                      >
                        {label}
                      </div>
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 36,
                          fontWeight: 800,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {jam}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div
                role="alert"
                style={{
                  padding: '20px 24px',
                  borderRadius: 16,
                  background: 'rgba(127, 29, 29, 0.35)',
                  border: '1px solid rgba(248, 113, 113, 0.45)',
                  color: '#FECACA',
                  fontSize: 20,
                  lineHeight: 1.5,
                }}
              >
                Jadwal salat hari ini tidak tersedia di cache lokal dan
                koordinat masjid belum tersimpan. Hubungkan TV ke internet
                sebentar untuk menyinkronkan jadwal.
              </div>
            )}
          </div>
        )
      )}

      {!tampilFallbackOffline &&
        iframeTerblokir &&
        !menuTerbuka &&
        !pinDialogTerbuka && (
          <div className="tv-overlay" role="alertdialog" aria-modal="true">
            <div className="tv-card">
              <span className="tv-badge">Diagnosa Layar TV</span>
              <h2 style={{ margin: '12px 0 8px', fontSize: 26 }}>
                Tampilan TV Belum Berhasil Dimuat
              </h2>
              <p
                style={{
                  margin: '0 0 12px',
                  color: '#B7C8BF',
                  lineHeight: 1.5,
                  fontSize: 15,
                }}
              >
                Alamat target: <strong>{targetUrlTv}</strong>
              </p>
              <ul
                style={{
                  margin: '0 0 18px',
                  paddingLeft: 20,
                  color: '#F4F1E8',
                  lineHeight: 1.6,
                  fontSize: 15,
                }}
              >
                <li>
                  Pastikan reverse proxy / Nginx / CloudPanel tidak mengirim
                  header <code>X-Frame-Options: SAMEORIGIN</code> pada jalur{' '}
                  <code>/tv</code> (error <code>ERR_BLOCKED_BY_RESPONSE</code>).
                </li>
                <li>
                  Pastikan server aktif, HTTPS valid, dan slug masjid tersedia.
                </li>
              </ul>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  type="button"
                  className="tv-btn tv-btn-accent"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setIframeGagal(false)
                    setIframeTerblokir(false)
                    setReloadNonce((n) => n + 1)
                  }}
                >
                  Coba Muat Ulang
                </button>
                <button
                  type="button"
                  className="tv-btn tv-btn-ghost"
                  onClick={() => bukaAtauTutupMenu()}
                >
                  Menu Pengurus
                </button>
              </div>
            </div>
          </div>
        )}

      {pinDialogTerbuka && (
        <div className="tv-overlay" role="dialog" aria-modal="true">
          <div className="tv-card" style={{ maxWidth: 420 }}>
            <span className="tv-badge">Kunci PIN Menu Pengurus</span>
            <h2 style={{ margin: '12px 0 8px', fontSize: 22 }}>
              Masukkan PIN Pengurus
            </h2>
            <p style={{ margin: '0 0 12px', color: '#B7C8BF', fontSize: 14 }}>
              Masukkan PIN 4–6 digit untuk membuka Pengaturan SiMasjid TV.
            </p>
            {galatPin && (
              <p style={{ color: '#FCA5A5', margin: '0 0 10px', fontSize: 14 }}>
                {galatPin}
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (inputPinMasuk.trim() === pinTersimpan) {
                  setPinDialogTerbuka(false)
                  setMenuTerbuka(true)
                } else {
                  setGalatPin('PIN salah. Coba lagi.')
                }
              }}
              style={{ display: 'grid', gap: 10 }}
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                placeholder="PIN 4–6 angka"
                value={inputPinMasuk}
                onChange={(e) =>
                  setInputPinMasuk(e.target.value.replace(/\D/g, ''))
                }
                className="tv-input"
              />
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="tv-btn tv-btn-ghost"
                  onClick={() => setPinDialogTerbuka(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="tv-btn tv-btn-accent"
                  style={{ flex: 1 }}
                >
                  Buka Menu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {menuTerbuka && (
        <div className="tv-overlay" role="dialog" aria-modal="true">
          <div className="tv-card">
            <span className="tv-badge">Menu Pengurus · {konfig.nama}</span>
            <h2 style={{ margin: '12px 0 8px', fontSize: 26 }}>
              Pengaturan SiMasjid TV
            </h2>
            <p style={{ margin: '0 0 16px', color: '#B7C8BF', fontSize: 15 }}>
              Server: <strong>{konfig.serverUrl}</strong> · Penyimpanan:{' '}
              <strong>{penyimpananTv.status.backend}</strong> · Versi:{' '}
              <strong>v{__VERSI_APP__}</strong>
              {lanPortAktif ? ` · LAN Direct :${lanPortAktif}` : ''}
              {infoMedia
                ? ` · Media offline: ${infoMedia.jumlahBerkas} berkas (${infoMedia.totalMb} MB)`
                : ''}
            </p>
            {statusMenu && (
              <p style={{ color: '#E8C476', marginBottom: 14 }}>{statusMenu}</p>
            )}
            {infoUpdate?.tersedia && infoUpdate.urlApk && (
              <div style={{ marginBottom: 14 }}>
                <button
                  type="button"
                  className="tv-btn tv-btn-accent"
                  style={{ width: '100%' }}
                  onClick={() => {
                    if (adaNativeAndroid()) {
                      void TvNative.pasangApk({ url: infoUpdate.urlApk! })
                    } else {
                      window.open(infoUpdate.urlApk!, '_blank', 'noopener')
                    }
                  }}
                >
                  Pasang Pembaruan APK v{infoUpdate.versiTerbaru}
                </button>
              </div>
            )}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 12,
              }}
            >
              <button
                type="button"
                className="tv-btn"
                onClick={() => {
                  void sinkronMediaOffline(konfig)
                  setIframeGagal(false)
                  setReloadNonce((n) => n + 1)
                  setMenuTerbuka(false)
                }}
              >
                Paksa Sinkron & Muat Ulang
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-ghost"
                disabled={sedangCekUpdate}
                onClick={() => void periksaUpdateApk(true)}
              >
                {sedangCekUpdate ? 'Memeriksa Pembaruan…' : 'Cek Pembaruan APK'}
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-ghost"
                onClick={() => void toggleAutostart()}
              >
                Auto-start Boot: {autostart ? 'AKTIF' : 'MATI'}
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-ghost"
                onClick={() => {
                  if (adaNativeAndroid()) {
                    void TvNative.keluarKeLauncher().catch(() => undefined)
                  }
                  setMenuTerbuka(false)
                }}
              >
                {adaNativeAndroid() ? 'Keluar ke Launcher' : 'Tutup Menu'}
              </button>
              <button
                type="button"
                className="tv-btn tv-btn-danger"
                style={{ gridColumn: '1 / -1' }}
                onClick={() => void putuskanPairing()}
              >
                Putuskan / Pairing Ulang
              </button>
            </div>
            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid #274B3B',
                display: 'flex',
                gap: 8,
                alignItems: 'center',
              }}
            >
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder={
                  pinTersimpan
                    ? 'PIN Menu aktif (isi baru untuk ganti)'
                    : 'PIN Menu opsional (4–6 angka)'
                }
                value={inputPinBaru}
                onChange={(e) =>
                  setInputPinBaru(e.target.value.replace(/\D/g, ''))
                }
                className="tv-input"
                style={{ flex: 1 }}
              />
              <button
                type="button"
                className="tv-btn tv-btn-ghost"
                onClick={() => {
                  const bersih = inputPinBaru.trim()
                  if (!/^\d{4,6}$/.test(bersih)) {
                    setStatusMenu('PIN harus 4–6 angka.')
                    return
                  }
                  void penyimpananTv.simpan(KUNCI_PIN_MENU, bersih)
                  setPinTersimpan(bersih)
                  setInputPinBaru('')
                  setStatusMenu('PIN Menu Pengurus disimpan.')
                }}
              >
                Simpan PIN
              </button>
              {pinTersimpan && (
                <button
                  type="button"
                  className="tv-btn tv-btn-ghost"
                  onClick={() => {
                    void penyimpananTv.hapus(KUNCI_PIN_MENU)
                    setPinTersimpan(null)
                    setStatusMenu('PIN Menu Pengurus dihapus.')
                  }}
                >
                  Hapus PIN
                </button>
              )}
            </div>
            <div style={{ marginTop: 14 }}>
              <button
                type="button"
                className="tv-btn tv-btn-accent"
                style={{ width: '100%' }}
                onClick={() => setMenuTerbuka(false)}
              >
                Kembali ke Layar TV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
