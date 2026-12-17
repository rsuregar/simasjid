'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { SkemaJadwalPengaturan } from '#/lib/admin/skema'
import type { InputJadwalPengaturan } from '#/lib/admin/skema'
import type {
  IqamahMenit,
  JadwalHari,
  KoreksiMenit,
  NamaWaktu,
  WaktuSalatWajib,
} from '#/lib/jadwal/types'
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
  ambilUlangJadwalAction,
  simpanJadwalPengaturanAction,
} from '../actions'

const DAFTAR_KOREKSI: { kunci: NamaWaktu; label: string }[] = [
  { kunci: 'imsak', label: 'Imsak' },
  { kunci: 'subuh', label: 'Subuh' },
  { kunci: 'terbit', label: 'Terbit' },
  { kunci: 'dhuha', label: 'Dhuha' },
  { kunci: 'dzuhur', label: 'Dzuhur' },
  { kunci: 'ashar', label: 'Ashar' },
  { kunci: 'maghrib', label: 'Maghrib' },
  { kunci: 'isya', label: 'Isya' },
]

const DAFTAR_IQAMAH: { kunci: WaktuSalatWajib; label: string }[] = [
  { kunci: 'subuh', label: 'Subuh' },
  { kunci: 'dzuhur', label: 'Dzuhur' },
  { kunci: 'ashar', label: 'Ashar' },
  { kunci: 'maghrib', label: 'Maghrib' },
  { kunci: 'isya', label: 'Isya' },
]

export type MasjidJadwalData = {
  koreksiMenit: KoreksiMenit
  iqamahMenit: IqamahMenit
  durasiSalatMenit: number
  durasiJumatMenit: number
  koreksiHijriah: number
  ramadanSelisihHari: number
}

type FormState = {
  koreksi: Record<NamaWaktu, string>
  iqamah: Record<WaktuSalatWajib, string>
  durasiSalatMenit: string
  durasiJumatMenit: string
  koreksiHijriah: string
  ramadanSelisihHari: string
}

type GalatRingkasan = { id: string; pesan: string }

function buatFormState(masjid: MasjidJadwalData): FormState {
  return {
    koreksi: {
      imsak: String(masjid.koreksiMenit.imsak ?? 0),
      subuh: String(masjid.koreksiMenit.subuh ?? 0),
      terbit: String(masjid.koreksiMenit.terbit ?? 0),
      dhuha: String(masjid.koreksiMenit.dhuha ?? 0),
      dzuhur: String(masjid.koreksiMenit.dzuhur ?? 0),
      ashar: String(masjid.koreksiMenit.ashar ?? 0),
      maghrib: String(masjid.koreksiMenit.maghrib ?? 0),
      isya: String(masjid.koreksiMenit.isya ?? 0),
    },
    iqamah: {
      subuh: String(masjid.iqamahMenit.subuh),
      dzuhur: String(masjid.iqamahMenit.dzuhur),
      ashar: String(masjid.iqamahMenit.ashar),
      maghrib: String(masjid.iqamahMenit.maghrib),
      isya: String(masjid.iqamahMenit.isya),
    },
    durasiSalatMenit: String(masjid.durasiSalatMenit),
    durasiJumatMenit: String(masjid.durasiJumatMenit),
    koreksiHijriah: String(masjid.koreksiHijriah),
    ramadanSelisihHari: String(masjid.ramadanSelisihHari),
  }
}

function parseBulat(s: string): number {
  const t = s.trim()
  if (!/^[+-]?\d+$/.test(t)) return NaN
  return Number(t)
}

function kePayload(f: FormState): InputJadwalPengaturan {
  return {
    koreksiMenit: {
      imsak: parseBulat(f.koreksi.imsak),
      subuh: parseBulat(f.koreksi.subuh),
      terbit: parseBulat(f.koreksi.terbit),
      dhuha: parseBulat(f.koreksi.dhuha),
      dzuhur: parseBulat(f.koreksi.dzuhur),
      ashar: parseBulat(f.koreksi.ashar),
      maghrib: parseBulat(f.koreksi.maghrib),
      isya: parseBulat(f.koreksi.isya),
    },
    iqamahMenit: {
      subuh: parseBulat(f.iqamah.subuh),
      dzuhur: parseBulat(f.iqamah.dzuhur),
      ashar: parseBulat(f.iqamah.ashar),
      maghrib: parseBulat(f.iqamah.maghrib),
      isya: parseBulat(f.iqamah.isya),
    },
    durasiSalatMenit: parseBulat(f.durasiSalatMenit),
    durasiJumatMenit: parseBulat(f.durasiJumatMenit),
    koreksiHijriah: parseBulat(f.koreksiHijriah),
    ramadanSelisihHari: parseBulat(f.ramadanSelisihHari),
  }
}

