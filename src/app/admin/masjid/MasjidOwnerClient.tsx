'use client'

import { Building2, Check, ExternalLink, Plus, Tv, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { MAKS_MASJID_PER_OWNER } from '#/lib/masjid/batas'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Badge } from '@/components/ui/badge'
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
import { SelectNative } from '@/components/ui/native-select'
import { buatMasjidBaruAction, pilihMasjidAktifAction } from '../actions-masjid'

export type RingkasanMasjidOwner = {
  id: number
  slug: string
  nama: string
  alamat: string
  provinsi: string | null
  kabkota: string | null
  zonaWaktu: string
  jumlahPengurus: number
}

export function MasjidOwnerClient({
  daftarMasjid,
  masjidAktifId,
}: {
  daftarMasjid: RingkasanMasjidOwner[]
  masjidAktifId: number
}) {
  const router = useRouter()
  const [nama, setNama] = useState('')
  const [slug, setSlug] = useState('')
  const [alamat, setAlamat] = useState('')
  const [provinsi, setProvinsi] = useState('Sulawesi Selatan')
  const [kabkota, setKabkota] = useState('Kota Makassar')
  const [lat, setLat] = useState('-5.147665')
  const [lng, setLng] = useState('119.432732')
  const [zonaWaktu, setZonaWaktu] = useState<ZonaWaktu>('Asia/Makassar')

  const [sedangSimpan, setSedangSimpan] = useState(false)
  const [sedangPilihId, setSedangPilihId] = useState<number | null>(null)
  const [pesan, setPesan] = useState<{
    jenis: 'ok' | 'galat'
    teks: string
  } | null>(null)

  const kuotaPenuh = daftarMasjid.length >= MAKS_MASJID_PER_OWNER

  async function pilihMasjid(id: number, tujuan: string) {
    setSedangPilihId(id)
    setPesan(null)
    try {
      const res = await pilihMasjidAktifAction(id)
      if (!res.ok) {
        setPesan({ jenis: 'galat', teks: res.error })
        return
      }
      router.push(tujuan)
      router.refresh()
    } finally {
      setSedangPilihId(null)
    }
  }

  async function submitBuatMasjid(e: React.FormEvent) {
    e.preventDefault()
    setSedangSimpan(true)
    setPesan(null)
    try {
      const res = await buatMasjidBaruAction({
        nama,
        slug: slug.trim() || undefined,
        alamat,
        provinsi: provinsi.trim() || null,
        kabkota: kabkota.trim() || null,
        lat: Number(lat),
        lng: Number(lng),
        zonaWaktu,
      })
      if (!res.ok) {
        setPesan({ jenis: 'galat', teks: res.error })
        return
      }
      setNama('')
      setSlug('')
      setAlamat('')
      setPesan({
        jenis: 'ok',
        teks: `Masjid "${res.masjid.nama}" berhasil dibuat dan dipilih sebagai masjid aktif.`,
      })
      router.refresh()
    } finally {
      setSedangSimpan(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Multi-Masjid · Owner
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-foreground">
            Kelola Masjid
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sebagai Owner, Anda dapat mengelola hingga{' '}
            <strong>{MAKS_MASJID_PER_OWNER} masjid</strong> dan menunjuk Admin
            masing-masing.
          </p>
        </div>
        <Badge
          variant={kuotaPenuh ? 'secondary' : 'default'}
          className="px-3 py-1.5 text-sm"
        >
          {daftarMasjid.length} / {MAKS_MASJID_PER_OWNER} masjid terpakai
        </Badge>
      </div>

      {pesan && (
        <div
          role="status"
          aria-live="polite"
          className={
            pesan.jenis === 'ok'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive'
          }
        >
          {pesan.teks}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {daftarMasjid.map((m) => {
          const aktif = m.id === masjidAktifId
          const urlTv = m.id === 1 ? '/tv' : `/tv/${m.slug}`
          const urlPublik = m.id === 1 ? '/' : `/m/${m.slug}`
          return (
            <Card
              key={m.id}
              className={
                aktif
                  ? 'border-primary ring-1 ring-primary/30'
                  : 'border-border'
              }
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate font-serif text-lg">
                      {m.nama}
                    </CardTitle>
                    <CardDescription className="mt-0.5 truncate text-xs">
                      {m.alamat}
                    </CardDescription>
                  </div>
                  {aktif && (
                    <Badge className="shrink-0">
                      <Check className="mr-1 size-3" aria-hidden="true" />
                      Aktif
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p>
                    Wilayah: <strong>{m.kabkota ?? 'Belum diatur'}</strong> (
                    {m.zonaWaktu})
                  </p>
                  <p>
                    Slug URL:{' '}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                      {m.slug}
                    </code>
                  </p>
                  <p className="inline-flex items-center gap-1">
                    <Users className="size-3.5" aria-hidden="true" />
                    <span>{m.jumlahPengurus} pengurus terdaftar</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <a
                    href={urlTv}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-muted"
                  >
                    <Tv className="size-3.5 text-primary" aria-hidden="true" />
                    <span>Layar TV</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                  <a
                    href={urlPublik}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-2.5 font-medium text-foreground hover:bg-muted"
                  >
                    <span>Halaman publik</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={aktif ? 'secondary' : 'default'}
                    className="min-h-11"
                    disabled={sedangPilihId === m.id}
                    onClick={() => void pilihMasjid(m.id, '/admin')}
                  >
                    {aktif ? 'Ke Beranda' : 'Kelola masjid'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    disabled={sedangPilihId === m.id}
                    onClick={() =>
                      void pilihMasjid(
                        m.id,
                        '/admin/pengaturan#pengurus-masjid',
                      )
                    }
                  >
                    Atur Admin
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="size-5 text-primary" aria-hidden="true" />
            <CardTitle className="font-serif text-xl">
              Tambah masjid baru
            </CardTitle>
          </div>
          <CardDescription>
            Setiap masjid memiliki jadwal salat, tema TV, konten, kas, perangkat
            TV, dan admin yang terpisah sepenuhnya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {kuotaPenuh ? (
            <p className="rounded-lg border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              Kuota maksimal <strong>{MAKS_MASJID_PER_OWNER} masjid</strong>{' '}
              untuk akun Owner Anda sudah terpenuhi.
            </p>
          ) : (
            <form onSubmit={submitBuatMasjid} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-nama">Nama masjid</Label>
                  <Input
                    id="masjid-nama"
                    required
                    placeholder="Masjid Al-Ikhlas"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-slug">
                    Slug URL (opsional, otomatis dari nama)
                  </Label>
                  <Input
                    id="masjid-slug"
                    placeholder="masjid-al-ikhlas"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="min-h-11 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="masjid-alamat">Alamat singkat</Label>
                <Input
                  id="masjid-alamat"
                  required
                  placeholder="Jl. Merdeka No. 12, Makassar"
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="min-h-11"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-provinsi">Provinsi (Kemenag)</Label>
                  <Input
                    id="masjid-provinsi"
                    value={provinsi}
                    onChange={(e) => setProvinsi(e.target.value)}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-kabkota">Kabupaten / Kota</Label>
                  <Input
                    id="masjid-kabkota"
                    value={kabkota}
                    onChange={(e) => setKabkota(e.target.value)}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-zona">Zona waktu</Label>
                  <SelectNative
                    id="masjid-zona"
                    value={zonaWaktu}
                    onChange={(e) => setZonaWaktu(e.target.value as ZonaWaktu)}
                    className="bg-background"
                  >
                    <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                    <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                    <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
                  </SelectNative>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-lat">Lintang (Latitude)</Label>
                  <Input
                    id="masjid-lat"
                    type="number"
                    step="any"
                    required
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="masjid-lng">Bujur (Longitude)</Label>
                  <Input
                    id="masjid-lng"
                    type="number"
                    step="any"
                    required
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="min-h-11"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="min-h-11"
                disabled={sedangSimpan}
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>
                  {sedangSimpan ? 'Membuat masjid…' : 'Buat masjid baru'}
                </span>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
