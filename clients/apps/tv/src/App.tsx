import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ambilPerintahTv,
  ambilSinyalTv,
  cekStatusPairing,
  ekstrakUrlMediaOffline,
  hitungIntervalSinyalMs,
  kirimAckTv,
  mulaiPairing,
  normalisasiUrlServer,
  type PerintahTvItem,
  type SnapshotMediaMinimal,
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
}

const KUNCI_KONFIG = 'tv:konfig:v1'
const KUNCI_SNAPSHOT = 'tv:snapshot:v1'

export function App() {
  const [siap, setSiap] = useState(false)
  const [konfig, setKonfig] = useState<KonfigTv | null>(null)
  const [inputServer, setInputServer] = useState(__SERVER_BAWAAN__ || '')
  const [galatSetup, setGalatSetup] = useState<string | null>(null)

  // State pairing aktif
  const [pairing, setPairing] = useState<{
    serverUrl: string
    kode: string
    secretPolling: string
    kadaluwarsaPada: string
  } | null>(null)
  const [sedangMulaiPairing, setSedangMulaiPairing] = useState(false)

  // Menu Pengurus tersembunyi (D-Pad `Menu` atau tekan `OK` 5x dalam 3 detik)
  const [menuTerbuka, setMenuTerbuka] = useState(false)
  const [autostart, setAutostart] = useState(true)
  const [infoMedia, setInfoMedia] = useState<InfoMediaLokal | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [statusMenu, setStatusMenu] = useState<string | null>(null)

  const etagSinyalRef = useRef<string | null>(null)
  const versiSinyalRef = useRef<number>(-1)
  const perintahTerakhirIdRef = useRef<number>(0)
  const sesiAktifSampaiRef = useRef<number | null>(null)
  const ketukOkRef = useRef<number[]>([])
  const iframeRef = useRef<HTMLIFrameElement | null>(null)

  // Muat konfigurasi awal dari SQLite Native / IndexedDB + aktifkan keep-screen-on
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
      const tersimpan = await penyimpananTv.ambil<KonfigTv>(KUNCI_KONFIG)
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

  // Pintasan rahasia remote TV: tombol MENU atau OK 5x dalam 3 detik
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'ContextMenu' || e.key === 'Menu' || e.key === 'F2') {
        e.preventDefault()
        setMenuTerbuka((v) => !v)
        return
      }
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') {
        if (menuTerbuka) {
          e.preventDefault()
          setMenuTerbuka(false)
        }
        return
      }
      if (e.key === 'Enter' && konfig && !menuTerbuka) {
        const now = Date.now()
        ketukOkRef.current = [...ketukOkRef.current, now].filter(
          (t) => now - t <= 3000,
        )
        if (ketukOkRef.current.length >= 5) {
          ketukOkRef.current = []
          setMenuTerbuka(true)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [konfig, menuTerbuka])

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

  // Prefetch snapshot + media murottal 7 hari bebas CORS lewat TvNativePlugin.unduhMedia
  const sinkronMediaOffline = useCallback(async (cfg: KonfigTv) => {
    try {
      const res = await fetch(`${cfg.serverUrl}/api/tv`, { cache: 'no-cache' })
      if (!res.ok) return
      const snapshot = (await res.json()) as SnapshotMediaMinimal
      await penyimpananTv.simpan(KUNCI_SNAPSHOT, snapshot)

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

  // Eksekutor perintah dari Remote HP (Android / PWA)
  const eksekusiPerintah = useCallback(
    async (cfg: KonfigTv, item: PerintahTvItem) => {
      try {
        let volInfo: { volume: number; bisu: boolean } | null = null

        if (item.jenis === 'atur_volume' && adaNativeAndroid()) {
          const v = Number(item.payload.volume ?? 70)
          volInfo = await TvNative.aturVolume({ volume: v })
        } else if (item.jenis === 'bisu' && adaNativeAndroid()) {
          const bisu =
            typeof item.payload.bisu === 'boolean' ? item.payload.bisu : true
          volInfo = await TvNative.aturBisu({ bisu })
        } else if (item.jenis === 'segarkan_snapshot') {
          await sinkronMediaOffline(cfg)
          setReloadNonce((n) => n + 1)
        } else if (item.jenis === 'muat_ulang') {
          setReloadNonce((n) => n + 1)
        } else if (item.jenis === 'cek_update') {
          setStatusMenu('Pengecekan pembaruan APK diminta dari Remote.')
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
          perintahId: item.id,
          status: 'dieksekusi',
          versiApp: __VERSI_APP__,
          statusTerakhir: {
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
    [sinkronMediaOffline],
  )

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
            Masukkan alamat server SiMasjid masjid Anda sekali saja, lalu
            masukkan kode pairing di aplikasi Remote HP (Android / PWA) atau
            menu Remote pada browser pengurus.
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
                  : 'Tampilkan Kode Pairing'}
              </button>
            </form>
          ) : (
            <div>
              <p style={{ margin: 0, color: '#B7C8BF' }}>
                Buka <strong>{pairing.serverUrl}/remote</strong> atau aplikasi{' '}
                <strong>SiMasjid Remote</strong>, pilih{' '}
                <strong>Hubungkan TV</strong>, lalu masukkan kode:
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
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="tv-shell">
      <iframe
        ref={iframeRef}
        key={reloadNonce}
        src={`${konfig.serverUrl}/tv`}
        title={konfig.nama}
        allow="autoplay; fullscreen"
        className="tv-iframe"
      />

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
              <strong>{__VERSI_APP__}</strong>
              {infoMedia
                ? ` · Media offline: ${infoMedia.jumlahBerkas} berkas (${infoMedia.totalMb} MB)`
                : ''}
            </p>
            {statusMenu && (
              <p style={{ color: '#E8C476', marginBottom: 14 }}>{statusMenu}</p>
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
                  setReloadNonce((n) => n + 1)
                  setMenuTerbuka(false)
                }}
              >
                Paksa Sinkron & Muat Ulang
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
                className="tv-btn tv-btn-danger"
                onClick={() => void putuskanPairing()}
              >
                Putuskan / Pairing Ulang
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
