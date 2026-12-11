'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LayarNormal } from '#/components/tv/LayarNormal'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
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
  ambilDaftarKabkotaAction,
  ambilDaftarProvinsiAction,
  simpanProfilMasjidAction,
  simpanTemaAction,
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
}: {
  tema: NamaTema
  pratinjau: PratinjauSiap | null
  nowMs: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [skala, setSkala] = useState(0.2)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const perbarui = () => {
      const lebar = el.clientWidth
      if (lebar > 0) setSkala(lebar / 1920)
    }
    queueMicrotask(perbarui)
    const observer = new ResizeObserver(perbarui)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const t = TEMA[tema]

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none relative aspect-video w-full overflow-hidden rounded border select-none"
      style={{ background: t.bg }}
    >
      {pratinjau && (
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

  const [provinsiDaftar, setProvinsiDaftar] = useState<string[] | null>(null)
  const [provinsiGagal, setProvinsiGagal] = useState(false)
  const [kabkotaDaftar, setKabkotaDaftar] = useState<string[]>([])
  const [kabkotaGagal, setKabkotaGagal] = useState(false)
  const [infoLokasi, setInfoLokasi] = useState<string | null>(null)

  const [awalTema, setAwalTema] = useState<NamaTema>(awal.tema)
  const [tema, setTema] = useState<NamaTema>(awal.tema)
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

  useEffect(() => {
    let aktif = true
    void ambilDaftarProvinsiAction().then((r) => {
      if (!aktif) return
      setProvinsiDaftar(r.daftar)
      setProvinsiGagal(!r.ok)
      if (r.ok && awal.provinsi) {
        void ambilDaftarKabkotaAction(awal.provinsi).then((rk) => {
          if (!aktif) return
          setKabkotaDaftar(rk.daftar)
          setKabkotaGagal(!rk.ok)
        })
      }
    })
    return () => {
      aktif = false
    }
  }, [awal.provinsi])

  async function pilihProvinsi(nilai: string) {
    setProfil((s) => ({
      ...s,
      provinsi: nilai,
      kabkota: '',
      zonaWaktu: nilai ? zonaDariProvinsi(nilai) : s.zonaWaktu,
    }))
    setKabkotaDaftar([])
    setKabkotaGagal(false)
    if (!nilai || provinsiGagal) return
    const r = await ambilDaftarKabkotaAction(nilai)
    setKabkotaDaftar(r.daftar)
    setKabkotaGagal(!r.ok)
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
    } catch (err) {
      setGalatTema(err instanceof Error ? err.message : 'Gagal menyimpan tema')
      setTemaFailTick((n) => n + 1)
    } finally {
      setMenyimpanTema(false)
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
                    onChange={(e) => void pilihProvinsi(e.target.value)}
                  />
                ) : (
                  <select
                    id="profil-provinsi"
                    className={kelasSelect}
                    disabled={provinsiDaftar === null}
                    value={profil.provinsi}
                    onChange={(e) => void pilihProvinsi(e.target.value)}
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
        <CardContent>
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
                      />
                      <label
                        htmlFor={`tema-${t}`}
                        className="flex cursor-pointer items-center gap-2 text-sm font-medium"
                      >
                        <input
                          id={`tema-${t}`}
                          type="radio"
                          name="tema"
                          value={t}
                          checked={terpilih}
                          onChange={() => setTema(t)}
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
              <Button type="submit" aria-busy={menyimpanTema}>
                {menyimpanTema ? 'Menyimpan…' : 'Simpan tema'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
