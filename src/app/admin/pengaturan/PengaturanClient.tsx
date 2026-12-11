'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LayarNormal } from '#/components/tv/LayarNormal'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { useWilayahQuery } from '#/hooks/useWilayahQuery'
import {
  DAFTAR_TEMA,
  SkemaProfilMasjid,
  SkemaTema,
  ZONA_WAKTU,
} from '#/lib/admin/skema'
import type { InputProfilMasjid } from '#/lib/admin/skema'
import type { JadwalHari } from '#/lib/jadwal/types'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import type { NamaTema, TvSnapshot } from '#/lib/tv/snapshot'
import { TEMA } from '#/lib/tv/tema'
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
import {
  ambilDaftarKabkotaAction,
  ambilDaftarProvinsiAction,
  simpanFotoLatarAction,
  simpanProfilMasjidAction,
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
      className="pointer-events-none relative aspect-video w-full overflow-hidden rounded border select-none"
      style={{ background: t.bg }}
    >
      {pratinjau && skala !== null && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: 1920,
            height: 1080,
            background: t.bg,
            color: t.text,
            fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontVariantNumeric: 'tabular-nums',
            transform: `scale(${skala})`,
            transformOrigin: 'top left',
          }}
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

  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanProfilRef = useRef<HTMLDivElement>(null)
  const ringkasanTemaRef = useRef<HTMLDivElement>(null)

  const pratinjau = useMemo(
    () => siapkanPratinjau(snapshotPratinjau, nowMsAwal),
    [snapshotPratinjau, nowMsAwal],
  )

  const isDirtyProfil = useMemo(
    () => JSON.stringify(profil) !== JSON.stringify(awalProfil),
    [profil, awalProfil],
  )
  const isDirtyTema = tema !== awalTema
  const isDirty = isDirtyProfil || isDirtyTema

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
    <div className="grid gap-6">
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
              <h3 className="text-sm font-semibold">Thumbnail pratinjau tema</h3>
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
    </div>
  )
}