function idInputDariPath(path: PropertyKey[]): string {
  if (path[0] === 'koreksiMenit' && typeof path[1] === 'string') {
    return `koreksi-${path[1]}`
  }
  if (path[0] === 'iqamahMenit' && typeof path[1] === 'string') {
    return `iqamah-${path[1]}`
  }
  if (path[0] === 'durasiSalatMenit') return 'durasi-salat'
  if (path[0] === 'durasiJumatMenit') return 'durasi-jumat'
  if (path[0] === 'koreksiHijriah') return 'koreksi-hijriah'
  if (path[0] === 'ramadanSelisihHari') return 'ramadan-selisih'
  return 'form-jadwal'
}

function periksaSemua(f: FormState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaJadwalPengaturan.safeParse(kePayload(f))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idInputDariPath(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function formatTanggalTabel(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  const namaHari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const hari = namaHari[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${hari}, ${tanggal}`
}

export function JadwalClient({
  masjid,
  jadwal7HariAwal,
}: {
  masjid: MasjidJadwalData
  jadwal7HariAwal: JadwalHari[]
}) {
  const [jadwal7Hari, setJadwal7Hari] = useState<JadwalHari[]>(jadwal7HariAwal)
  const [awal, setAwal] = useState<FormState>(() => buatFormState(masjid))
  const [form, setForm] = useState<FormState>(() => buatFormState(masjid))

  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [submitFailTick, setSubmitFailTick] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [sedangAmbilUlang, setSedangAmbilUlang] = useState(false)
  const [galatAmbilUlang, setGalatAmbilUlang] = useState<string | null>(null)
  const [statusUmum, setStatusUmum] = useState('')

  const ringkasanRef = useRef<HTMLDivElement>(null)

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awal),
    [form, awal],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan jadwal belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (submitFailTick > 0) {
      ringkasanRef.current?.focus()
    }
  }, [submitFailTick])

  function validasiSatuKolom(id: string, nilaiBerikutnya: FormState) {
    const { kolom } = periksaSemua(nilaiBerikutnya)
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[id]) {
        salinan[id] = kolom[id]
      } else {
        delete salinan[id]
      }
      return salinan
    })
  }

  async function jalankanAmbilUlang() {
    if (sedangAmbilUlang) return
    setSedangAmbilUlang(true)
    setGalatAmbilUlang(null)
    try {
      const hasil = await ambilUlangJadwalAction()
      if (hasil.jadwal7Hari.length > 0) {
        setJadwal7Hari(hasil.jadwal7Hari)
      }
      if (!hasil.ok) {
        setGalatAmbilUlang(hasil.alasan)
      } else {
        setStatusUmum('Jadwal Kemenag diperbarui')
      }
    } catch (err) {
      setGalatAmbilUlang(
        err instanceof Error
          ? err.message
          : 'Gagal mengambil ulang jadwal Kemenag',
      )
    } finally {
      setSedangAmbilUlang(false)
    }
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpan) return
    const { kolom, ringkasan } = periksaSemua(form)
    if (ringkasan.length > 0) {
      setGalatKolom(kolom)
      setRingkasanGalat(ringkasan)
      setStatusUmum('')
      setSubmitFailTick((n) => n + 1)
      return
    }

    setMenyimpan(true)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    try {
      const res = await simpanJadwalPengaturanAction(kePayload(form))
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-jadwal', pesan: res.error }])
        setSubmitFailTick((n) => n + 1)
        return
      }
      setJadwal7Hari(res.jadwal7Hari)
      setAwal(form)
      setStatusUmum('Jadwal tersimpan')
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan jadwal'
      setRingkasanGalat([{ id: 'form-jadwal', pesan }])
      setSubmitFailTick((n) => n + 1)
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pengaturan jadwal</h1>
        <p className="text-sm text-muted-foreground">
          Pratinjau jadwal 7 hari ke depan, koreksi menit, dan durasi iqamah.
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
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              <h2 className="text-base font-semibold">
                Jadwal 7 hari ke depan
              </h2>
            </CardTitle>
            <CardDescription>
              Waktu sudah menerapkan koreksi menit saat ini.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            aria-busy={sedangAmbilUlang}
            onClick={() => void jalankanAmbilUlang()}
          >
            {sedangAmbilUlang
              ? 'Mengambil jadwal…'
              : 'Ambil ulang jadwal Kemenag'}
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          {galatAmbilUlang && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatAmbilUlang}</AlertDescription>
            </Alert>
          )}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Tanggal
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Imsak
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Subuh
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Terbit
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Dhuha
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Dzuhur
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Ashar
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Maghrib
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Isya
                  </th>
                  <th scope="col" className="py-2 pl-2 font-medium">
                    Sumber
                  </th>
                </tr>
              </thead>
              <tbody>
                {jadwal7Hari.map((j) => (
                  <tr
                    key={j.tanggal}
                    data-testid={`baris-jadwal-${j.tanggal}`}
                    className="border-b last:border-b-0"
                  >
                    <td className="py-2 pr-3 font-medium whitespace-nowrap">
                      {formatTanggalTabel(j.tanggal)}
                    </td>
                    <td className="px-2 py-2 tabular-nums">{j.imsak}</td>
                    <td className="px-2 py-2 tabular-nums">{j.subuh}</td>
                    <td className="px-2 py-2 tabular-nums">{j.terbit}</td>
                    <td className="px-2 py-2 tabular-nums">{j.dhuha}</td>
                    <td className="px-2 py-2 tabular-nums">{j.dzuhur}</td>
                    <td className="px-2 py-2 tabular-nums">{j.ashar}</td>
                    <td className="px-2 py-2 tabular-nums">{j.maghrib}</td>
                    <td
                      className="px-2 py-2 tabular-nums"
                      data-testid={`jadwal-isya-${j.tanggal}`}
                    >
                      {j.isya}
                    </td>
                    <td className="py-2 pl-2 whitespace-nowrap">
                      <span
                        className={
                          j.sumber === 'kemenag'
                            ? 'inline-block rounded bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground'
                            : 'inline-block rounded bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive'
                        }
                      >
                        {j.sumber === 'kemenag' ? 'Kemenag' : 'Hitung lokal'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Koreksi dan durasi</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            id="form-jadwal"
            onSubmit={kirim}
            noValidate
            className="grid gap-6"
          >
            {ringkasanGalat.length > 0 && (
              <Alert
                variant="destructive"
                ref={ringkasanRef}
                tabIndex={-1}
                role="alert"
                className="outline-none focus-visible:ring-2"
              >
                <AlertTitle>Periksa isian berikut</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4">
                    {ringkasanGalat.map((g) => (
                      <li key={g.id}>
                        {g.id === 'form-jadwal' ? (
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

            <fieldset className="grid gap-3">
              <legend className="text-sm font-semibold">
                Koreksi menit (−10 sampai +10)
              </legend>
              <p className="text-sm text-muted-foreground">
                Geser waktu yang tampil di TV. Dhuha mengikuti Terbit, dan Imsak
                mengikuti Subuh kecuali diisi terpisah.
              </p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {DAFTAR_KOREKSI.map(({ kunci, label }) => {
                  const id = `koreksi-${kunci}`
                  const pesan = galatKolom[id]
                  return (
                    <div key={kunci} className="grid gap-1.5">
                      <Label htmlFor={id}>Koreksi {label}</Label>
                      <Input
                        id={id}
                        type="text"
                        inputMode="numeric"
                        value={form.koreksi[kunci]}
                        aria-invalid={Boolean(pesan)}
                        aria-describedby={pesan ? `${id}-galat` : undefined}
                        onChange={(e) => {
                          const val = e.target.value
                          setForm((s) => ({
                            ...s,
                            koreksi: { ...s.koreksi, [kunci]: val },
                          }))
                        }}
                        onBlur={() => validasiSatuKolom(id, form)}
                      />
                      {pesan && (
                        <p
                          id={`${id}-galat`}
                          className="text-xs text-destructive"
                        >
                          {pesan}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <fieldset className="grid gap-3">
              <legend className="text-sm font-semibold">
                Jeda iqamah dalam menit (0 sampai 60)
              </legend>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                {DAFTAR_IQAMAH.map(({ kunci, label }) => {
                  const id = `iqamah-${kunci}`
                  const pesan = galatKolom[id]
                  return (
                    <div key={kunci} className="grid gap-1.5">
                      <Label htmlFor={id}>Iqamah {label}</Label>
                      <Input
                        id={id}
                        type="text"
                        inputMode="numeric"
                        value={form.iqamah[kunci]}
                        aria-invalid={Boolean(pesan)}
                        aria-describedby={pesan ? `${id}-galat` : undefined}
                        onChange={(e) => {
                          const val = e.target.value
                          setForm((s) => ({
                            ...s,
                            iqamah: { ...s.iqamah, [kunci]: val },
                          }))
                        }}
                        onBlur={() => validasiSatuKolom(id, form)}
                      />
                      {pesan && (
                        <p
                          id={`${id}-galat`}
                          className="text-xs text-destructive"
                        >
                          {pesan}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="durasi-salat">Durasi salat (5–30 menit)</Label>
                <Input
                  id="durasi-salat"
                  type="text"
                  inputMode="numeric"
                  value={form.durasiSalatMenit}
                  aria-invalid={Boolean(galatKolom['durasi-salat'])}
                  aria-describedby={
                    galatKolom['durasi-salat']
                      ? 'durasi-salat-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, durasiSalatMenit: val }))
                  }}
                  onBlur={() => validasiSatuKolom('durasi-salat', form)}
                />
                {galatKolom['durasi-salat'] && (
                  <p
                    id="durasi-salat-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['durasi-salat']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="durasi-jumat">
                  Durasi salat Jumat (20–90 menit)
                </Label>
                <Input
                  id="durasi-jumat"
                  type="text"
                  inputMode="numeric"
                  value={form.durasiJumatMenit}
                  aria-invalid={Boolean(galatKolom['durasi-jumat'])}
                  aria-describedby={
                    galatKolom['durasi-jumat']
                      ? 'durasi-jumat-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, durasiJumatMenit: val }))
                  }}
                  onBlur={() => validasiSatuKolom('durasi-jumat', form)}
                />
                {galatKolom['durasi-jumat'] && (
                  <p
                    id="durasi-jumat-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['durasi-jumat']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="koreksi-hijriah">
                  Koreksi Hijriah (−2 sampai +2 hari)
                </Label>
                <Input
                  id="koreksi-hijriah"
                  type="text"
                  inputMode="numeric"
                  value={form.koreksiHijriah}
                  aria-invalid={Boolean(galatKolom['koreksi-hijriah'])}
                  aria-describedby={
                    galatKolom['koreksi-hijriah']
                      ? 'koreksi-hijriah-bantuan koreksi-hijriah-galat'
                      : 'koreksi-hijriah-bantuan'
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, koreksiHijriah: val }))
                  }}
                  onBlur={() => validasiSatuKolom('koreksi-hijriah', form)}
                />
                <p
                  id="koreksi-hijriah-bantuan"
                  className="text-xs text-muted-foreground"
                >
                  Geser tanggal Hijriah sesuai hasil rukyat setempat.
                </p>
                {galatKolom['koreksi-hijriah'] && (
                  <p
                    id="koreksi-hijriah-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['koreksi-hijriah']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="ramadan-selisih">
                  Selisih awal Ramadan (hari)
                </Label>
                <Input
                  id="ramadan-selisih"
                  type="text"
                  inputMode="numeric"
                  value={form.ramadanSelisihHari}
                  aria-invalid={Boolean(galatKolom['ramadan-selisih'])}
                  aria-describedby={
                    galatKolom['ramadan-selisih']
                      ? 'ramadan-selisih-bantuan ramadan-selisih-galat'
                      : 'ramadan-selisih-bantuan'
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, ramadanSelisihHari: val }))
                  }}
                  onBlur={() => validasiSatuKolom('ramadan-selisih', form)}
                />
                <p
                  id="ramadan-selisih-bantuan"
                  className="text-xs text-muted-foreground"
                >
                  Geser awal dan akhir Ramadan bila keputusan sidang isbat
                  berbeda dari perkiraan. 0 = ikut perkiraan.
                </p>
                {galatKolom['ramadan-selisih'] && (
                  <p
                    id="ramadan-selisih-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['ramadan-selisih']}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Button type="submit" aria-busy={menyimpan}>
                {menyimpan ? 'Menyimpan…' : 'Simpan jadwal'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
