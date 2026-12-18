'use client'

import {
  CalendarDays,
  ImagePlus,
  MonitorPlay,
  Palette,
  Pencil,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { RingkasanKontenRemote } from '#/lib/remote/konten'
import type { NamaTema } from '#/lib/tv/snapshot'
import { LABEL_TEMA, NAMA_TEMA, WARNA_PRATINJAU_TEMA } from '#/lib/tv/tema'
import { cn } from '#/lib/utils'
import { SelectNative } from '@/components/ui/native-select'

type SubTabKonten = 'tema' | 'khutbah' | 'agenda' | 'poster' | 'siaran'

const DAFTAR_TEMA: ReadonlyArray<{
  id: NamaTema
  label: string
  warna: string
}> = NAMA_TEMA.map((id) => ({
  id,
  label: id === 'foto' ? 'Foto Masjid' : LABEL_TEMA[id],
  warna: WARNA_PRATINJAU_TEMA[id],
}))

const DAFTAR_QARI = [
  { id: '05', nama: 'Misyari Rasyid Al-Afasi' },
  { id: '03', nama: 'Abdurrahman As-Sudais' },
  { id: '01', nama: 'Abdullah Al-Juhany' },
  { id: '02', nama: 'Abdul Muhsin Al-Qasim' },
  { id: '04', nama: 'Ibrahim Al-Dossari' },
  { id: '06', nama: 'Yasser Al-Dosari' },
] as const

function gabungTanggalJamLokal(tanggal: string, jam: string): string {
  return new Date(`${tanggal}T${jam}:00`).toISOString()
}

export function TabKontenRemote({
  modeGelap,
  online,
  masjidId = null,
  onStatus,
}: {
  modeGelap: boolean
  online: boolean
  masjidId?: number | null
  onStatus: (status: { jenis: 'info' | 'ok' | 'galat'; teks: string }) => void
}) {
  const [sub, setSub] = useState<SubTabKonten>('tema')
  const [data, setData] = useState<RingkasanKontenRemote | null>(null)
  const [memuat, setMemuat] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [mengunggah, setMengunggah] = useState(false)

  // State Tema & Running Text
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

  // State Petugas Khutbah Jumat
  const [jumatTanggal, setJumatTanggal] = useState('')
  const [khatib, setKhatib] = useState('')
  const [imam, setImam] = useState('')
  const [muadzin, setMuadzin] = useState('')
  const [temaKhutbah, setTemaKhutbah] = useState('')

  // State Agenda cepat (+ edit inline)
  const [agEditId, setAgEditId] = useState<number | null>(null)
  const [agJudul, setAgJudul] = useState('')
  const [agTanggal, setAgTanggal] = useState('')
  const [agJam, setAgJam] = useState('19:30')
  const [agPemateri, setAgPemateri] = useState('')
  const [agTempat, setAgTempat] = useState('Ruang Utama')
  const [agMingguan, setAgMingguan] = useState(false)

  // State Tayangan & Poster (+ edit inline)
  const [tayEditId, setTayEditId] = useState<number | null>(null)
  const [tayJenis, setTayJenis] = useState<'poster' | 'teks'>('poster')
  const [tayJudul, setTayJudul] = useState('')
  const [tayIsi, setTayIsi] = useState('')
  const [tayGambarUrl, setTayGambarUrl] = useState('')
  const [taySorot, setTaySorot] = useState(false)

  // State Siaran cepat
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

  const headerMasjid = useCallback(
    (extra: Record<string, string> = {}): Record<string, string> => ({
      ...extra,
      ...(masjidId ? { 'X-Masjid-Id': String(masjidId) } : {}),
    }),
    [masjidId],
  )

  const muatKonten = useCallback(async () => {
    setMemuat(true)
    try {
      const res = await fetch('/api/remote/konten', {
        cache: 'no-store',
        headers: headerMasjid(),
      })
      if (!res.ok) return
      const d = (await res.json()) as RingkasanKontenRemote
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
      // Abaikan saat offline
    } finally {
      setMemuat(false)
    }
  }, [headerMasjid])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void muatKonten()
    }, 0)
    return () => window.clearTimeout(id)
  }, [muatKonten])

  async function kirimAksi(body: Record<string, unknown>): Promise<boolean> {
    setMenyimpan(true)
    try {
      const res = await fetch('/api/remote/konten', {
        method: 'POST',
        headers: headerMasjid({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        pesan?: string
        error?: string
      }
      if (!res.ok || !json.ok) {
        onStatus({
          jenis: 'galat',
          teks: json.error ?? 'Gagal menyimpan perubahan konten.',
        })
        return false
      }
      onStatus({
        jenis: 'ok',
        teks: json.pesan ?? 'Perubahan disimpan & TV disegarkan.',
      })
      await muatKonten()
      return true
    } catch {
      onStatus({ jenis: 'galat', teks: 'Koneksi terputus saat menyimpan.' })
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
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: headerMasjid(),
        body: fd,
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        url?: string
        error?: string
      }
      if (!res.ok || !json.url) {
        onStatus({
          jenis: 'galat',
          teks: json.error ?? 'Gagal mengunggah gambar (maks 1 MB).',
        })
        return null
      }
      onStatus({ jenis: 'ok', teks: 'Gambar berhasil diunggah.' })
      return json.url
    } catch {
      onStatus({ jenis: 'galat', teks: 'Gagal mengunggah gambar.' })
      return null
    } finally {
      setMengunggah(false)
    }
  }

  const kartuKelas = modeGelap
    ? 'border-[#274B3B] bg-[#132B20]'
    : 'border-[#DFE2DA] bg-white'
  const inputKelas = modeGelap
    ? 'w-full min-h-11 rounded-xl border border-[#274B3B] bg-[#0E231A] px-3.5 text-sm text-[#F6F4EC] placeholder:text-[#7E968A] focus-visible:outline-none focus-visible:border-[#C99B45] focus-visible:ring-2 focus-visible:ring-[#C99B45]/35'
    : 'w-full min-h-11 rounded-xl border border-[#DFE2DA] bg-[#F5F4EE] px-3.5 text-sm text-[#15201B] focus-visible:outline-none focus-visible:border-[#185C3E] focus-visible:ring-2 focus-visible:ring-[#185C3E]/25'
  const selectKelas = cn(inputKelas, 'pr-10 pl-3.5')
  const selectIkonKelas = modeGelap
    ? 'text-[#9FB8AC] peer-hover:text-[#F6F4EC] peer-focus-visible:text-[#E5B85C]'
    : 'text-[#526059] peer-hover:text-[#15201B] peer-focus-visible:text-[#185C3E]'
  const redupKelas = modeGelap ? 'text-[#B7C8BF]' : 'text-[#526059]'

  return (
    <section
      aria-label="Kelola konten dan tema layar TV"
      className={cn('grid gap-3 rounded-2xl border p-4', kartuKelas)}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold">Konten &amp; Tema TV</p>
        <button
          type="button"
          disabled={memuat || !online}
          onClick={() => void muatKonten()}
          className={cn(
            'inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium',
            redupKelas,
          )}
        >
          <RefreshCw className={cn('size-3.5', memuat && 'animate-spin')} />
          <span>Muat ulang</span>
        </button>
      </div>

      {/* Sub-navigasi pill 1-tangan */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'tema', label: 'Tema & Teks', Ikon: Palette },
            { id: 'khutbah', label: 'Khutbah', Ikon: Users },
            { id: 'agenda', label: 'Agenda', Ikon: CalendarDays },
            { id: 'poster', label: 'Poster', Ikon: MonitorPlay },
            { id: 'siaran', label: 'Siaran', Ikon: Radio },
          ] as const
        ).map(({ id, label, Ikon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={cn(
              'inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition',
              sub === id
                ? 'border-[#C99B45] bg-[#C99B45] text-[#15201B]'
                : modeGelap
                  ? 'border-[#274B3B] bg-[#0E231A] text-[#B7C8BF]'
                  : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#526059]',
            )}
          >
            <Ikon className="size-3.5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* 1. TEMA & RUNNING TEXT */}
      {sub === 'tema' && (
        <div className="grid gap-4">
          <div className="grid gap-2.5">
            <p className="text-xs font-semibold">Tema Layar TV</p>
            <div className="grid grid-cols-3 gap-2">
              {DAFTAR_TEMA.map((item) => {
                const aktif = tema === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTema(item.id)}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-xl border px-2.5 text-left text-xs font-semibold',
                      aktif
                        ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                        : modeGelap
                          ? 'border-[#274B3B] bg-[#0E231A]'
                          : 'border-[#DFE2DA] bg-[#F5F4EE]',
                    )}
                  >
                    <span
                      className="size-3.5 shrink-0 rounded-full border border-white/30"
                      style={{ backgroundColor: item.warna }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {tema === 'foto' && (
              <div className="grid gap-2 rounded-xl border border-[#274B3B] p-3">
                <label className="text-xs font-medium">
                  Unggah Foto Latar Masjid (maks 1 MB)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={mengunggah || !online}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      void unggahGambar(f, 'foto-tema').then((url) => {
                        if (url) setFotoLatarUrl(url)
                      })
                    }}
                    className="mt-1.5 block w-full text-xs"
                  />
                </label>
                {fotoLatarUrl && (
                  <div className="grid gap-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fotoLatarUrl}
                      alt="Pratinjau foto latar masjid"
                      className="max-h-36 w-full rounded-lg border border-[#274B3B] object-cover"
                    />
                    <p className={cn('truncate text-[11px]', redupKelas)}>
                      Foto aktif: {fotoLatarUrl}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-2 rounded-xl border border-[#274B3B]/60 p-3 text-xs">
              <label className="flex min-h-9 items-center justify-between gap-2">
                <span>Sorotan kas layar penuh bergantian</span>
                <input
                  type="checkbox"
                  checked={kasSorotan}
                  onChange={(e) => setKasSorotan(e.target.checked)}
                  className="size-4 accent-[#C99B45]"
                />
              </label>
              <label className="flex min-h-9 items-center justify-between gap-2">
                <span>Tampilkan terjemahan ayat murottal</span>
                <input
                  type="checkbox"
                  checked={terjemahMurottal}
                  onChange={(e) => setTerjemahMurottal(e.target.checked)}
                  className="size-4 accent-[#C99B45]"
                />
              </label>
              <label className="flex min-h-9 items-center justify-between gap-2">
                <span>Putar karousel info saat murottal</span>
                <input
                  type="checkbox"
                  checked={karouselMurottal}
                  onChange={(e) => setKarouselMurottal(e.target.checked)}
                  className="size-4 accent-[#C99B45]"
                />
              </label>
              <label className="flex min-h-9 items-center justify-between gap-2">
                <span>Suara pengumuman (adzan/iqamah)</span>
                <input
                  type="checkbox"
                  checked={suaraPengumuman}
                  onChange={(e) => setSuaraPengumuman(e.target.checked)}
                  className="size-4 accent-[#C99B45]"
                />
              </label>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span>Bunyi pengingat waktu</span>
                <SelectNative
                  aria-label="Bunyi pengingat waktu"
                  wrapperClassName="w-auto shrink-0"
                  value={bunyiPengingat}
                  onChange={(e) =>
                    setBunyiPengingat(e.target.value as 'mati' | 'bip' | 'nada')
                  }
                  className={cn(
                    'min-h-9 rounded-lg py-1 pr-9 pl-3 text-xs font-medium',
                    modeGelap
                      ? 'border-[#274B3B] bg-[#0E231A] text-white focus-visible:border-[#C99B45] focus-visible:ring-[#C99B45]/35'
                      : 'border-[#DFE2DA] bg-[#F5F4EE] text-[#15201B] focus-visible:border-[#185C3E] focus-visible:ring-[#185C3E]/25',
                  )}
                  iconClassName={cn('right-2.5 size-3.5', selectIkonKelas)}
                >
                  <option value="mati">Mati</option>
                  <option value="bip">Bip lembut</option>
                  <option value="nada">Nada pengingat</option>
                </SelectNative>
              </div>
            </div>

            <button
              type="button"
              disabled={menyimpan || mengunggah || !online}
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
              className="min-h-11 rounded-xl bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-40"
            >
              Simpan Tema &amp; Tampilan TV
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void kirimAksi({
                aksi: 'simpan_running_text',
                runningText,
                kecepatanTicker,
              })
            }}
            className="grid gap-2.5 border-t border-[#274B3B]/60 pt-3"
          >
            <label
              htmlFor="remote-running-text"
              className="text-xs font-semibold"
            >
              Running Text Bawah TV (pisahkan dengan &ldquo;|&rdquo; atau baris
              baru)
            </label>
            <textarea
              id="remote-running-text"
              rows={3}
              maxLength={400}
              value={runningText}
              onChange={(e) => setRunningText(e.target.value)}
              placeholder="Luruskan dan rapatkan shaf | Mohon nonaktifkan suara HP…"
              className={cn(inputKelas, 'min-h-20 py-2')}
            />
            <div className="flex items-center gap-2">
              {(['lambat', 'sedang', 'cepat'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKecepatanTicker(k)}
                  className={cn(
                    'min-h-10 flex-1 rounded-xl border text-xs font-semibold capitalize',
                    kecepatanTicker === k
                      ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                      : modeGelap
                        ? 'border-[#274B3B] bg-[#0E231A]'
                        : 'border-[#DFE2DA] bg-[#F5F4EE]',
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={menyimpan || !online}
              className="min-h-11 rounded-xl bg-[#185C3E] px-4 text-xs font-bold text-white disabled:opacity-40"
            >
              Simpan Running Text
            </button>
          </form>
        </div>
      )}

      {/* 2. PETUGAS KHUTBAH JUMAT */}
      {sub === 'khutbah' && (
        <div className="grid gap-3">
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
            className="grid gap-2.5"
          >
            <label className="grid gap-1 text-xs font-medium">
              <span>Tanggal Jumat</span>
              <input
                type="date"
                required
                value={jumatTanggal}
                onChange={(e) => setJumatTanggal(e.target.value)}
                className={inputKelas}
              />
            </label>
            <input
              required
              maxLength={120}
              placeholder="Nama Khatib *"
              value={khatib}
              onChange={(e) => setKhatib(e.target.value)}
              className={inputKelas}
            />
            <input
              required
              maxLength={120}
              placeholder="Nama Imam *"
              value={imam}
              onChange={(e) => setImam(e.target.value)}
              className={inputKelas}
            />
            <input
              maxLength={120}
              placeholder="Nama Muadzin (opsional)"
              value={muadzin}
              onChange={(e) => setMuadzin(e.target.value)}
              className={inputKelas}
            />
            <input
              maxLength={160}
              placeholder="Tema Khutbah (opsional)"
              value={temaKhutbah}
              onChange={(e) => setTemaKhutbah(e.target.value)}
              className={inputKelas}
            />
            <button
              type="submit"
              disabled={menyimpan || !online}
              className="min-h-11 rounded-xl bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-40"
            >
              Simpan Petugas Jumat
            </button>
          </form>

          {data && data.petugasJumat.length > 0 && (
            <div className="grid gap-1.5 border-t border-[#274B3B]/60 pt-2">
              <p className={cn('text-xs font-semibold', redupKelas)}>
                Jadwal Jumat Mendatang
              </p>
              {data.petugasJumat.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#274B3B]/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {p.tanggal} · {p.khatib}
                    </p>
                    <p className={cn('truncate text-[11px]', redupKelas)}>
                      Imam: {p.imam}
                      {p.tema ? ` · ${p.tema}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus petugas ${p.tanggal}`}
                    disabled={menyimpan || !online}
                    onClick={() =>
                      void kirimAksi({ aksi: 'hapus_petugas_jumat', id: p.id })
                    }
                    className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-300"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. AGENDA MASJID */}
      {sub === 'agenda' && (
        <div className="grid gap-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const ok = await kirimAksi({
                aksi: 'simpan_agenda',
                data: {
                  ...(agEditId ? { id: agEditId } : {}),
                  judul: agJudul,
                  mulai: gabungTanggalJamLokal(agTanggal, agJam),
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
            className="grid gap-2.5"
          >
            <input
              required
              maxLength={120}
              placeholder="Judul agenda / kajian *"
              value={agJudul}
              onChange={(e) => setAgJudul(e.target.value)}
              className={inputKelas}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                required
                aria-label="Tanggal agenda"
                value={agTanggal}
                onChange={(e) => setAgTanggal(e.target.value)}
                className={inputKelas}
              />
              <input
                type="time"
                required
                aria-label="Jam mulai agenda"
                value={agJam}
                onChange={(e) => setAgJam(e.target.value)}
                className={inputKelas}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                maxLength={120}
                placeholder="Pemateri (opsional)"
                value={agPemateri}
                onChange={(e) => setAgPemateri(e.target.value)}
                className={inputKelas}
              />
              <input
                maxLength={120}
                placeholder="Tempat"
                value={agTempat}
                onChange={(e) => setAgTempat(e.target.value)}
                className={inputKelas}
              />
            </div>
            <label className="flex min-h-9 items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={agMingguan}
                onChange={(e) => setAgMingguan(e.target.checked)}
                className="size-4 accent-[#C99B45]"
              />
              <span>Agenda rutin tiap pekan (mingguan)</span>
            </label>
            <div className="flex gap-2">
              {agEditId && (
                <button
                  type="button"
                  onClick={() => {
                    setAgEditId(null)
                    setAgJudul('')
                    setAgPemateri('')
                  }}
                  className="min-h-11 rounded-xl border border-[#274B3B] px-3 text-xs font-semibold"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={menyimpan || !online}
                className="min-h-11 flex-1 rounded-xl bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-40"
              >
                {agEditId ? 'Simpan Perubahan Agenda' : 'Tambah Agenda TV'}
              </button>
            </div>
          </form>

          {data && data.agenda.length > 0 && (
            <div className="grid gap-1.5 border-t border-[#274B3B]/60 pt-2">
              {data.agenda.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#274B3B]/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{a.judul}</p>
                    <p className={cn('truncate text-[11px]', redupKelas)}>
                      {a.mulai.slice(0, 10)}
                      {a.pemateri ? ` · ${a.pemateri}` : ''}
                      {a.berulang === 'mingguan' ? ' · Rutin' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Ubah agenda ${a.judul}`}
                      disabled={menyimpan || !online}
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
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-[#E8C476]"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus agenda ${a.judul}`}
                      disabled={menyimpan || !online}
                      onClick={() =>
                        void kirimAksi({ aksi: 'hapus_agenda', id: a.id })
                      }
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-300"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. POSTER & TAYANGAN */}
      {sub === 'poster' && (
        <div className="grid gap-3">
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
            className="grid gap-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTayJenis('poster')}
                className={cn(
                  'min-h-10 rounded-xl border text-xs font-semibold',
                  tayJenis === 'poster'
                    ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                    : 'border-[#274B3B]',
                )}
              >
                Poster Gambar
              </button>
              <button
                type="button"
                onClick={() => setTayJenis('teks')}
                className={cn(
                  'min-h-10 rounded-xl border text-xs font-semibold',
                  tayJenis === 'teks'
                    ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                    : 'border-[#274B3B]',
                )}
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
              className={inputKelas}
            />

            {tayJenis === 'poster' ? (
              <div className="grid gap-2 rounded-xl border border-[#274B3B] p-3">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                  <ImagePlus className="size-4 text-[#E8C476]" />
                  <span>
                    {mengunggah
                      ? 'Mengunggah poster…'
                      : tayGambarUrl
                        ? 'Ganti gambar poster'
                        : 'Pilih poster dari HP (maks 1 MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={mengunggah || !online}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      void unggahGambar(f, 'poster').then((url) => {
                        if (url) setTayGambarUrl(url)
                      })
                    }}
                    className="sr-only"
                  />
                </label>
                {tayGambarUrl && (
                  <div className="grid gap-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tayGambarUrl}
                      alt="Pratinjau poster"
                      className="max-h-36 w-full rounded-lg border border-[#274B3B] bg-black/20 object-contain"
                    />
                    <p className={cn('truncate text-[11px]', redupKelas)}>
                      Terunggah: {tayGambarUrl}
                    </p>
                  </div>
                )}
                <label className="flex min-h-8 items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={taySorot}
                    onChange={(e) => setTaySorot(e.target.checked)}
                    className="size-4 accent-[#C99B45]"
                  />
                  <span>Sorot layar penuh (bergantian 15 dtk)</span>
                </label>
              </div>
            ) : (
              <textarea
                required
                rows={3}
                maxLength={1000}
                placeholder="Isi pengumuman / info slide TV *"
                value={tayIsi}
                onChange={(e) => setTayIsi(e.target.value)}
                className={cn(inputKelas, 'min-h-20 py-2')}
              />
            )}

            <div className="flex gap-2">
              {tayEditId && (
                <button
                  type="button"
                  onClick={() => {
                    setTayEditId(null)
                    setTayJudul('')
                    setTayIsi('')
                    setTayGambarUrl('')
                    setTaySorot(false)
                  }}
                  className="min-h-11 rounded-xl border border-[#274B3B] px-3 text-xs font-semibold"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={
                  menyimpan ||
                  mengunggah ||
                  !online ||
                  (tayJenis === 'poster' && !tayGambarUrl)
                }
                className="min-h-11 flex-1 rounded-xl bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-40"
              >
                {tayEditId ? 'Simpan Perubahan Tayangan' : 'Tambah ke Layar TV'}
              </button>
            </div>
          </form>

          {data && data.tayangan.length > 0 && (
            <div className="grid gap-1.5 border-t border-[#274B3B]/60 pt-2">
              {data.tayangan.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#274B3B]/70 px-3 py-2 text-xs"
                >
                  {t.jenis === 'poster' && t.gambarUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={t.gambarUrl}
                      alt={t.judul}
                      className="size-10 shrink-0 rounded-md border border-[#274B3B] object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{t.judul}</p>
                    <p className={cn('text-[11px] uppercase', redupKelas)}>
                      {t.jenis} · {t.aktif ? 'Aktif' : 'Nonaktif'}
                      {t.sorot ? ' · Sorot Penuh' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {(t.jenis === 'poster' || t.jenis === 'teks') && (
                      <button
                        type="button"
                        aria-label={`Ubah tayangan ${t.judul}`}
                        disabled={menyimpan || !online}
                        onClick={() => {
                          setTayEditId(t.id)
                          setTayJenis(t.jenis === 'poster' ? 'poster' : 'teks')
                          setTayJudul(t.judul)
                          setTayIsi(t.isi ?? '')
                          setTayGambarUrl(t.gambarUrl ?? '')
                          setTaySorot(t.sorot)
                        }}
                        className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-[#E8C476]"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                    {t.jenis === 'poster' && (
                      <button
                        type="button"
                        disabled={menyimpan || !online}
                        onClick={() =>
                          void kirimAksi({
                            aksi: 'ubah_sorot_tayangan',
                            id: t.id,
                            sorot: !t.sorot,
                          })
                        }
                        className={cn(
                          'inline-flex min-h-9 items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold',
                          t.sorot
                            ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                            : 'border-[#274B3B]',
                        )}
                      >
                        <Sparkles className="size-3" />
                        <span>Sorot</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={menyimpan || !online}
                      onClick={() =>
                        void kirimAksi({
                          aksi: 'ubah_aktif_tayangan',
                          id: t.id,
                          aktif: !t.aktif,
                        })
                      }
                      className="min-h-9 rounded-lg border border-[#274B3B] px-2 text-[11px] font-semibold"
                    >
                      {t.aktif ? 'Matikan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus tayangan ${t.judul}`}
                      disabled={menyimpan || !online}
                      onClick={() =>
                        void kirimAksi({ aksi: 'hapus_tayangan', id: t.id })
                      }
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-300"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. SIARAN MUROTTAL & YOUTUBE */}
      {sub === 'siaran' && (
        <div className="grid gap-3">
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const qariObj = DAFTAR_QARI.find((q) => q.id === siarQari)
              const ok = await kirimAksi({
                aksi: 'simpan_siaran',
                data: {
                  jenis: siarJenis,
                  judul: siarJudul,
                  mulai: gabungTanggalJamLokal(siarTanggal, siarMulai),
                  selesai: gabungTanggalJamLokal(siarTanggal, siarSelesai),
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
            className="grid gap-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSiarJenis('murottal')}
                className={cn(
                  'min-h-10 rounded-xl border text-xs font-semibold',
                  siarJenis === 'murottal'
                    ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                    : 'border-[#274B3B]',
                )}
              >
                Murottal Al-Qur&apos;an
              </button>
              <button
                type="button"
                onClick={() => setSiarJenis('youtube')}
                className={cn(
                  'min-h-10 rounded-xl border text-xs font-semibold',
                  siarJenis === 'youtube'
                    ? 'border-[#C99B45] bg-[#C99B45]/20 text-[#E8C476]'
                    : 'border-[#274B3B]',
                )}
              >
                Kajian YouTube
              </button>
            </div>

            <input
              required
              maxLength={140}
              placeholder={
                siarJenis === 'murottal'
                  ? 'Judul sesi (mis. Murottal Jelang Maghrib) *'
                  : 'Judul kajian YouTube *'
              }
              value={siarJudul}
              onChange={(e) => setSiarJudul(e.target.value)}
              className={inputKelas}
            />

            {siarJenis === 'murottal' ? (
              <div className="grid grid-cols-2 gap-2">
                <SelectNative
                  aria-label="Pilih Qari"
                  value={siarQari}
                  onChange={(e) => setSiarQari(e.target.value)}
                  className={selectKelas}
                  iconClassName={selectIkonKelas}
                >
                  {DAFTAR_QARI.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.nama}
                    </option>
                  ))}
                </SelectNative>
                <input
                  type="number"
                  min={1}
                  max={114}
                  required
                  aria-label="Nomor Surat (1-114)"
                  placeholder="No. Surat (1–114)"
                  value={siarSurat}
                  onChange={(e) => setSiarSurat(e.target.value)}
                  className={inputKelas}
                />
              </div>
            ) : (
              <div className="grid gap-2">
                <input
                  required
                  maxLength={500}
                  placeholder="Tautan atau ID YouTube *"
                  value={siarUrlYoutube}
                  onChange={(e) => setSiarUrlYoutube(e.target.value)}
                  className={inputKelas}
                />
                <input
                  maxLength={120}
                  placeholder="Pemateri (opsional)"
                  value={siarPemateri}
                  onChange={(e) => setSiarPemateri(e.target.value)}
                  className={inputKelas}
                />
                <label className="flex min-h-8 items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={siarLive}
                    onChange={(e) => setSiarLive(e.target.checked)}
                    className="size-4 accent-[#C99B45]"
                  />
                  <span>Siaran langsung (YouTube Live)</span>
                </label>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                required
                aria-label="Tanggal siaran"
                value={siarTanggal}
                onChange={(e) => setSiarTanggal(e.target.value)}
                className={inputKelas}
              />
              <input
                type="time"
                required
                aria-label="Jam mulai siaran"
                value={siarMulai}
                onChange={(e) => setSiarMulai(e.target.value)}
                className={inputKelas}
              />
              <input
                type="time"
                required
                aria-label="Jam selesai siaran"
                value={siarSelesai}
                onChange={(e) => setSiarSelesai(e.target.value)}
                className={inputKelas}
              />
            </div>

            <SelectNative
              aria-label="Pengulangan siaran"
              value={siarBerulang}
              onChange={(e) =>
                setSiarBerulang(
                  e.target.value as 'tidak' | 'harian' | 'mingguan',
                )
              }
              className={selectKelas}
              iconClassName={selectIkonKelas}
            >
              <option value="tidak">Sekali tayang</option>
              <option value="harian">Ulangi setiap hari</option>
              <option value="mingguan">Ulangi setiap pekan</option>
            </SelectNative>

            <button
              type="submit"
              disabled={menyimpan || !online}
              className="min-h-11 rounded-xl bg-[#C99B45] px-4 text-xs font-bold text-[#15201B] disabled:opacity-40"
            >
              Simpan Jadwal Siaran
            </button>
          </form>

          {data && data.siaran.length > 0 && (
            <div className="grid gap-1.5 border-t border-[#274B3B]/60 pt-2">
              {data.siaran.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#274B3B]/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{s.judul}</p>
                    <p className={cn('text-[11px]', redupKelas)}>
                      {s.jenis === 'murottal' ? 'Murottal' : 'YouTube'} ·{' '}
                      {s.berulang} · {s.aktif ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={menyimpan || !online}
                      onClick={() =>
                        void kirimAksi({
                          aksi: 'ubah_aktif_siaran',
                          id: s.id,
                          aktif: !s.aktif,
                        })
                      }
                      className="min-h-9 rounded-lg border border-[#274B3B] px-2 text-[11px] font-semibold"
                    >
                      {s.aktif ? 'Matikan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus siaran ${s.judul}`}
                      disabled={menyimpan || !online}
                      onClick={() =>
                        void kirimAksi({ aksi: 'hapus_siaran', id: s.id })
                      }
                      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-300"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
