'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { TombolBroadcastWa } from '#/components/admin/TombolBroadcastWa'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { formatWaPetugasJumat } from '#/lib/broadcast/wa'
import { SkemaPetugasJumat } from '#/lib/admin/skema-m2'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  hapusPetugasJumatAction,
  simpanPetugasJumatAction,
} from '../actions-m2'
import { formatTanggalPendek } from '../format'

export type PetugasJumatItem = {
  id: number
  tanggal: string
  khatib: string
  imam: string
  muadzin: string | null
  tema: string | null
}

type FormPetugasState = {
  tanggal: string
  khatib: string
  imam: string
  muadzin: string
  tema: string
}

type GalatRingkasan = { id: string; pesan: string }

function buatFormKosong(tanggal: string): FormPetugasState {
  return {
    tanggal,
    khatib: '',
    imam: '',
    muadzin: '',
    tema: '',
  }
}

function buatFormDariItem(
  tanggal: string,
  item?: PetugasJumatItem | null,
): FormPetugasState {
  if (!item) return buatFormKosong(tanggal)
  return {
    tanggal: item.tanggal,
    khatib: item.khatib,
    imam: item.imam,
    muadzin: item.muadzin ?? '',
    tema: item.tema ?? '',
  }
}

function idKolomPetugas(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'tanggal') return 'petugas-tanggal'
  if (k === 'khatib') return 'petugas-khatib'
  if (k === 'imam') return 'petugas-imam'
  if (k === 'muadzin') return 'petugas-muadzin'
  if (k === 'tema') return 'petugas-tema'
  return 'form-petugas'
}

