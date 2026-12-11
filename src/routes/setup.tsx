import { useEffect, useRef, useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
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

const statusSetup = createServerFn({ method: 'GET' }).handler(async () => {
  const { db } = await import('#/lib/db/client')
  const { sudahSetup } = await import('#/lib/setup/setup')
  return sudahSetup(db)
})

const daftarProvinsi = createServerFn({ method: 'GET' }).handler(async () => {
  const { ambilProvinsi } = await import('#/lib/equran/client')
  try {
    return { ok: true as const, daftar: await ambilProvinsi() }
  } catch (err) {
    console.warn('[setup] daftar provinsi gagal dimuat', err)
    return { ok: false as const, daftar: [] as string[] }
  }
})

const daftarKabkota = createServerFn({ method: 'POST' })
  .validator((d: { provinsi: string }) => ({ provinsi: String(d.provinsi) }))
  .handler(async ({ data }) => {
    const { ambilKabkota } = await import('#/lib/equran/client')
    try {
      return { ok: true as const, daftar: await ambilKabkota(data.provinsi) }
    } catch (err) {
      console.warn('[setup] daftar kab/kota gagal dimuat', err)
      return { ok: false as const, daftar: [] as string[] }
    }
  })

type HasilKirim = { status: 'sudah-setup' | 'masuk' | 'belum-masuk' }

const kirimSetup = createServerFn({ method: 'POST' })
  .validator((d: unknown) => d)
  .handler(async ({ data }): Promise<HasilKirim> => {
    const lulus = SkemaSetup.safeParse(data)
    if (!lulus.success) throw new Error(lulus.error.issues[0].message)
    const { db } = await import('#/lib/db/client')
    const { selesaikanSetup } = await import('#/lib/setup/setup')
    let hasil
    try {
      hasil = await selesaikanSetup(db, lulus.data)
    } catch (err) {
      console.error('[setup] galat tak terduga', err)
      throw new Error('Setup gagal. Coba lagi sebentar lagi')
    }
    if (!hasil.ok) return { status: 'sudah-setup' }
    try {
      const { getAuth } = await import('#/lib/auth/auth')
      const auth = await getAuth()
      await auth.api.signInEmail({
        body: { email: lulus.data.email, password: lulus.data.kataSandi },
      })
      return { status: 'masuk' }
    } catch (err) {
      console.error('[setup] masuk otomatis gagal', err)
      return { status: 'belum-masuk' }
    }
  })

export const Route = createFileRoute('/setup')({
  // Tidak ada cara membuat admin kedua lewat setup.
  beforeLoad: async () => {
    if (await statusSetup()) throw redirect({ to: '/masuk' })
  },
  component: Setup,
})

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
  'h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30'

const angka = (s: string) =>
  s.trim() === '' ? NaN : Number(s.replace(',', '.'))

function Setup() {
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

  const [provinsi, setProvinsi] = useState<string[] | null>(null) // null = memuat
  const [provinsiGagal, setProvinsiGagal] = useState(false)
  const [kabkota, setKabkota] = useState<string[]>([])
  const [kabkotaGagal, setKabkotaGagal] = useState(false)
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

  useEffect(() => {
    if (langkah !== 2 || provinsi !== null) return
    void daftarProvinsi().then((r) => {
      setProvinsi(r.daftar)
      setProvinsiGagal(!r.ok)
    })
  }, [langkah, provinsi])

  async function pilihProvinsi(nilai: string) {
    setF((s) => ({
      ...s,
      provinsi: nilai,
      kabkota: '',
      zonaWaktu: nilai ? zonaDariProvinsi(nilai) : s.zonaWaktu,
    }))
    setKabkota([])
    setKabkotaGagal(false)
    if (!nilai || provinsiGagal) return
    const r = await daftarKabkota({ data: { provinsi: nilai } })
    setKabkota(r.daftar)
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
      const { status } = await kirimSetup({ data: data() })
      // Muat penuh agar halaman admin membaca cookie sesi yang baru.
      window.location.assign(status === 'masuk' ? '/admin' : '/masuk')
    } catch (err) {
      setGalat(err instanceof Error ? err.message : 'Setup gagal')
      setMemproses(false)
    }
  }

  const sebagaiInput = provinsiGagal || kabkotaGagal

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-sm text-muted-foreground">
            Langkah {langkah + 1} dari 3
          </p>
          <CardTitle>
            <h1 ref={judul} tabIndex={-1} className="text-xl outline-none">
              {JUDUL[langkah]}
            </h1>
          </CardTitle>
          <CardDescription>
            {langkah === 0 &&
              'Akun ini menjadi admin pertama dan satu-satunya dari setup'}
            {langkah === 1 && 'Nama dan alamat tampil di layar TV'}
            {langkah === 2 && 'Dipakai untuk mengambil jadwal salat'}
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
                    value={f.email}
                    onChange={ubah('email')}
                  />
                </Kolom>
                <Kolom id="kata-sandi" label="Kata sandi (minimal 10 karakter)">
                  <Input
                    id="kata-sandi"
                    type="password"
                    autoComplete="new-password"
                    required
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
                    value={f.namaMasjid}
                    onChange={ubah('namaMasjid')}
                  />
                </Kolom>
                <Kolom id="alamat" label="Alamat">
                  <Input
                    id="alamat"
                    autoComplete="street-address"
                    required
                    value={f.alamat}
                    onChange={ubah('alamat')}
                  />
                </Kolom>
              </>
            )}

            {langkah === 2 && (
              <>
                {sebagaiInput && (
                  <Alert>
                    <AlertDescription>{PESAN_DAFTAR_GAGAL}</AlertDescription>
                  </Alert>
                )}
                <Kolom id="provinsi" label="Provinsi">
                  {provinsiGagal ? (
                    <Input
                      id="provinsi"
                      value={f.provinsi}
                      onChange={(e) => void pilihProvinsi(e.target.value)}
                    />
                  ) : (
                    <select
                      id="provinsi"
                      className={kelasSelect}
                      disabled={provinsi === null}
                      value={f.provinsi}
                      onChange={(e) => void pilihProvinsi(e.target.value)}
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
                <div className="grid grid-cols-2 gap-4">
                  <Kolom id="lat" label="Lintang">
                    <Input
                      id="lat"
                      inputMode="decimal"
                      required
                      value={f.lat}
                      onChange={ubah('lat')}
                    />
                  </Kolom>
                  <Kolom id="lng" label="Bujur">
                    <Input
                      id="lng"
                      inputMode="decimal"
                      required
                      value={f.lng}
                      onChange={ubah('lng')}
                    />
                  </Kolom>
                </div>
                <div className="grid gap-1">
                  <Button type="button" variant="outline" onClick={pakaiLokasi}>
                    Pakai lokasi saya
                  </Button>
                  {infoLokasi && (
                    <p role="status" className="text-sm text-muted-foreground">
                      {infoLokasi}
                    </p>
                  )}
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

            <div className="flex justify-between gap-2">
              {langkah > 0 ? (
                <Button
                  type="button"
                  variant="outline"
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
              <Button type="submit" disabled={memproses}>
                {langkah < 2 ? 'Lanjutkan' : 'Selesaikan setup'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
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
