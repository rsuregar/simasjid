import { useCallback, useEffect, useState } from 'react'

type SubTabKonten = 'tema' | 'khutbah' | 'agenda' | 'poster' | 'siaran'
type NamaTema =
  | 'zaitun'
  | 'kobalt'
  | 'pualam'
  | 'bata'
  | 'arang'
  | 'raudhah'
  | 'andalusia'
  | 'nabawi'
  | 'fajar'
  | 'qibla'
  | 'foto'

type RingkasanKontenApk = {
  hariIni: string
  zonaWaktu: string
  jumatBerikutnya: string
  tema: NamaTema
  fotoLatarUrl: string | null
  tampilkanKasSorotan: boolean
  tampilkanTerjemahanMurottal: boolean
  murottalPutarKarousel: boolean
  bunyiPengingat: 'mati' | 'bip' | 'nada'
  suaraPengumuman: boolean
  runningText: string
  kecepatanTicker: 'lambat' | 'sedang' | 'cepat'
  petugasJumat: Array<{
    id: number
    tanggal: string
    khatib: string
    imam: string
    muadzin: string | null
    tema: string | null
  }>
  agenda: Array<{
    id: number
    judul: string
    mulai: string
    pemateri: string | null
    tempat: string | null
    berulang: 'tidak' | 'mingguan'
  }>
  tayangan: Array<{
    id: number
    jenis: 'teks' | 'poster' | 'ayat' | 'doa'
    judul: string
    isi: string | null
    gambarUrl: string | null
    sorot: boolean
    aktif: boolean
  }>
  siaran: Array<{
    id: number
    jenis: 'youtube' | 'murottal'
    judul: string
    berulang: 'tidak' | 'harian' | 'mingguan'
    aktif: boolean
  }>
}

const DAFTAR_TEMA: ReadonlyArray<{ id: NamaTema; label: string }> = [
  { id: 'zaitun', label: 'Zaitun' },
  { id: 'kobalt', label: 'Kobalt' },
  { id: 'pualam', label: 'Pualam' },
  { id: 'bata', label: 'Bata' },
  { id: 'arang', label: 'Arang' },
  { id: 'raudhah', label: 'Raudhah (Zamrud)' },
  { id: 'andalusia', label: 'Andalusia (Kiri)' },
  { id: 'nabawi', label: 'Nabawi (Kubah)' },
  { id: 'fajar', label: 'Fajar (Pagi)' },
  { id: 'qibla', label: 'Qibla (Modern)' },
  { id: 'foto', label: 'Foto Masjid' },
]

const DAFTAR_QARI = [
  { id: '05', nama: 'Misyari Rasyid Al-Afasi' },
  { id: '03', nama: 'Abdurrahman As-Sudais' },
  { id: '01', nama: 'Abdullah Al-Juhany' },
  { id: '02', nama: 'Abdul Muhsin Al-Qasim' },
  { id: '04', nama: 'Ibrahim Al-Dossari' },
  { id: '06', nama: 'Yasser Al-Dosari' },
] as const

function gabungTanggalJam(tanggal: string, jam: string): string {
  return new Date(`${tanggal}T${jam}:00`).toISOString()
}

