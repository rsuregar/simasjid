'use client'

import { AlertCircle, History, Pencil, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { KasKategori, KasPos } from '#/lib/db/schema'
import type { DataHalamanKas } from '#/lib/kas/baca'
import {
  formatRibuan,
  formatRupiah,
  jumlahMelebihiBatas,
  parseJumlah,
} from '#/lib/kas/format'
import type { JenisTransaksi } from '#/lib/kas/hitung'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { simpanKategoriKasAction, simpanPosKasAction } from '../actions-m4'
import { formatTanggalPendek, formatWaktuZona } from '../format'

export type PropsPengaturanKas = {
  pos: KasPos[]
  kategori: KasKategori[]
  hariIni: string
  zona: ZonaWaktu
  bisaUbahSaldoAwal: boolean
  auditSaldoAwal: DataHalamanKas['auditSaldoAwal']
}

const kelasSelect =
  'min-h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm'

export function PengaturanKas({
  pos,
  kategori,
  hariIni,
  zona,
  bisaUbahSaldoAwal,
  auditSaldoAwal,
}: PropsPengaturanKas) {
  const router = useRouter()

  const [status, setStatus] = useState('')
  const [galatPos, setGalatPos] = useState<string | null>(null)
  const [simpanPos, setSimpanPos] = useState(false)
  const alertPosRef = useRef<HTMLDivElement>(null)

  const [posEditId, setPosEditId] = useState<number | undefined>(undefined)
  const [posNama, setPosNama] = useState('')
  const [posSaldoAwal, setPosSaldoAwal] = useState('0')
  const [posTanggal, setPosTanggal] = useState('')
  const [posAktif, setPosAktif] = useState(true)

  const [galatKategori, setGalatKategori] = useState<string | null>(null)
  const [simpanKat, setSimpanKat] = useState(false)
  const alertKatRef = useRef<HTMLDivElement>(null)

  const [katEditId, setKatEditId] = useState<number | undefined>(undefined)
  const [katNama, setKatNama] = useState('')
  const [katJenis, setKatJenis] = useState<'masuk' | 'keluar'>('masuk')
  const [katAktif, setKatAktif] = useState(true)

  useEffect(() => {
    if (galatPos) alertPosRef.current?.focus()
  }, [galatPos])

  useEffect(() => {
    if (galatKategori) alertKatRef.current?.focus()
  }, [galatKategori])

  const posAsliEdit =
    posEditId !== undefined ? pos.find((p) => p.id === posEditId) : undefined
  const saldoAwalTerkunci = Boolean(posAsliEdit && !bisaUbahSaldoAwal)

  function mulaiUbahPos(p: KasPos) {
    setGalatPos(null)
    setPosEditId(p.id)
    setPosNama(p.nama)
    setPosSaldoAwal(formatRibuan(String(p.saldoAwal)))
    setPosTanggal(p.saldoAwalTanggal ?? '')
    setPosAktif(p.aktif)
  }

  function resetFormPos() {
    setGalatPos(null)
    setPosEditId(undefined)
    setPosNama('')
    setPosSaldoAwal('0')
    setPosTanggal('')
    setPosAktif(true)
  }

  async function kirimPos(e: React.FormEvent) {
    e.preventDefault()
    if (simpanPos) return
    setGalatPos(null)

    const nama = posNama.trim()
    if (!nama) {
      setGalatPos('Nama pos wajib diisi')
      return
    }

    let nilaiSaldoAwal = 0
    let tanggalSaldoAwal: string | null = null

    if (saldoAwalTerkunci && posAsliEdit) {
      nilaiSaldoAwal = posAsliEdit.saldoAwal
      tanggalSaldoAwal = posAsliEdit.saldoAwalTanggal
    } else {
      if (jumlahMelebihiBatas(posSaldoAwal)) {
        setGalatPos('Saldo awal terlalu besar')
        return
      }
      const parsed = posSaldoAwal.trim() === '' ? 0 : parseJumlah(posSaldoAwal)
      if (parsed === null) {
        setGalatPos('Saldo awal harus bilangan bulat dalam Rupiah')
        return
      }
      nilaiSaldoAwal = parsed
      tanggalSaldoAwal = posTanggal.trim() || null
    }

    setSimpanPos(true)
    try {
      const res = await simpanPosKasAction({
        id: posEditId,
        nama,
        saldoAwal: nilaiSaldoAwal,
        saldoAwalTanggal: tanggalSaldoAwal,
        aktif: posAktif,
      })
      if (!res.ok) {
        setGalatPos(res.error)
        return
      }
      setStatus(
        posEditId === undefined
          ? `Pos ${res.pos.nama} ditambahkan`
          : `Pos ${res.pos.nama} disimpan`,
      )
      resetFormPos()
      router.refresh()
    } catch {
      setGalatPos('Gagal menyimpan pos kas. Coba lagi sebentar lagi')
    } finally {
      setSimpanPos(false)
    }
  }

  function mulaiUbahKategori(k: KasKategori) {
    setGalatKategori(null)
    setKatEditId(k.id)
    setKatNama(k.nama)
    setKatJenis((k.jenis as JenisTransaksi) === 'keluar' ? 'keluar' : 'masuk')
    setKatAktif(k.aktif)
  }

  function resetFormKategori() {
    setGalatKategori(null)
    setKatEditId(undefined)
    setKatNama('')
    setKatJenis('masuk')
    setKatAktif(true)
  }

  async function kirimKategori(e: React.FormEvent) {
    e.preventDefault()
    if (simpanKat) return
    setGalatKategori(null)

    const nama = katNama.trim()
    if (!nama) {
      setGalatKategori('Nama kategori wajib diisi')
      return
    }

    setSimpanKat(true)
    try {
      const res = await simpanKategoriKasAction({
        id: katEditId,
        nama,
        jenis: katJenis,
        aktif: katAktif,
      })
      if (!res.ok) {
        setGalatKategori(res.error)
        return
      }
      setStatus(
        katEditId === undefined
          ? `Kategori ${res.kategori.nama} ditambahkan`
          : `Kategori ${res.kategori.nama} disimpan`,
      )
      resetFormKategori()
      router.refresh()
    } catch {
      setGalatKategori('Gagal menyimpan kategori kas. Coba lagi sebentar lagi')
    } finally {
      setSimpanKat(false)
    }
  }

  async function ubahAktifKategori(k: KasKategori) {
    if (simpanKat) return
    setGalatKategori(null)
    setSimpanKat(true)
    try {
      const res = await simpanKategoriKasAction({
        id: k.id,
        nama: k.nama,
        jenis: k.jenis === 'keluar' ? 'keluar' : 'masuk',
        aktif: !k.aktif,
      })
      if (!res.ok) {
        setGalatKategori(res.error)
        return
      }
      setStatus(
        `Kategori ${res.kategori.nama} ${res.kategori.aktif ? 'diaktifkan' : 'dinonaktifkan'}`,
      )
      router.refresh()
    } catch {
      setGalatKategori('Gagal memperbarui status kategori')
    } finally {
      setSimpanKat(false)
    }
  }

  const kategoriMasuk = kategori.filter((k) => k.jenis === 'masuk')
  const kategoriKeluar = kategori.filter((k) => k.jenis === 'keluar')

  return (
    <div className="grid min-w-0 gap-6">
      <div role="status" aria-live="polite" className="sr-only">
        {status}
      </div>
      {status && (
        <p className="rounded-lg border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3.5 py-2 text-sm font-medium text-[var(--semantic-masuk-fg)]">
          {status}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>
              <h2 className="font-serif text-lg font-bold">Pos kas</h2>
            </CardTitle>
            <CardDescription>
              Kelompok dana seperti Kas Umum, Rekening Bank, atau Pembangunan.
              Pos yang dinonaktifkan harus bersaldo nol.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <ul className="grid gap-2.5" aria-label="Daftar pos kas">
              {pos.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {p.nama}
                      </span>
                      <Badge variant={p.aktif ? 'default' : 'secondary'}>
                        {p.aktif ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Saldo awal {formatRupiah(p.saldoAwal)}
                      {p.saldoAwalTanggal
                        ? ` · per ${formatTanggalPendek(p.saldoAwalTanggal)}`
                        : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    onClick={() => mulaiUbahPos(p)}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    <span>Ubah pos</span>
                  </Button>
                </li>
              ))}
            </ul>

            <form
              onSubmit={kirimPos}
              noValidate
              className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4"
            >
              <h3 className="text-sm font-semibold text-foreground">
                {posAsliEdit
                  ? `Ubah pos: ${posAsliEdit.nama}`
                  : 'Tambah pos baru'}
              </h3>

              {galatPos && (
                <Alert
                  variant="destructive"
                  ref={alertPosRef}
                  tabIndex={-1}
                  role="alert"
                  className="outline-none focus-visible:ring-2"
                >
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription>{galatPos}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-1.5">
                <Label htmlFor="pos-nama">Nama pos</Label>
                <Input
                  id="pos-nama"
                  className="min-h-11 bg-card"
                  maxLength={80}
                  value={posNama}
                  onChange={(e) => setPosNama(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="pos-saldo-awal">Saldo awal (Rp)</Label>
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
                    >
                      Rp
                    </span>
                    <Input
                      id="pos-saldo-awal"
                      type="text"
                      inputMode="numeric"
                      className="min-h-11 bg-card pl-10 tabular-nums"
                      disabled={saldoAwalTerkunci}
                      value={posSaldoAwal}
                      onChange={(e) =>
                        setPosSaldoAwal(formatRibuan(e.target.value))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label htmlFor="pos-saldo-tanggal">
                    Tanggal saldo awal (opsional)
                  </Label>
                  <Input
                    id="pos-saldo-tanggal"
                    type="date"
                    max={hariIni}
                    className="min-h-11 bg-card"
                    disabled={saldoAwalTerkunci}
                    value={posTanggal}
                    onChange={(e) => setPosTanggal(e.target.value)}
                  />
                </div>
              </div>

              {saldoAwalTerkunci && (
                <p className="text-xs text-[var(--semantic-warning-fg)]">
                  Hanya admin yang dapat mengubah saldo awal pos yang sudah ada.
                </p>
              )}

              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={posAktif}
                  onChange={(e) => setPosAktif(e.target.checked)}
                  className="size-5 accent-primary"
                />
                <span>Pos aktif untuk transaksi</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  className="min-h-11"
                  aria-busy={simpanPos}
                >
                  {simpanPos ? (
                    'Menyimpan…'
                  ) : posAsliEdit ? (
                    'Simpan perubahan pos'
                  ) : (
                    <>
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Tambah pos</span>
                    </>
                  )}
                </Button>
                {posAsliEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={resetFormPos}
                  >
                    Batal ubah
                  </Button>
                )}
              </div>
            </form>

            {auditSaldoAwal.length > 0 && (
              <div className="space-y-2 border-t border-border pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  <History className="size-3.5" aria-hidden="true" />
                  <span>Riwayat perubahan saldo awal</span>
                </h3>
                <ul className="grid gap-2 text-xs text-muted-foreground">
                  {auditSaldoAwal.slice(0, 8).map((a, idx) => (
                    <li
                      key={`${a.waktuIso}-${idx}`}
                      className="rounded-md bg-muted/40 px-3 py-2 tabular-nums"
                    >
                      <span className="font-semibold text-foreground">
                        {a.posNama}
                      </span>{' '}
                      ·{' '}
                      {a.saldoAwalLama !== null
                        ? formatRupiah(a.saldoAwalLama)
                        : '-'}
                      {' → '}
                      {formatRupiah(a.saldoAwalBaru)} · {a.olehNama ?? 'Admin'}{' '}
                      · {formatWaktuZona(a.waktuIso, zona)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>
              <h2 className="font-serif text-lg font-bold">Kategori kas</h2>
            </CardTitle>
            <CardDescription>
              Kelola kategori pemasukan dan pengeluaran. Kategori yang
              dinonaktifkan tetap tersimpan pada riwayat lama.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <KelompokKategori
                judul="Pemasukan"
                daftar={kategoriMasuk}
                padaUbah={mulaiUbahKategori}
                padaToggle={ubahAktifKategori}
                sibuk={simpanKat}
              />
              <KelompokKategori
                judul="Pengeluaran"
                daftar={kategoriKeluar}
                padaUbah={mulaiUbahKategori}
                padaToggle={ubahAktifKategori}
                sibuk={simpanKat}
              />
            </div>

            <form
              onSubmit={kirimKategori}
              noValidate
              className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4"
            >
              <h3 className="text-sm font-semibold text-foreground">
                {katEditId !== undefined
                  ? 'Ubah kategori'
                  : 'Tambah kategori baru'}
              </h3>

              {galatKategori && (
                <Alert
                  variant="destructive"
                  ref={alertKatRef}
                  tabIndex={-1}
                  role="alert"
                  className="outline-none focus-visible:ring-2"
                >
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription>{galatKategori}</AlertDescription>
                </Alert>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="kat-nama">Nama kategori</Label>
                  <Input
                    id="kat-nama"
                    className="min-h-11 bg-card"
                    maxLength={80}
                    value={katNama}
                    onChange={(e) => setKatNama(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="kat-jenis">Jenis kategori</Label>
                  <select
                    id="kat-jenis"
                    className={kelasSelect}
                    disabled={katEditId !== undefined}
                    value={katJenis}
                    onChange={(e) =>
                      setKatJenis(
                        e.target.value === 'keluar' ? 'keluar' : 'masuk',
                      )
                    }
                  >
                    <option value="masuk">Pemasukan</option>
                    <option value="keluar">Pengeluaran</option>
                  </select>
                </div>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={katAktif}
                  onChange={(e) => setKatAktif(e.target.checked)}
                  className="size-5 accent-primary"
                />
                <span>Kategori aktif</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  className="min-h-11"
                  aria-busy={simpanKat}
                >
                  {simpanKat ? (
                    'Menyimpan…'
                  ) : katEditId !== undefined ? (
                    'Simpan perubahan kategori'
                  ) : (
                    <>
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Tambah kategori</span>
                    </>
                  )}
                </Button>
                {katEditId !== undefined && (
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={resetFormKategori}
                  >
                    Batal ubah
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function KelompokKategori({
  judul,
  daftar,
  padaUbah,
  padaToggle,
  sibuk,
}: {
  judul: string
  daftar: KasKategori[]
  padaUbah: (k: KasKategori) => void
  padaToggle: (k: KasKategori) => void
  sibuk: boolean
}) {
  return (
    <div className="space-y-2.5">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {judul}
      </h3>
      <ul className="grid gap-2" aria-label={`Daftar kategori ${judul}`}>
        {daftar.map((k) => (
          <li
            key={k.id}
            className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-sm font-semibold text-foreground">
                  {k.nama}
                </span>
                {k.kode === 'infaq-jumat' && (
                  <p className="text-xs text-muted-foreground">
                    Dipakai untuk angka Infaq Jumat di TV
                  </p>
                )}
              </div>
              <Badge variant={k.aktif ? 'default' : 'secondary'}>
                {k.aktif ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => padaUbah(k)}
              >
                Ubah
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11"
                disabled={sibuk}
                onClick={() => void padaToggle(k)}
              >
                {k.aktif ? 'Nonaktifkan' : 'Aktifkan'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
