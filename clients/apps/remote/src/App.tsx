import { useCallback, useEffect, useRef, useState } from 'react'
import {
  masukPengurusBearer,
  normalisasiUrlServer,
  type JenisPerintahTv,
  type StatusTerakhirTv,
} from '@simasjid/klien-core'
import { penyimpananRemote } from './lib/native'

type SesiLokal = {
  serverUrl: string
  token: string
  user: { id: string; name: string; email: string }
}

type PerangkatItem = {
  id: string
  nama: string
  versiApp: string | null
  statusTerakhir: StatusTerakhirTv
  terakhirTerlihat: string | null
}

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

const KUNCI_SESI = 'remote:sesi:v1'

export function App() {
  const [siap, setSiap] = useState(false)
  const [gelap, setGelap] = useState(true)
  const [sesi, setSesi] = useState<SesiLokal | null>(null)
  const [tab, setTab] = useState<'kontrol' | 'darurat' | 'diagnostik'>(
    'kontrol',
  )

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
  const [volume, setVolume] = useState(70)
  const timerVolRef = useRef<number | null>(null)

  // Pairing & Darurat
  const [kode, setKode] = useState('')
  const [namaTv, setNamaTv] = useState('')
  const [judulDarurat, setJudulDarurat] = useState('')
  const [isiDarurat, setIsiDarurat] = useState('')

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

  const authHeaders = useCallback(
    (s: SesiLokal): Record<string, string> => ({
      'Content-Type': 'application/json',
      ...(s.token ? { Authorization: `Bearer ${s.token}` } : {}),
    }),
    [],
  )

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
    const nilai = Math.max(0, Math.min(100, Math.round(v)))
    setVolume(nilai)
    if (timerVolRef.current !== null) window.clearTimeout(timerVolRef.current)
    timerVolRef.current = window.setTimeout(() => {
      void kirimPerintah('atur_volume', { volume: nilai })
    }, 250)
  }

  async function pasangkan(e: React.FormEvent) {
    e.preventDefault()
    if (!sesi) return
    setGalat(null)
    const res = await fetch(`${sesi.serverUrl}/api/remote/perangkat/pasangkan`, {
      method: 'POST',
      headers: authHeaders(sesi),
      credentials: 'include',
      body: JSON.stringify({
        kode: kode.trim().toUpperCase(),
        nama: namaTv.trim(),
      }),
    })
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
    if (d.perangkatId) setPerangkatId(d.perangkatId)
    setPesan(`TV "${d.nama}" berhasil dipasangkan.`)
    void muatData(sesi)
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
        durasiMenit: 15,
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

  const perangkatAktif = perangkat.find((p) => p.id === perangkatId) ?? null
  const terkunci = masjid?.terkunciSalat ?? false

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
            <strong>{masjid?.masjid.nama ?? 'SiMasjid Remote'}</strong>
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

        <div className="r-card">
          <strong>Perangkat TV</strong>
          {perangkat.length > 0 && (
            <select
              value={perangkatId}
              onChange={(e) => setPerangkatId(e.target.value)}
              className="r-input"
            >
              {perangkat.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
          )}
          <form onSubmit={pasangkan} style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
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
            <button type="submit" className="r-btn">
              Hubungkan TV Baru
            </button>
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
            </strong>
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
              <button type="submit" className="r-btn r-btn-danger">
                Kirim Pengumuman Darurat (15 mnt)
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
            {perangkatAktif && (
              <div className="r-muted">
                APK: {perangkatAktif.versiApp ?? '—'} · Storage:{' '}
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
        <div className="r-row" style={{ maxWidth: 520, margin: '0 auto' }}>
          <button
            type="button"
            className={`r-btn ${tab === 'kontrol' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            onClick={() => setTab('kontrol')}
          >
            Kontrol
          </button>
          <button
            type="button"
            className={`r-btn ${tab === 'darurat' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            onClick={() => setTab('darurat')}
          >
            Darurat
          </button>
          <button
            type="button"
            className={`r-btn ${tab === 'diagnostik' ? 'r-btn-accent' : 'r-btn-ghost'}`}
            onClick={() => setTab('diagnostik')}
          >
            Diagnostik
          </button>
        </div>
      </nav>
    </div>
  )
}
