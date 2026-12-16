'use client'

import { Check, CheckCircle2, MapPin, AlertCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { useWilayahQuery } from '#/hooks/useWilayahQuery'
import { SkemaSetup } from '#/lib/setup/skema'
import { zonaDariProvinsi } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
  ambilDaftarKabkotaSetup,
  ambilDaftarProvinsiSetup,
  kirimSetupAction,
} from './actions'

export const PESAN_DAFTAR_GAGAL =
  'Daftar wilayah tidak bisa dimuat. Ketik nama sesuai jadwal Kemenag, atau lanjutkan dan atur nanti'

const JUDUL = ['Akun admin', 'Data masjid', 'Lokasi masjid'] as const
const ZONA: ZonaWaktu[] = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura']
const LABEL_ZONA: Record<ZonaWaktu, string> = {
  'Asia/Jakarta': 'WIB (Asia/Jakarta)',
  'Asia/Makassar': 'WITA (Asia/Makassar)',
  'Asia/Jayapura': 'WIT (Asia/Jayapura)',
}

const kelasSelect =
  'min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm'

const angka = (s: string) =>
  s.trim() === '' ? NaN : Number(s.replace(',', '.'))

export function SetupClient() {
  const [langkah, setLangkah] = useState(0)
  const [galat, setGalat] = useState<string | null>(null)
  const [memproses, setMemproses] = useState(false)
  const [f, setF] = useState({
    nama: '',
    email: '',
    kataSandi: '',
    namaMasjid: '',
    alamat: '',
    provinsi: '',
    kabkota: '',
    lat: '',
    lng: '',
    zonaWaktu: 'Asia/Jakarta' as ZonaWaktu,
  })
  const ubah = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((s) => ({ ...s, [k]: e.target.value }))

  const {
    provinsiDaftar: provinsi,
    provinsiGagal,
    kabkotaDaftar: kabkota,
    kabkotaGagal,
  } = useWilayahQuery({
    aktif: langkah === 2,
    provinsiTerpilih: f.provinsi,
    ambilProvinsi: ambilDaftarProvinsiSetup,
    ambilKabkota: ambilDaftarKabkotaSetup,
  })
  const [infoLokasi, setInfoLokasi] = useState<string | null>(null)

  const judul = useRef<HTMLHeadingElement>(null)
  const pesan = useRef<HTMLDivElement>(null)
  const sudahPindah = useRef(false)

  useEffect(() => {
    // Lewati render pertama agar halaman tidak merebut fokus saat dibuka.
    if (!sudahPindah.current) {
      sudahPindah.current = true
      return
    }
    judul.current?.focus()
  }, [langkah])

  useEffect(() => {
    if (galat) pesan.current?.focus()
  }, [galat])

  function pilihProvinsi(nilai: string) {
    setF((s) => ({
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
        setF((s) => ({
          ...s,
          lat: p.coords.latitude.toFixed(5),
          lng: p.coords.longitude.toFixed(5),
        }))
        setInfoLokasi('Koordinat terisi dari lokasi Anda')
      },
      () => setInfoLokasi('Lokasi tidak bisa dibaca. Isi koordinat manual'),
    )
  }

  const data = () => ({
    nama: f.nama,
    email: f.email,
    kataSandi: f.kataSandi,
    namaMasjid: f.namaMasjid,
    alamat: f.alamat,
    provinsi: f.provinsi || null,
    kabkota: f.kabkota || null,
    lat: angka(f.lat),
    lng: angka(f.lng),
    zonaWaktu: f.zonaWaktu,
  })

  // Pesan galat pertama untuk kolom milik langkah ini saja.
  function periksa(kolom: string[]): string | null {
    const r = SkemaSetup.safeParse(data())
    if (r.success) return null
    return (
      r.error.issues.find((i) => kolom.includes(String(i.path[0])))?.message ??
      null
    )
  }

  const KOLOM = [
    ['nama', 'email', 'kataSandi'],
    ['namaMasjid', 'alamat'],
    ['provinsi', 'kabkota', 'lat', 'lng', 'zonaWaktu'],
  ]

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    const masalah = periksa(KOLOM[langkah])
    if (masalah) {
      setGalat(masalah)
      return
    }
    setGalat(null)
    if (langkah < 2) {
      setLangkah(langkah + 1)
      return
    }
    setMemproses(true)
    try {
      const res = await kirimSetupAction(data())
      if (!res.ok) {
        setGalat(res.error)
        setMemproses(false)
        return
      }
      // Muat penuh agar halaman admin membaca cookie sesi yang baru.
      window.location.assign(res.status === 'masuk' ? '/admin' : '/masuk')
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Setup gagal')
      setMemproses(false)
    }
  }

  const sebagaiInput = provinsiGagal || kabkotaGagal

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoSiMasjid size={36} />
            <span className="font-serif text-lg font-bold tracking-tight text-foreground">
              Pengaturan awal SiMasjid
            </span>
          </div>
          <span className="rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold text-primary">
            Langkah {langkah + 1} dari 3
          </span>
        </header>

        <ol
          aria-label="Tahapan pengaturan awal"
          className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3 shadow-xs sm:gap-4 sm:px-5"
        >
          {JUDUL.map((namaLangkah, idx) => {
            const selesai = idx < langkah
            const aktif = idx === langkah
            return (
              <li
                key={namaLangkah}
                aria-current={aktif ? 'step' : undefined}
                className="flex items-center gap-2 text-xs sm:text-sm"
              >
                <span
                  aria-hidden="true"
                  className={
                    selesai
                      ? 'flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground'
                      : aktif
                        ? 'flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-brass bg-sidebar text-xs font-bold text-sidebar-foreground'
                        : 'flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground'
                  }
                >
                  {selesai ? <Check className="size-3.5" /> : idx + 1}
                </span>
                <span
                  className={
                    aktif
                      ? 'truncate font-semibold text-foreground'
                      : selesai
                        ? 'truncate font-medium text-foreground'
                        : 'truncate text-muted-foreground'
                  }
                >
                  {idx + 1}. {namaLangkah}
                </span>
              </li>
            )
          })}
        </ol>

        <Card className="mx-auto w-full max-w-xl shadow-sm">
          <CardHeader>
            <CardTitle>
              <h1
                ref={judul}
                tabIndex={-1}
                className="font-serif text-2xl font-bold tracking-tight outline-none"
              >
                {JUDUL[langkah]}
              </h1>
            </CardTitle>
            <CardDescription>
              {langkah === 0 &&
                'Akun ini menjadi admin pertama dan satu-satunya dari setup'}
              {langkah === 1 && 'Nama dan alamat tampil di layar TV'}
              {langkah === 2 &&
                'Dipakai untuk mengambil jadwal salat otomatis dari Kemenag RI sesuai kota/kabupaten masjid.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={kirim} noValidate className="grid gap-4">
              {galat && (
                <Alert
                  variant="destructive"
                  ref={pesan}
                  tabIndex={-1}
                  className="outline-none focus-visible:ring-2"
                >
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription>{galat}</AlertDescription>
                </Alert>
              )}

              {langkah === 0 && (
                <>
                  <Kolom id="nama" label="Nama lengkap">
                    <Input
                      id="nama"
                      autoComplete="name"
                      required
                      className="min-h-11"
                      value={f.nama}
                      onChange={ubah('nama')}
                    />
                  </Kolom>
                  <Kolom id="email" label="Email">
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      className="min-h-11"
                      value={f.email}
                      onChange={ubah('email')}
                    />
                  </Kolom>
                  <Kolom
                    id="kata-sandi"
                    label="Kata sandi (minimal 10 karakter)"
                  >
                    <Input
                      id="kata-sandi"
                      type="password"
                      autoComplete="new-password"
                      required
                      className="min-h-11"
                      value={f.kataSandi}
                      onChange={ubah('kataSandi')}
                    />
                  </Kolom>
                </>
              )}

              {langkah === 1 && (
                <>
                  <Kolom id="nama-masjid" label="Nama masjid">
                    <Input
                      id="nama-masjid"
                      required
                      className="min-h-11"
                      value={f.namaMasjid}
                      onChange={ubah('namaMasjid')}
                    />
                  </Kolom>
                  <Kolom id="alamat" label="Alamat">
                    <Input
                      id="alamat"
                      autoComplete="street-address"
                      required
                      className="min-h-11"
                      value={f.alamat}
                      onChange={ubah('alamat')}
                    />
                  </Kolom>
                </>
              )}

              {langkah === 2 && (
                <>
                  {sebagaiInput && (
                    <Alert variant="warning">
                      <AlertCircle className="size-4" aria-hidden="true" />
                      <AlertDescription>{PESAN_DAFTAR_GAGAL}</AlertDescription>
                    </Alert>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Kolom id="provinsi" label="Provinsi">
                      {provinsiGagal ? (
                        <Input
                          id="provinsi"
                          className="min-h-11"
                          value={f.provinsi}
                          onChange={(e) => pilihProvinsi(e.target.value)}
                        />
                      ) : (
                        <select
                          id="provinsi"
                          className={kelasSelect}
                          disabled={provinsi === null}
                          value={f.provinsi}
                          onChange={(e) => pilihProvinsi(e.target.value)}
                        >
                          <option value="">
                            {provinsi === null
                              ? 'Memuat daftar…'
                              : 'Pilih provinsi'}
                          </option>
                          {(provinsi ?? []).map((p) => (
                            <option key={p}>{p}</option>
                          ))}
                        </select>
                      )}
                    </Kolom>
                    <Kolom id="kabkota" label="Kabupaten atau kota">
                      {provinsiGagal || kabkotaGagal ? (
                        <Input
                          id="kabkota"
                          className="min-h-11"
                          value={f.kabkota}
                          onChange={ubah('kabkota')}
                        />
                      ) : (
                        <select
                          id="kabkota"
                          className={kelasSelect}
                          disabled={kabkota.length === 0}
                          value={f.kabkota}
                          onChange={ubah('kabkota')}
                        >
                          <option value="">Pilih kabupaten atau kota</option>
                          {kabkota.map((k) => (
                            <option key={k}>{k}</option>
                          ))}
                        </select>
                      )}
                    </Kolom>
                  </div>
                  <div className="grid gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full"
                      onClick={pakaiLokasi}
                    >
                      <MapPin className="size-4" aria-hidden="true" />
                      <span>Pakai lokasi saya</span>
                    </Button>
                    {infoLokasi && (
                      <div
                        role="status"
                        className="flex items-center gap-2 rounded-lg border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3 py-2 text-sm text-[var(--semantic-masuk-fg)]"
                      >
                        <CheckCircle2
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{infoLokasi}</span>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Kolom id="lat" label="Lintang">
                      <Input
                        id="lat"
                        inputMode="decimal"
                        required
                        className="min-h-11 tabular-nums"
                        value={f.lat}
                        onChange={ubah('lat')}
                      />
                    </Kolom>
                    <Kolom id="lng" label="Bujur">
                      <Input
                        id="lng"
                        inputMode="decimal"
                        required
                        className="min-h-11 tabular-nums"
                        value={f.lng}
                        onChange={ubah('lng')}
                      />
                    </Kolom>
                  </div>
                  <Kolom id="zona" label="Zona waktu">
                    <select
                      id="zona"
                      className={kelasSelect}
                      value={f.zonaWaktu}
                      onChange={ubah('zonaWaktu')}
                    >
                      {ZONA.map((z) => (
                        <option key={z} value={z}>
                          {LABEL_ZONA[z]}
                        </option>
                      ))}
                    </select>
                  </Kolom>
                </>
              )}

              <div className="flex justify-between gap-2 pt-2">
                {langkah > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 px-5"
                    onClick={() => {
                      setGalat(null)
                      setLangkah(langkah - 1)
                    }}
                  >
                    Kembali
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  type="submit"
                  className="min-h-11 px-6"
                  disabled={memproses}
                >
                  {langkah < 2 ? 'Lanjutkan' : 'Selesaikan setup'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function Kolom({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  )
}