export function TabKontenApk({
  serverUrl,
  token,
  masjidId = null,
  onPesan,
  onGalat,
  onSegarkan,
}: {
  serverUrl: string
  token: string
  masjidId?: number | null
  onPesan: (msg: string) => void
  onGalat: (msg: string) => void
  onSegarkan: () => void
}) {
  const [sub, setSub] = useState<SubTabKonten>('tema')
  const [data, setData] = useState<RingkasanKontenApk | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [mengunggah, setMengunggah] = useState(false)

  // Tema & Teks
  const [tema, setTema] = useState<NamaTema>('zaitun')
  const [fotoLatarUrl, setFotoLatarUrl] = useState('')
  const [kasSorotan, setKasSorotan] = useState(false)
  const [terjemahMurottal, setTerjemahMurottal] = useState(false)
  const [karouselMurottal, setKarouselMurottal] = useState(true)
  const [bunyiPengingat, setBunyiPengingat] = useState<'mati' | 'bip' | 'nada'>(
    'mati',
  )
  const [suaraPengumuman, setSuaraPengumuman] = useState(false)
  const [runningText, setRunningText] = useState('')
  const [kecepatanTicker, setKecepatanTicker] = useState<
    'lambat' | 'sedang' | 'cepat'
  >('sedang')

  // Petugas Jumat
  const [jumatTanggal, setJumatTanggal] = useState('')
  const [khatib, setKhatib] = useState('')
  const [imam, setImam] = useState('')
  const [muadzin, setMuadzin] = useState('')
  const [temaKhutbah, setTemaKhutbah] = useState('')

  // Agenda (+ edit inline)
  const [agEditId, setAgEditId] = useState<number | null>(null)
  const [agJudul, setAgJudul] = useState('')
  const [agTanggal, setAgTanggal] = useState('')
  const [agJam, setAgJam] = useState('19:30')
  const [agPemateri, setAgPemateri] = useState('')
  const [agTempat, setAgTempat] = useState('Ruang Utama')
  const [agMingguan, setAgMingguan] = useState(false)

  // Poster / Tayangan (+ edit inline)
  const [tayEditId, setTayEditId] = useState<number | null>(null)
  const [tayJenis, setTayJenis] = useState<'poster' | 'teks'>('poster')
  const [tayJudul, setTayJudul] = useState('')
  const [tayIsi, setTayIsi] = useState('')
  const [tayGambarUrl, setTayGambarUrl] = useState('')
  const [taySorot, setTaySorot] = useState(false)

  // Siaran
  const [siarJenis, setSiarJenis] = useState<'murottal' | 'youtube'>('murottal')
  const [siarJudul, setSiarJudul] = useState('')
  const [siarTanggal, setSiarTanggal] = useState('')
  const [siarMulai, setSiarMulai] = useState('17:30')
  const [siarSelesai, setSiarSelesai] = useState('18:10')
  const [siarBerulang, setSiarBerulang] = useState<
    'tidak' | 'harian' | 'mingguan'
  >('harian')
  const [siarQari, setSiarQari] = useState('05')
  const [siarSurat, setSiarSurat] = useState('18')
  const [siarUrlYoutube, setSiarUrlYoutube] = useState('')
  const [siarPemateri, setSiarPemateri] = useState('')
  const [siarLive, setSiarLive] = useState(false)

  const authHeader = useCallback((): Record<string, string> => {
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(masjidId ? { 'X-Masjid-Id': String(masjidId) } : {}),
    }
  }, [token, masjidId])

  const urlPenuhGambar = (url: string) =>
    /^https?:\/\//i.test(url)
      ? url
      : `${serverUrl}${url.startsWith('/') ? '' : '/'}${url}`

  const muatKonten = useCallback(async () => {
    setMemuat(true)
    try {
      const res = await fetch(`${serverUrl}/api/remote/konten`, {
        headers: authHeader(),
        credentials: 'include',
        cache: 'no-store',
      })
      if (!res.ok) return
      const d = (await res.json()) as RingkasanKontenApk
      setData(d)
      setTema(d.tema)
      setFotoLatarUrl(d.fotoLatarUrl ?? '')
      setKasSorotan(d.tampilkanKasSorotan)
      setTerjemahMurottal(d.tampilkanTerjemahanMurottal)
      setKarouselMurottal(d.murottalPutarKarousel)
      setBunyiPengingat(d.bunyiPengingat)
      setSuaraPengumuman(d.suaraPengumuman)
      setRunningText(d.runningText)
      setKecepatanTicker(d.kecepatanTicker)

      setJumatTanggal((prev) => prev || d.jumatBerikutnya)
      const terdekat = d.petugasJumat.find(
        (p) => p.tanggal === d.jumatBerikutnya,
      )
      if (terdekat) {
        setKhatib(terdekat.khatib)
        setImam(terdekat.imam)
        setMuadzin(terdekat.muadzin ?? '')
        setTemaKhutbah(terdekat.tema ?? '')
      }
      setAgTanggal((prev) => prev || d.hariIni)
      setSiarTanggal((prev) => prev || d.hariIni)
    } catch {
      // Offline sementara
    } finally {
      setMemuat(false)
    }
  }, [serverUrl, authHeader])

  useEffect(() => {
    void muatKonten()
  }, [muatKonten])

  async function kirimAksi(body: Record<string, unknown>): Promise<boolean> {
    setMenyimpan(true)
    try {
      const res = await fetch(`${serverUrl}/api/remote/konten`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
        credentials: 'include',
        body: JSON.stringify(body),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        pesan?: string
        error?: string
      }
      if (!res.ok || !json.ok) {
        onGalat(json.error ?? 'Gagal menyimpan perubahan konten.')
        return false
      }
      onPesan(json.pesan ?? 'Perubahan disimpan & TV disegarkan.')
      await muatKonten()
      onSegarkan()
      return true
    } catch {
      onGalat('Koneksi terputus saat menyimpan.')
      return false
    } finally {
      setMenyimpan(false)
    }
  }

  async function unggahGambar(
    file: File,
    kategori: 'poster' | 'foto-tema',
  ): Promise<string | null> {
    setMengunggah(true)
    try {
      const fd = new FormData()
      fd.append('kategori', kategori)
      fd.append('file', file)
      const res = await fetch(`${serverUrl}/api/upload`, {
        method: 'POST',
        headers: authHeader(),
        credentials: 'include',
        body: fd,
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        url?: string
        error?: string
      }
      if (!res.ok || !json.url) {
        onGalat(json.error ?? 'Gagal mengunggah gambar (maks 1 MB).')
        return null
      }
      onPesan('Gambar berhasil diunggah.')
      return json.url
    } catch {
      onGalat('Gagal mengunggah gambar.')
      return null
    } finally {
      setMengunggah(false)
    }
  }

  return (
    <div className="r-card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <strong>Konten &amp; Tema TV</strong>
        <button
          type="button"
          disabled={memuat}
          onClick={() => void muatKonten()}
          className="r-btn r-btn-ghost"
          style={{ minHeight: 34, padding: '4px 10px', fontSize: 12 }}
        >
          {memuat ? 'Memuat…' : 'Segarkan'}
        </button>
      </div>

      <div
        style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}
      >
        {(
          [
            ['tema', 'Tema & Teks'],
            ['khutbah', 'Khutbah'],
            ['agenda', 'Agenda'],
            ['poster', 'Poster'],
            ['siaran', 'Siaran'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`r-btn ${sub === id ? 'r-btn-accent' : 'r-btn-ghost'}`}
            style={{
              minHeight: 38,
              padding: '6px 12px',
              fontSize: 12,
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === 'tema' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 6,
            }}
          >
            {DAFTAR_TEMA.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTema(t.id)}
                className={`r-btn ${tema === t.id ? 'r-btn-accent' : 'r-btn-ghost'}`}
                style={{ minHeight: 38, padding: '6px 8px', fontSize: 12 }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tema === 'foto' && (
            <div style={{ display: 'grid', gap: 6 }}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={mengunggah}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (!f) return
                  void unggahGambar(f, 'foto-tema').then((url) => {
                    if (url) setFotoLatarUrl(url)
                  })
                }}
              />
              {fotoLatarUrl && (
                <div style={{ display: 'grid', gap: 4 }}>
                  <img
                    src={urlPenuhGambar(fotoLatarUrl)}
                    alt="Pratinjau foto latar"
                    style={{
                      width: '100%',
                      maxHeight: 140,
                      objectFit: 'cover',
                      borderRadius: 10,
                      border: '1px solid #274B3B',
                    }}
                  />
                  <div className="r-muted" style={{ fontSize: 11 }}>
                    Foto: {fotoLatarUrl}
                  </div>
                </div>
              )}
            </div>
          )}

          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
            }}
          >
            <span>Sorotan kas layar penuh</span>
            <input
              type="checkbox"
              checked={kasSorotan}
              onChange={(e) => setKasSorotan(e.target.checked)}
            />
          </label>
          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
            }}
          >
            <span>Terjemahan ayat murottal</span>
            <input
              type="checkbox"
              checked={terjemahMurottal}
              onChange={(e) => setTerjemahMurottal(e.target.checked)}
            />
          </label>
          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
            }}
          >
            <span>Putar karousel saat murottal</span>
            <input
              type="checkbox"
              checked={karouselMurottal}
              onChange={(e) => setKarouselMurottal(e.target.checked)}
            />
          </label>
          <label
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
            }}
          >
            <span>Suara pengumuman (adzan/iqamah)</span>
            <input
              type="checkbox"
              checked={suaraPengumuman}
              onChange={(e) => setSuaraPengumuman(e.target.checked)}
            />
          </label>
          <select
            value={bunyiPengingat}
            onChange={(e) =>
              setBunyiPengingat(e.target.value as 'mati' | 'bip' | 'nada')
            }
            className="r-input"
          >
            <option value="mati">Bunyi pengingat: Mati</option>
            <option value="bip">Bunyi pengingat: Bip lembut</option>
            <option value="nada">Bunyi pengingat: Nada pengingat</option>
          </select>

          <button
            type="button"
            disabled={menyimpan || mengunggah}
            onClick={() =>
              void kirimAksi({
                aksi: 'simpan_tema_tampilan',
                tema,
                fotoLatarUrl: fotoLatarUrl || null,
                tampilkanKasSorotan: kasSorotan,
                tampilkanTerjemahanMurottal: terjemahMurottal,
                murottalPutarKarousel: karouselMurottal,
                bunyiPengingat,
                suaraPengumuman,
              })
            }
            className="r-btn r-btn-accent"
          >
            Simpan Tema &amp; Tampilan TV
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void kirimAksi({
                aksi: 'simpan_running_text',
                runningText,
                kecepatanTicker,
              })
            }}
            style={{
              display: 'grid',
              gap: 8,
              paddingTop: 8,
              borderTop: '1px solid #274B3B',
            }}
          >
            <strong style={{ fontSize: 13 }}>Running Text TV</strong>
            <textarea
              rows={3}
              maxLength={400}
              placeholder="Pisahkan pesan dengan | atau baris baru"
              value={runningText}
              onChange={(e) => setRunningText(e.target.value)}
              className="r-input"
              style={{ padding: 10 }}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              {(['lambat', 'sedang', 'cepat'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKecepatanTicker(k)}
                  className={`r-btn ${kecepatanTicker === k ? 'r-btn-accent' : 'r-btn-ghost'}`}
                  style={{ flex: 1, minHeight: 36, fontSize: 12 }}
                >
                  {k}
                </button>
              ))}
            </div>
            <button type="submit" disabled={menyimpan} className="r-btn">
              Simpan Running Text
            </button>
          </form>
        </div>
      )}

      {sub === 'khutbah' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void kirimAksi({
                aksi: 'simpan_petugas_jumat',
                data: {
                  tanggal: jumatTanggal,
                  khatib,
                  imam,
                  muadzin: muadzin || null,
                  tema: temaKhutbah || null,
                },
              })
            }}
            style={{ display: 'grid', gap: 8 }}
          >
            <input
              type="date"
              required
              value={jumatTanggal}
              onChange={(e) => setJumatTanggal(e.target.value)}
              className="r-input"
            />
            <input
              required
              maxLength={120}
              placeholder="Nama Khatib *"
              value={khatib}
              onChange={(e) => setKhatib(e.target.value)}
              className="r-input"
            />
            <input
              required
              maxLength={120}
              placeholder="Nama Imam *"
              value={imam}
              onChange={(e) => setImam(e.target.value)}
              className="r-input"
            />
            <input
              maxLength={120}
              placeholder="Nama Muadzin"
              value={muadzin}
              onChange={(e) => setMuadzin(e.target.value)}
              className="r-input"
            />
            <input
              maxLength={160}
              placeholder="Tema Khutbah"
              value={temaKhutbah}
              onChange={(e) => setTemaKhutbah(e.target.value)}
              className="r-input"
            />
            <button
              type="submit"
              disabled={menyimpan}
              className="r-btn r-btn-accent"
            >
              Simpan Petugas Jumat
            </button>
          </form>

          {data?.petugasJumat.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid #274B3B',
              }}
            >
              <div style={{ fontSize: 12 }}>
                <strong>
                  {p.tanggal} · {p.khatib}
                </strong>
                <div className="r-muted">
                  Imam: {p.imam}
                  {p.tema ? ` · ${p.tema}` : ''}
                </div>
              </div>
              <button
                type="button"
                className="r-btn r-btn-danger"
                style={{ minHeight: 34, padding: '4px 10px', fontSize: 11 }}
                onClick={() =>
                  void kirimAksi({ aksi: 'hapus_petugas_jumat', id: p.id })
                }
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      )}

      {sub === 'agenda' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await kirimAksi({
                aksi: 'simpan_agenda',
                data: {
                  ...(agEditId ? { id: agEditId } : {}),
                  judul: agJudul,
                  mulai: gabungTanggalJam(agTanggal, agJam),
                  selesai: null,
                  pemateri: agPemateri || null,
                  tempat: agTempat || null,
                  tayangDiTv: true,
                  berulang: agMingguan ? 'mingguan' : 'tidak',
                },
              })
              if (ok) {
                setAgEditId(null)
                setAgJudul('')
                setAgPemateri('')
              }
            }}
            style={{ display: 'grid', gap: 8 }}
          >
            <input
              required
              maxLength={120}
              placeholder="Judul agenda *"
              value={agJudul}
              onChange={(e) => setAgJudul(e.target.value)}
              className="r-input"
            />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 6,
              }}
            >
              <input
                type="date"
                required
                value={agTanggal}
                onChange={(e) => setAgTanggal(e.target.value)}
                className="r-input"
              />
              <input
                type="time"
                required
                value={agJam}
                onChange={(e) => setAgJam(e.target.value)}
                className="r-input"
              />
            </div>
            <input
              maxLength={120}
              placeholder="Pemateri (opsional)"
              value={agPemateri}
              onChange={(e) => setAgPemateri(e.target.value)}
              className="r-input"
            />
            <input
              maxLength={120}
              placeholder="Tempat"
              value={agTempat}
              onChange={(e) => setAgTempat(e.target.value)}
              className="r-input"
            />
            <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={agMingguan}
                onChange={(e) => setAgMingguan(e.target.checked)}
              />
              <span>Ulangi mingguan</span>
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              {agEditId && (
                <button
                  type="button"
                  className="r-btn r-btn-ghost"
                  onClick={() => {
                    setAgEditId(null)
                    setAgJudul('')
                    setAgPemateri('')
                  }}
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={menyimpan}
                className="r-btn r-btn-accent"
                style={{ flex: 1 }}
              >
                {agEditId ? 'Simpan Perubahan' : 'Tambah Agenda TV'}
              </button>
            </div>
          </form>

          {data?.agenda.map((a) => (
            <div
              key={a.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid #274B3B',
              }}
            >
              <div style={{ fontSize: 12 }}>
                <strong>{a.judul}</strong>
                <div className="r-muted">
                  {a.mulai.slice(0, 10)}
                  {a.pemateri ? ` · ${a.pemateri}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="r-btn r-btn-ghost"
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: 11 }}
                  onClick={() => {
                    const d = new Date(a.mulai)
                    const pad = (n: number) => String(n).padStart(2, '0')
                    setAgEditId(a.id)
                    setAgJudul(a.judul)
                    setAgTanggal(
                      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
                    )
                    setAgJam(`${pad(d.getHours())}:${pad(d.getMinutes())}`)
                    setAgPemateri(a.pemateri ?? '')
                    setAgTempat(a.tempat ?? '')
                    setAgMingguan(a.berulang === 'mingguan')
                  }}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  className="r-btn r-btn-danger"
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: 11 }}
                  onClick={() =>
                    void kirimAksi({ aksi: 'hapus_agenda', id: a.id })
                  }
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === 'poster' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await kirimAksi({
                aksi: 'simpan_tayangan',
                data: {
                  ...(tayEditId ? { id: tayEditId } : {}),
                  jenis: tayJenis,
                  judul: tayJudul,
                  isi: tayJenis === 'teks' ? tayIsi : tayIsi || null,
                  gambarUrl: tayJenis === 'poster' ? tayGambarUrl : null,
                  sorot: tayJenis === 'poster' ? taySorot : false,
                  mulaiTanggal:
                    data?.hariIni ?? new Date().toISOString().slice(0, 10),
                  selesaiTanggal: null,
                  aktif: true,
                },
              })
              if (ok) {
                setTayEditId(null)
                setTayJudul('')
                setTayIsi('')
                setTayGambarUrl('')
                setTaySorot(false)
              }
            }}
            style={{ display: 'grid', gap: 8 }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setTayJenis('poster')}
                className={`r-btn ${tayJenis === 'poster' ? 'r-btn-accent' : 'r-btn-ghost'}`}
                style={{ flex: 1, minHeight: 38, fontSize: 12 }}
              >
                Poster Gambar
              </button>
              <button
                type="button"
                onClick={() => setTayJenis('teks')}
                className={`r-btn ${tayJenis === 'teks' ? 'r-btn-accent' : 'r-btn-ghost'}`}
                style={{ flex: 1, minHeight: 38, fontSize: 12 }}
              >
                Info Teks
              </button>
            </div>
            <input
              required
              maxLength={120}
              placeholder="Judul poster / tayangan *"
              value={tayJudul}
              onChange={(e) => setTayJudul(e.target.value)}
              className="r-input"
            />
            {tayJenis === 'poster' ? (
              <div style={{ display: 'grid', gap: 6 }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={mengunggah}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    void unggahGambar(f, 'poster').then((url) => {
                      if (url) setTayGambarUrl(url)
                    })
                  }}
                />
                {tayGambarUrl && (
                  <div style={{ display: 'grid', gap: 4 }}>
                    <img
                      src={urlPenuhGambar(tayGambarUrl)}
                      alt="Pratinjau poster"
                      style={{
                        width: '100%',
                        maxHeight: 140,
                        objectFit: 'contain',
                        borderRadius: 10,
                        border: '1px solid #274B3B',
                        background: 'rgba(0,0,0,0.2)',
                      }}
                    />
                    <div className="r-muted" style={{ fontSize: 11 }}>
                      Terunggah: {tayGambarUrl}
                    </div>
                  </div>
                )}
                <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={taySorot}
                    onChange={(e) => setTaySorot(e.target.checked)}
                  />
                  <span>Sorot layar penuh (15 dtk)</span>
                </label>
              </div>
            ) : (
              <textarea
                required
                rows={3}
                maxLength={1000}
                placeholder="Isi tayangan teks *"
                value={tayIsi}
                onChange={(e) => setTayIsi(e.target.value)}
                className="r-input"
                style={{ padding: 10 }}
              />
            )}
            <div style={{ display: 'flex', gap: 6 }}>
              {tayEditId && (
                <button
                  type="button"
                  className="r-btn r-btn-ghost"
                  onClick={() => {
                    setTayEditId(null)
                    setTayJudul('')
                    setTayIsi('')
                    setTayGambarUrl('')
                    setTaySorot(false)
                  }}
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={
                  menyimpan ||
                  mengunggah ||
                  (tayJenis === 'poster' && !tayGambarUrl)
                }
                className="r-btn r-btn-accent"
                style={{ flex: 1 }}
              >
                {tayEditId ? 'Simpan Perubahan' : 'Tambah ke Layar TV'}
              </button>
            </div>
          </form>

          {data?.tayangan.map((t) => (
            <div
              key={t.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid #274B3B',
              }}
            >
              {t.jenis === 'poster' && t.gambarUrl && (
                <img
                  src={urlPenuhGambar(t.gambarUrl)}
                  alt={t.judul}
                  style={{
                    width: 40,
                    height: 40,
                    objectFit: 'cover',
                    borderRadius: 6,
                    border: '1px solid #274B3B',
                  }}
                />
              )}
              <div style={{ fontSize: 12, flex: 1 }}>
                <strong>{t.judul}</strong>
                <div className="r-muted">
                  {t.jenis} · {t.aktif ? 'Aktif' : 'Nonaktif'}
                  {t.sorot ? ' · Sorot' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {(t.jenis === 'poster' || t.jenis === 'teks') && (
                  <button
                    type="button"
                    className="r-btn r-btn-ghost"
                    style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                    onClick={() => {
                      setTayEditId(t.id)
                      setTayJenis(t.jenis === 'poster' ? 'poster' : 'teks')
                      setTayJudul(t.judul)
                      setTayIsi(t.isi ?? '')
                      setTayGambarUrl(t.gambarUrl ?? '')
                      setTaySorot(t.sorot)
                    }}
                  >
                    Ubah
                  </button>
                )}
                {t.jenis === 'poster' && (
                  <button
                    type="button"
                    className={`r-btn ${t.sorot ? 'r-btn-accent' : 'r-btn-ghost'}`}
                    style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                    onClick={() =>
                      void kirimAksi({
                        aksi: 'ubah_sorot_tayangan',
                        id: t.id,
                        sorot: !t.sorot,
                      })
                    }
                  >
                    Sorot
                  </button>
                )}
                <button
                  type="button"
                  className="r-btn r-btn-ghost"
                  style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                  onClick={() =>
                    void kirimAksi({
                      aksi: 'ubah_aktif_tayangan',
                      id: t.id,
                      aktif: !t.aktif,
                    })
                  }
                >
                  {t.aktif ? 'Matikan' : 'Aktifkan'}
                </button>
                <button
                  type="button"
                  className="r-btn r-btn-danger"
                  style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                  onClick={() =>
                    void kirimAksi({ aksi: 'hapus_tayangan', id: t.id })
                  }
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {sub === 'siaran' && (
        <div style={{ display: 'grid', gap: 10 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const qariObj = DAFTAR_QARI.find((q) => q.id === siarQari)
              const ok = await kirimAksi({
                aksi: 'simpan_siaran',
                data: {
                  jenis: siarJenis,
                  judul: siarJudul,
                  mulai: gabungTanggalJam(siarTanggal, siarMulai),
                  selesai: gabungTanggalJam(siarTanggal, siarSelesai),
                  berulang: siarBerulang,
                  aktif: true,
                  ...(siarJenis === 'murottal'
                    ? {
                        qari: siarQari,
                        qariNama: qariObj?.nama ?? 'Qari',
                        suratNomor: Number(siarSurat) || 1,
                        suratNama: `Surat ke-${Number(siarSurat) || 1}`,
                      }
                    : {
                        url: siarUrlYoutube,
                        pemateri: siarPemateri || null,
                        isSiaranLangsung: siarLive,
                      }),
                },
              })
              if (ok) {
                setSiarJudul('')
                setSiarUrlYoutube('')
                setSiarPemateri('')
              }
            }}
            style={{ display: 'grid', gap: 8 }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setSiarJenis('murottal')}
                className={`r-btn ${siarJenis === 'murottal' ? 'r-btn-accent' : 'r-btn-ghost'}`}
                style={{ flex: 1, minHeight: 38, fontSize: 12 }}
              >
                Murottal
              </button>
              <button
                type="button"
                onClick={() => setSiarJenis('youtube')}
                className={`r-btn ${siarJenis === 'youtube' ? 'r-btn-accent' : 'r-btn-ghost'}`}
                style={{ flex: 1, minHeight: 38, fontSize: 12 }}
              >
                YouTube
              </button>
            </div>
            <input
              required
              maxLength={140}
              placeholder="Judul jadwal siaran *"
              value={siarJudul}
              onChange={(e) => setSiarJudul(e.target.value)}
              className="r-input"
            />
            {siarJenis === 'murottal' ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 110px',
                  gap: 6,
                }}
              >
                <select
                  value={siarQari}
                  onChange={(e) => setSiarQari(e.target.value)}
                  className="r-input"
                >
                  {DAFTAR_QARI.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nama}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  max={114}
                  required
                  placeholder="Surat"
                  value={siarSurat}
                  onChange={(e) => setSiarSurat(e.target.value)}
                  className="r-input"
                />
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 6 }}>
                <input
                  required
                  maxLength={500}
                  placeholder="Tautan / ID YouTube *"
                  value={siarUrlYoutube}
                  onChange={(e) => setSiarUrlYoutube(e.target.value)}
                  className="r-input"
                />
                <input
                  maxLength={120}
                  placeholder="Pemateri (opsional)"
                  value={siarPemateri}
                  onChange={(e) => setSiarPemateri(e.target.value)}
                  className="r-input"
                />
                <label style={{ display: 'flex', gap: 8, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={siarLive}
                    onChange={(e) => setSiarLive(e.target.checked)}
                  />
                  <span>YouTube Live</span>
                </label>
              </div>
            )}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 6,
              }}
            >
              <input
                type="date"
                required
                value={siarTanggal}
                onChange={(e) => setSiarTanggal(e.target.value)}
                className="r-input"
              />
              <input
                type="time"
                required
                value={siarMulai}
                onChange={(e) => setSiarMulai(e.target.value)}
                className="r-input"
              />
              <input
                type="time"
                required
                value={siarSelesai}
                onChange={(e) => setSiarSelesai(e.target.value)}
                className="r-input"
              />
            </div>
            <select
              value={siarBerulang}
              onChange={(e) =>
                setSiarBerulang(
                  e.target.value as 'tidak' | 'harian' | 'mingguan',
                )
              }
              className="r-input"
            >
              <option value="tidak">Sekali tayang</option>
              <option value="harian">Setiap hari</option>
              <option value="mingguan">Setiap pekan</option>
            </select>
            <button
              type="submit"
              disabled={menyimpan}
              className="r-btn r-btn-accent"
            >
              Simpan Jadwal Siaran
            </button>
          </form>

          {data?.siaran.map((s) => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 10,
                border: '1px solid #274B3B',
              }}
            >
              <div style={{ fontSize: 12 }}>
                <strong>{s.judul}</strong>
                <div className="r-muted">
                  {s.jenis} · {s.berulang} · {s.aktif ? 'Aktif' : 'Mati'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className="r-btn r-btn-ghost"
                  style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                  onClick={() =>
                    void kirimAksi({
                      aksi: 'ubah_aktif_siaran',
                      id: s.id,
                      aktif: !s.aktif,
                    })
                  }
                >
                  {s.aktif ? 'Matikan' : 'Aktifkan'}
                </button>
                <button
                  type="button"
                  className="r-btn r-btn-danger"
                  style={{ minHeight: 34, padding: '4px 8px', fontSize: 11 }}
                  onClick={() =>
                    void kirimAksi({ aksi: 'hapus_siaran', id: s.id })
                  }
                >
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