function periksaFormPetugas(f: FormPetugasState): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaPetugasJumat.safeParse({
    tanggal: f.tanggal,
    khatib: f.khatib,
    imam: f.imam,
    muadzin: f.muadzin || null,
    tema: f.tema || null,
  })
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomPetugas(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

export function PetugasClient({
  namaMasjid = 'Masjid',
  daftarAwal,
  jumatBerikutnya,
  hariIni,
}: {
  namaMasjid?: string
  daftarAwal: PetugasJumatItem[]
  jumatBerikutnya: string[]
  hariIni: string
}) {
  const router = useRouter()
  const [daftar, setDaftar] = useState<PetugasJumatItem[]>(daftarAwal)

  const tanggalDefault = jumatBerikutnya[0] ?? hariIni
  const itemDefault = useMemo(
    () => daftarAwal.find((d) => d.tanggal === tanggalDefault) ?? null,
    [daftarAwal, tanggalDefault],
  )

  const [awalForm, setAwalForm] = useState<FormPetugasState>(() =>
    buatFormDariItem(tanggalDefault, itemDefault),
  )
  const [form, setForm] = useState<FormPetugasState>(() =>
    buatFormDariItem(tanggalDefault, itemDefault),
  )

  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [statusUmum, setStatusUmum] = useState('')

  const [konfirmasiHapus, setKonfirmasiHapus] =
    useState<PetugasJumatItem | null>(null)
  const [menghapusId, setMenghapusId] = useState<number | null>(null)
  const [galatHapus, setGalatHapus] = useState<string | null>(null)

  const ringkasanRef = useRef<HTMLDivElement>(null)
  const tanggalInputRef = useRef<HTMLInputElement>(null)

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awalForm),
    [form, awalForm],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan jadwal petugas Jumat belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (failTick > 0) ringkasanRef.current?.focus()
  }, [failTick])

  const terisiByTanggal = useMemo(
    () => new Map(daftar.map((item) => [item.tanggal, item])),
    [daftar],
  )

  const daftarMendatang = useMemo(
    () =>
      daftar
        .filter((item) => item.tanggal >= hariIni)
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
    [daftar, hariIni],
  )

  const daftarLampau = useMemo(
    () =>
      daftar
        .filter((item) => item.tanggal < hariIni)
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [daftar, hariIni],
  )

  function muatUntukTanggal(tanggal: string) {
    const ada = terisiByTanggal.get(tanggal) ?? null
    const baru = buatFormDariItem(tanggal, ada)
    setForm(baru)
    setAwalForm(baru)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
  }

  function validasiKolom(id: string, nilai: FormPetugasState) {
    const { kolom } = periksaFormPetugas(nilai)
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

  async function kirimForm(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpan) return

    const { kolom, ringkasan } = periksaFormPetugas(form)
    if (ringkasan.length > 0) {
      setGalatKolom(kolom)
      setRingkasanGalat(ringkasan)
      setStatusUmum('')
      setFailTick((n) => n + 1)
      return
    }

    setMenyimpan(true)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    try {
      const res = await simpanPetugasJumatAction({
        tanggal: form.tanggal,
        khatib: form.khatib,
        imam: form.imam,
        muadzin: form.muadzin || null,
        tema: form.tema || null,
      })
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-petugas', pesan: res.error }])
        setFailTick((n) => n + 1)
        return
      }

      const barisBaru: PetugasJumatItem = {
        id: res.baris.id,
        tanggal: res.baris.tanggal,
        khatib: res.baris.khatib,
        imam: res.baris.imam,
        muadzin: res.baris.muadzin,
        tema: res.baris.tema,
      }
      setDaftar((prev) => {
        const tanpa = prev.filter((item) => item.tanggal !== barisBaru.tanggal)
        return [...tanpa, barisBaru].sort((a, b) =>
          a.tanggal.localeCompare(b.tanggal),
        )
      })
      const formTersimpan = buatFormDariItem(barisBaru.tanggal, barisBaru)
      setForm(formTersimpan)
      setAwalForm(formTersimpan)
      setStatusUmum(
        `Jadwal petugas Jumat ${formatTanggalPendek(barisBaru.tanggal)} tersimpan`,
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan petugas Jumat'
      setRingkasanGalat([{ id: 'form-petugas', pesan }])
      setFailTick((n) => n + 1)
    } finally {
      setMenyimpan(false)
    }
  }

  async function eksekusiHapus(item: PetugasJumatItem) {
    if (menghapusId !== null) return
    setMenghapusId(item.id)
    setGalatHapus(null)
    try {
      const res = await hapusPetugasJumatAction(item.id)
      if (!res.ok) {
        setGalatHapus(res.error)
        return
      }
      setDaftar((prev) => prev.filter((d) => d.id !== item.id))
      if (form.tanggal === item.tanggal) {
        const kosong = buatFormKosong(item.tanggal)
        setForm(kosong)
        setAwalForm(kosong)
      }
      setKonfirmasiHapus(null)
      setStatusUmum(
        `Jadwal petugas Jumat ${formatTanggalPendek(item.tanggal)} dihapus`,
      )
      router.refresh()
    } catch (err) {
      setGalatHapus(
        err instanceof Error ? err.message : 'Gagal menghapus petugas Jumat',
      )
    } finally {
      setMenghapusId(null)
    }
  }

  const sedangEditTanggalTerisi = terisiByTanggal.has(form.tanggal)
  const jumatTerdekat = useMemo(
    () =>
      [...daftar]
        .filter((d) => d.tanggal >= hariIni)
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal))[0] ?? null,
    [daftar, hariIni],
  )

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Petugas Jumat</h1>
          <p className="text-sm text-muted-foreground">
            Atur jadwal khatib, imam, muadzin, dan tema khutbah untuk layar TV.
          </p>
        </div>
        {jumatTerdekat && (
          <TombolBroadcastWa
            label="Format WA Jumat"
            judulDialog="Broadcast Jadwal Petugas Jumat"
            pesanAwal={formatWaPetugasJumat({
              namaMasjid,
              tanggalLabel: formatTanggalPendek(jumatTerdekat.tanggal),
              khatib: jumatTerdekat.khatib,
              imam: jumatTerdekat.imam,
              muadzin: jumatTerdekat.muadzin,
              tema: jumatTerdekat.tema,
            })}
          />
        )}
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
            <h2 className="text-base font-semibold">
              {sedangEditTanggalTerisi
                ? 'Ubah jadwal petugas Jumat'
                : 'Isi jadwal petugas Jumat'}
            </h2>
          </CardTitle>
          <CardDescription>
            Pilih salah satu dari 4 Jumat berikutnya atau masukkan tanggal Jumat
            secara manual.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-petugas"
            onSubmit={kirimForm}
            noValidate
            className="grid gap-4"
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
                        {g.id === 'form-petugas' ? (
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

            <div className="grid gap-2">
              <span className="text-sm font-medium">Pilih cepat Jumat</span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {jumatBerikutnya.map((tgl) => {
                  const terpilih = form.tanggal === tgl
                  const sudahDiisi = terisiByTanggal.has(tgl)
                  return (
                    <Button
                      key={tgl}
                      type="button"
                      variant={terpilih ? 'default' : 'outline'}
                      className="min-h-11 justify-between px-3 text-left"
                      onClick={() => muatUntukTanggal(tgl)}
                    >
                      <span className="truncate">
                        {formatTanggalPendek(tgl)}
                      </span>
                      <Badge
                        variant={
                          terpilih
                            ? 'secondary'
                            : sudahDiisi
                              ? 'default'
                              : 'outline'
                        }
                        className="ml-2 shrink-0"
                      >
                        {sudahDiisi ? 'Terisi' : 'Kosong'}
                      </Badge>
                    </Button>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-1.5 sm:max-w-xs">
              <Label htmlFor="petugas-tanggal">Tanggal Jumat</Label>
              <Input
                ref={tanggalInputRef}
                id="petugas-tanggal"
                type="date"
                className="min-h-11"
                value={form.tanggal}
                aria-invalid={Boolean(galatKolom['petugas-tanggal'])}
                aria-describedby={
                  galatKolom['petugas-tanggal']
                    ? 'petugas-tanggal-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  const ada = terisiByTanggal.get(val)
                  if (ada) {
                    const next = buatFormDariItem(val, ada)
                    setForm(next)
                    setAwalForm(next)
                  } else {
                    setForm((s) => ({ ...s, tanggal: val }))
                  }
                }}
                onBlur={() => validasiKolom('petugas-tanggal', form)}
              />
              {galatKolom['petugas-tanggal'] && (
                <p
                  id="petugas-tanggal-galat"
                  className="text-xs text-destructive"
                >
                  {galatKolom['petugas-tanggal']}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="petugas-khatib">Khatib</Label>
                <Input
                  id="petugas-khatib"
                  className="min-h-11"
                  maxLength={120}
                  placeholder="Contoh: Ust. Ahmad Fauzi"
                  value={form.khatib}
                  aria-invalid={Boolean(galatKolom['petugas-khatib'])}
                  aria-describedby={
                    galatKolom['petugas-khatib']
                      ? 'petugas-khatib-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, khatib: val }))
                  }}
                  onBlur={() => validasiKolom('petugas-khatib', form)}
                />
                {galatKolom['petugas-khatib'] && (
                  <p
                    id="petugas-khatib-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['petugas-khatib']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="petugas-imam">Imam</Label>
                <Input
                  id="petugas-imam"
                  className="min-h-11"
                  maxLength={120}
                  placeholder="Contoh: Ust. Ridwan Kamil"
                  value={form.imam}
                  aria-invalid={Boolean(galatKolom['petugas-imam'])}
                  aria-describedby={
                    galatKolom['petugas-imam']
                      ? 'petugas-imam-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, imam: val }))
                  }}
                  onBlur={() => validasiKolom('petugas-imam', form)}
                />
                {galatKolom['petugas-imam'] && (
                  <p
                    id="petugas-imam-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['petugas-imam']}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="petugas-muadzin">Muadzin (opsional)</Label>
                <Input
                  id="petugas-muadzin"
                  className="min-h-11"
                  maxLength={120}
                  placeholder="Contoh: Sdr. Hasan"
                  value={form.muadzin}
                  aria-invalid={Boolean(galatKolom['petugas-muadzin'])}
                  aria-describedby={
                    galatKolom['petugas-muadzin']
                      ? 'petugas-muadzin-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, muadzin: val }))
                  }}
                  onBlur={() => validasiKolom('petugas-muadzin', form)}
                />
                {galatKolom['petugas-muadzin'] && (
                  <p
                    id="petugas-muadzin-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['petugas-muadzin']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="petugas-tema">Tema khutbah (opsional)</Label>
                <Input
                  id="petugas-tema"
                  className="min-h-11"
                  maxLength={160}
                  placeholder="Contoh: Menjaga ukhuwah islamiyah"
                  value={form.tema}
                  aria-invalid={Boolean(galatKolom['petugas-tema'])}
                  aria-describedby={
                    galatKolom['petugas-tema']
                      ? 'petugas-tema-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, tema: val }))
                  }}
                  onBlur={() => validasiKolom('petugas-tema', form)}
                />
                {galatKolom['petugas-tema'] && (
                  <p
                    id="petugas-tema-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['petugas-tema']}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpan}
              >
                {menyimpan ? 'Menyimpan…' : 'Simpan petugas Jumat'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Daftar petugas Jumat</h2>
          </CardTitle>
          <CardDescription>
            Jadwal Jumat mendatang dan riwayat yang telah tercatat.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {daftar.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada jadwal petugas Jumat yang tersimpan.
            </p>
          ) : (
            <div className="grid gap-4">
              {daftarMendatang.length > 0 && (
                <div className="grid gap-3">
                  <h3 className="text-sm font-semibold text-foreground">
                    Mendatang
                  </h3>
                  <div className="grid gap-3">
                    {daftarMendatang.map((item) => (
                      <KartuPetugas
                        key={item.id}
                        item={item}
                        mendatang
                        onUbah={() => {
                          muatUntukTanggal(item.tanggal)
                          tanggalInputRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          })
                        }}
                        onHapus={() => {
                          setGalatHapus(null)
                          setKonfirmasiHapus(item)
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {daftarLampau.length > 0 && (
                <div className="grid gap-3">
                  <h3 className="text-sm font-semibold text-muted-foreground">
                    Riwayat terdahulu
                  </h3>
                  <div className="grid gap-3">
                    {daftarLampau.map((item) => (
                      <KartuPetugas
                        key={item.id}
                        item={item}
                        mendatang={false}
                        onUbah={() => {
                          muatUntukTanggal(item.tanggal)
                          tanggalInputRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                          })
                        }}
                        onHapus={() => {
                          setGalatHapus(null)
                          setKonfirmasiHapus(item)
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={konfirmasiHapus !== null}
        onOpenChange={(open) => {
          if (!open && menghapusId === null) {
            setKonfirmasiHapus(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus jadwal petugas Jumat</DialogTitle>
            <DialogDescription>
              {konfirmasiHapus
                ? `Hapus jadwal petugas untuk ${formatTanggalPendek(konfirmasiHapus.tanggal)} (Khatib: ${konfirmasiHapus.khatib})?`
                : ''}
            </DialogDescription>
          </DialogHeader>
          {galatHapus && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatHapus}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setKonfirmasiHapus(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              aria-busy={menghapusId !== null}
              onClick={() => {
                if (konfirmasiHapus) void eksekusiHapus(konfirmasiHapus)
              }}
            >
              {menghapusId !== null ? 'Menghapus…' : 'Hapus jadwal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function KartuPetugas({
  item,
  mendatang,
  onUbah,
  onHapus,
}: {
  item: PetugasJumatItem
  mendatang: boolean
  onUbah: () => void
  onHapus: () => void
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground">
            {formatTanggalPendek(item.tanggal)}
          </span>
          <Badge variant={mendatang ? 'default' : 'secondary'}>
            {mendatang ? 'Mendatang' : 'Lewat'}
          </Badge>
        </div>
        <p className="text-sm text-foreground">
          Khatib: <span className="font-medium">{item.khatib}</span> · Imam:{' '}
          <span className="font-medium">{item.imam}</span>
        </p>
        {(item.muadzin || item.tema) && (
          <p className="text-xs text-muted-foreground">
            {item.muadzin ? `Muadzin: ${item.muadzin}` : ''}
            {item.muadzin && item.tema ? ' · ' : ''}
            {item.tema ? `Tema: ${item.tema}` : ''}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 flex-1 sm:flex-none"
          onClick={onUbah}
        >
          Ubah petugas
        </Button>
        <Button
          type="button"
          variant="destructive"
          className="min-h-11 flex-1 sm:flex-none"
          onClick={onHapus}
        >
          Hapus jadwal
        </Button>
      </div>
    </div>
  )
}
