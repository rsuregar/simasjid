'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { TombolBroadcastWa } from '#/components/admin/TombolBroadcastWa'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { formatWaAgenda } from '#/lib/broadcast/wa'
import { SkemaAgenda } from '#/lib/admin/skema-m2'
import type { ZonaWaktu } from '#/lib/waktu/zona'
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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { hapusAgendaAction, simpanAgendaAction } from '../actions-m2'
import {
  dariDatetimeLocal,
  formatTanggalPendek,
  formatWaktuZona,
  keNilaiDatetimeLocal,
  singkatanZona,
} from '../format'

export type AgendaItem = {
  id: number
  judul: string
  mulaiIso: string
  selesaiIso: string | null
  pemateri: string | null
  tempat: string | null
  catatan: string | null
  tayangDiTv: boolean
  berulang: 'tidak' | 'mingguan'
  berulangSampai: string | null
}

type FormAgendaState = {
  id?: number
  judul: string
  mulai: string
  selesai: string
  pemateri: string
  tempat: string
  catatan: string
  tayangDiTv: boolean
  berulangMingguan: boolean
  berulangSampai: string
}

type GalatRingkasan = { id: string; pesan: string }

function buatFormKosong(): FormAgendaState {
  return {
    judul: '',
    mulai: '',
    selesai: '',
    pemateri: '',
    tempat: '',
    catatan: '',
    tayangDiTv: true,
    berulangMingguan: false,
    berulangSampai: '',
  }
}

function buatFormDariItem(item: AgendaItem, zona: ZonaWaktu): FormAgendaState {
  return {
    id: item.id,
    judul: item.judul,
    mulai: keNilaiDatetimeLocal(item.mulaiIso, zona),
    selesai: item.selesaiIso ? keNilaiDatetimeLocal(item.selesaiIso, zona) : '',
    pemateri: item.pemateri ?? '',
    tempat: item.tempat ?? '',
    catatan: item.catatan ?? '',
    tayangDiTv: item.tayangDiTv,
    berulangMingguan: item.berulang === 'mingguan',
    berulangSampai: item.berulangSampai ?? '',
  }
}

function kePayloadAgenda(f: FormAgendaState, zona: ZonaWaktu) {
  return {
    id: f.id,
    judul: f.judul,
    mulai: dariDatetimeLocal(f.mulai, zona) ?? '',
    selesai: dariDatetimeLocal(f.selesai, zona),
    pemateri: f.pemateri || null,
    tempat: f.tempat || null,
    catatan: f.catatan || null,
    tayangDiTv: f.tayangDiTv,
    berulang: f.berulangMingguan ? ('mingguan' as const) : ('tidak' as const),
    berulangSampai:
      f.berulangMingguan && f.berulangSampai ? f.berulangSampai : null,
  }
}

function idKolomAgenda(path: PropertyKey[]): string {
  const k = path[0]
  if (k === 'judul') return 'agenda-judul'
  if (k === 'mulai') return 'agenda-mulai'
  if (k === 'selesai') return 'agenda-selesai'
  if (k === 'pemateri') return 'agenda-pemateri'
  if (k === 'tempat') return 'agenda-tempat'
  if (k === 'catatan') return 'agenda-catatan'
  if (k === 'berulangSampai') return 'agenda-berulang-sampai'
  return 'form-agenda'
}

function periksaFormAgenda(
  f: FormAgendaState,
  zona: ZonaWaktu,
): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const hasil = SkemaAgenda.safeParse(kePayloadAgenda(f, zona))
  if (hasil.success) return { kolom: {}, ringkasan: [] }
  const kolom: Record<string, string> = {}
  const ringkasan: GalatRingkasan[] = []
  for (const isu of hasil.error.issues) {
    const id = idKolomAgenda(isu.path)
    if (!kolom[id]) {
      kolom[id] = isu.message
      ringkasan.push({ id, pesan: isu.message })
    }
  }
  return { kolom, ringkasan }
}

function keAgendaItem(baris: {
  id: number
  judul: string
  mulai: Date | string
  selesai: Date | string | null
  pemateri: string | null
  tempat: string | null
  catatan: string | null
  tayangDiTv: boolean
  berulang: string
  berulangSampai: string | null
}): AgendaItem {
  const mulaiDate =
    baris.mulai instanceof Date ? baris.mulai : new Date(baris.mulai)
  const selesaiDate = baris.selesai
    ? baris.selesai instanceof Date
      ? baris.selesai
      : new Date(baris.selesai)
    : null

  return {
    id: baris.id,
    judul: baris.judul,
    mulaiIso: mulaiDate.toISOString(),
    selesaiIso: selesaiDate ? selesaiDate.toISOString() : null,
    pemateri: baris.pemateri,
    tempat: baris.tempat,
    catatan: baris.catatan,
    tayangDiTv: baris.tayangDiTv,
    berulang: baris.berulang === 'mingguan' ? 'mingguan' : 'tidak',
    berulangSampai: baris.berulangSampai,
  }
}

export function AgendaClient({
  namaMasjid = 'Masjid',
  daftarAwal,
  zona,
  nowMsAwal,
}: {
  namaMasjid?: string
  daftarAwal: AgendaItem[]
  zona: ZonaWaktu
  nowMsAwal: number
}) {
  const router = useRouter()
  const [daftar, setDaftar] = useState<AgendaItem[]>(daftarAwal)

  const [awalForm, setAwalForm] = useState<FormAgendaState>(() =>
    buatFormKosong(),
  )
  const [form, setForm] = useState<FormAgendaState>(() => buatFormKosong())
  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasanGalat, setRingkasanGalat] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [mengubahTvId, setMengubahTvId] = useState<number | null>(null)
  const [statusUmum, setStatusUmum] = useState('')

  const [konfirmasiHapus, setKonfirmasiHapus] = useState<AgendaItem | null>(
    null,
  )
  const [menghapusId, setMenghapusId] = useState<number | null>(null)
  const [galatAksiList, setGalatAksiList] = useState<string | null>(null)

  const ringkasanRef = useRef<HTMLDivElement>(null)
  const judulInputRef = useRef<HTMLInputElement>(null)

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(awalForm),
    [form, awalForm],
  )

  useDirtyGuard(
    isDirty,
    'Perubahan agenda belum disimpan. Tinggalkan halaman ini?',
  )

  useEffect(() => {
    if (failTick > 0) ringkasanRef.current?.focus()
  }, [failTick])

  function validasiKolom(id: string, nilai: FormAgendaState) {
    const { kolom } = periksaFormAgenda(nilai, zona)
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

  function resetForm() {
    const kosong = buatFormKosong()
    setForm(kosong)
    setAwalForm(kosong)
    setGalatKolom({})
    setRingkasanGalat([])
  }

  function muatEdit(item: AgendaItem) {
    const terisi = buatFormDariItem(item, zona)
    setForm(terisi)
    setAwalForm(terisi)
    setGalatKolom({})
    setRingkasanGalat([])
    setStatusUmum('')
    judulInputRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    })
  }

  async function kirimForm(e: React.FormEvent) {
    e.preventDefault()
    if (menyimpan) return

    const { kolom, ringkasan } = periksaFormAgenda(form, zona)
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
      const payload = kePayloadAgenda(form, zona)
      const res = await simpanAgendaAction(payload)
      if (!res.ok) {
        setRingkasanGalat([{ id: 'form-agenda', pesan: res.error }])
        setFailTick((n) => n + 1)
        return
      }

      const itemBaru = keAgendaItem(res.baris)
      setDaftar((prev) => {
        const tanpa = prev.filter((d) => d.id !== itemBaru.id)
        return [...tanpa, itemBaru].sort(
          (a, b) =>
            new Date(a.mulaiIso).getTime() - new Date(b.mulaiIso).getTime() ||
            a.id - b.id,
        )
      })
      resetForm()
      setStatusUmum(
        form.id !== undefined
          ? `Agenda "${itemBaru.judul}" diperbarui`
          : `Agenda "${itemBaru.judul}" ditambahkan`,
      )
      router.refresh()
    } catch (err) {
      const pesan =
        err instanceof Error ? err.message : 'Gagal menyimpan agenda'
      setRingkasanGalat([{ id: 'form-agenda', pesan }])
      setFailTick((n) => n + 1)
    } finally {
      setMenyimpan(false)
    }
  }

  async function ubahTampilTv(item: AgendaItem, tayangDiTv: boolean) {
    if (mengubahTvId !== null) return
    setMengubahTvId(item.id)
    setGalatAksiList(null)
    try {
      const res = await simpanAgendaAction({
        id: item.id,
        judul: item.judul,
        mulai: item.mulaiIso,
        selesai: item.selesaiIso,
        pemateri: item.pemateri,
        tempat: item.tempat,
        catatan: item.catatan,
        tayangDiTv,
        berulang: item.berulang,
        berulangSampai: item.berulangSampai,
      })
      if (!res.ok) {
        setGalatAksiList(res.error)
        return
      }
      const diperbarui = keAgendaItem(res.baris)
      setDaftar((prev) =>
        prev.map((d) => (d.id === diperbarui.id ? diperbarui : d)),
      )
      if (form.id === diperbarui.id) {
        setForm((s) => ({ ...s, tayangDiTv }))
        setAwalForm((s) => ({ ...s, tayangDiTv }))
      }
      setStatusUmum(
        tayangDiTv
          ? `Agenda "${item.judul}" ditampilkan di TV`
          : `Agenda "${item.judul}" disembunyikan dari TV`,
      )
      router.refresh()
    } catch (err) {
      setGalatAksiList(
        err instanceof Error ? err.message : 'Gagal mengubah status TV agenda',
      )
    } finally {
      setMengubahTvId(null)
    }
  }

  async function eksekusiHapus(item: AgendaItem) {
    if (menghapusId !== null) return
    setMenghapusId(item.id)
    setGalatAksiList(null)
    try {
      const res = await hapusAgendaAction(item.id)
      if (!res.ok) {
        setGalatAksiList(res.error)
        return
      }
      setDaftar((prev) => prev.filter((d) => d.id !== item.id))
      if (form.id === item.id) {
        resetForm()
      }
      setKonfirmasiHapus(null)
      setStatusUmum(`Agenda "${item.judul}" dihapus`)
      router.refresh()
    } catch (err) {
      setGalatAksiList(
        err instanceof Error ? err.message : 'Gagal menghapus agenda',
      )
    } finally {
      setMenghapusId(null)
    }
  }

  const sedangEdit = form.id !== undefined
  const agendaMendatangWa = useMemo(
    () =>
      [...daftar]
        .filter((a) => Date.parse(a.mulaiIso) >= nowMsAwal)
        .sort((a, b) => Date.parse(a.mulaiIso) - Date.parse(b.mulaiIso))
        .slice(0, 7)
        .map((a) => ({
          judul: a.judul,
          waktuLabel: `${formatWaktuZona(a.mulaiIso, zona)} ${singkatanZona(zona)}`,
          pemateri: a.pemateri,
          tempat: a.tempat,
        })),
    [daftar, nowMsAwal, zona],
  )

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agenda masjid</h1>
          <p className="text-sm text-muted-foreground">
            Kelola jadwal kajian, rapat, dan kegiatan masjid yang tampil di
            layar TV ({singkatanZona(zona)}).
          </p>
        </div>
        {agendaMendatangWa.length > 0 && (
          <TombolBroadcastWa
            label="Format WA Agenda"
            judulDialog="Broadcast Agenda Masjid ke WhatsApp"
            pesanAwal={formatWaAgenda({
              namaMasjid,
              daftar: agendaMendatangWa,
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
              {sedangEdit ? 'Ubah agenda' : 'Tambah agenda baru'}
            </h2>
          </CardTitle>
          <CardDescription>
            Agenda yang aktif akan muncul pada daftar kegiatan 7 hari ke depan
            di layar TV.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            id="form-agenda"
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
                        {g.id === 'form-agenda' ? (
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
              <Label htmlFor="agenda-judul">Judul agenda</Label>
              <Input
                ref={judulInputRef}
                id="agenda-judul"
                className="min-h-11"
                maxLength={120}
                placeholder="Contoh: Kajian Tafsir Ba'da Maghrib"
                value={form.judul}
                aria-invalid={Boolean(galatKolom['agenda-judul'])}
                aria-describedby={
                  galatKolom['agenda-judul'] ? 'agenda-judul-galat' : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setForm((s) => ({ ...s, judul: val }))
                }}
                onBlur={() => validasiKolom('agenda-judul', form)}
              />
              {galatKolom['agenda-judul'] && (
                <p id="agenda-judul-galat" className="text-xs text-destructive">
                  {galatKolom['agenda-judul']}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="agenda-mulai">
                  Waktu mulai ({singkatanZona(zona)})
                </Label>
                <Input
                  id="agenda-mulai"
                  type="datetime-local"
                  className="min-h-11"
                  value={form.mulai}
                  aria-invalid={Boolean(galatKolom['agenda-mulai'])}
                  aria-describedby={
                    galatKolom['agenda-mulai']
                      ? 'agenda-mulai-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, mulai: val }))
                  }}
                  onBlur={() => validasiKolom('agenda-mulai', form)}
                />
                {galatKolom['agenda-mulai'] && (
                  <p
                    id="agenda-mulai-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['agenda-mulai']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="agenda-selesai">Waktu selesai (opsional)</Label>
                <Input
                  id="agenda-selesai"
                  type="datetime-local"
                  className="min-h-11"
                  value={form.selesai}
                  aria-invalid={Boolean(galatKolom['agenda-selesai'])}
                  aria-describedby={
                    galatKolom['agenda-selesai']
                      ? 'agenda-selesai-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, selesai: val }))
                  }}
                  onBlur={() => validasiKolom('agenda-selesai', form)}
                />
                {galatKolom['agenda-selesai'] && (
                  <p
                    id="agenda-selesai-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['agenda-selesai']}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="agenda-pemateri">Pemateri (opsional)</Label>
                <Input
                  id="agenda-pemateri"
                  className="min-h-11"
                  maxLength={120}
                  placeholder="Contoh: Ust. Muhammad Arif"
                  value={form.pemateri}
                  aria-invalid={Boolean(galatKolom['agenda-pemateri'])}
                  aria-describedby={
                    galatKolom['agenda-pemateri']
                      ? 'agenda-pemateri-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, pemateri: val }))
                  }}
                  onBlur={() => validasiKolom('agenda-pemateri', form)}
                />
                {galatKolom['agenda-pemateri'] && (
                  <p
                    id="agenda-pemateri-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['agenda-pemateri']}
                  </p>
                )}
              </div>

              <div className="grid gap-1.5">
                <Label htmlFor="agenda-tempat">Tempat (opsional)</Label>
                <Input
                  id="agenda-tempat"
                  className="min-h-11"
                  maxLength={120}
                  placeholder="Contoh: Ruang utama masjid"
                  value={form.tempat}
                  aria-invalid={Boolean(galatKolom['agenda-tempat'])}
                  aria-describedby={
                    galatKolom['agenda-tempat']
                      ? 'agenda-tempat-galat'
                      : undefined
                  }
                  onChange={(e) => {
                    const val = e.target.value
                    setForm((s) => ({ ...s, tempat: val }))
                  }}
                  onBlur={() => validasiKolom('agenda-tempat', form)}
                />
                {galatKolom['agenda-tempat'] && (
                  <p
                    id="agenda-tempat-galat"
                    className="text-xs text-destructive"
                  >
                    {galatKolom['agenda-tempat']}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="agenda-catatan">Catatan (opsional)</Label>
              <Textarea
                id="agenda-catatan"
                maxLength={400}
                rows={3}
                placeholder="Keterangan singkat tambahan…"
                value={form.catatan}
                aria-invalid={Boolean(galatKolom['agenda-catatan'])}
                aria-describedby={
                  galatKolom['agenda-catatan']
                    ? 'agenda-catatan-galat'
                    : undefined
                }
                onChange={(e) => {
                  const val = e.target.value
                  setForm((s) => ({ ...s, catatan: val }))
                }}
                onBlur={() => validasiKolom('agenda-catatan', form)}
              />
              {galatKolom['agenda-catatan'] && (
                <p
                  id="agenda-catatan-galat"
                  className="text-xs text-destructive"
                >
                  {galatKolom['agenda-catatan']}
                </p>
              )}
            </div>

            <div className="grid gap-3 rounded-lg border p-3">
              <div className="flex min-h-11 items-center justify-between gap-3">
                <div className="grid gap-0.5">
                  <Label htmlFor="agenda-tayang-tv">Tampilkan di TV</Label>
                  <span className="text-xs text-muted-foreground">
                    Nonaktifkan bila agenda hanya untuk catatan internal.
                  </span>
                </div>
                <Switch
                  id="agenda-tayang-tv"
                  checked={form.tayangDiTv}
                  onCheckedChange={(checked) =>
                    setForm((s) => ({ ...s, tayangDiTv: checked }))
                  }
                />
              </div>

              <div className="flex min-h-11 items-center justify-between gap-3 border-t pt-3">
                <div className="grid gap-0.5">
                  <Label htmlFor="agenda-berulang">Berulang mingguan</Label>
                  <span className="text-xs text-muted-foreground">
                    Otomatis tampil setiap pekan pada hari dan jam yang sama.
                  </span>
                </div>
                <Switch
                  id="agenda-berulang"
                  checked={form.berulangMingguan}
                  onCheckedChange={(checked) =>
                    setForm((s) => ({ ...s, berulangMingguan: checked }))
                  }
                />
              </div>

              {form.berulangMingguan && (
                <div className="grid gap-1.5 border-t pt-3 sm:max-w-xs">
                  <Label htmlFor="agenda-berulang-sampai">
                    Berulang sampai tanggal (opsional)
                  </Label>
                  <Input
                    id="agenda-berulang-sampai"
                    type="date"
                    className="min-h-11"
                    value={form.berulangSampai}
                    aria-invalid={Boolean(galatKolom['agenda-berulang-sampai'])}
                    aria-describedby={
                      galatKolom['agenda-berulang-sampai']
                        ? 'agenda-berulang-sampai-galat'
                        : undefined
                    }
                    onChange={(e) => {
                      const val = e.target.value
                      setForm((s) => ({ ...s, berulangSampai: val }))
                    }}
                    onBlur={() => validasiKolom('agenda-berulang-sampai', form)}
                  />
                  {galatKolom['agenda-berulang-sampai'] && (
                    <p
                      id="agenda-berulang-sampai-galat"
                      className="text-xs text-destructive"
                    >
                      {galatKolom['agenda-berulang-sampai']}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                className="min-h-11 w-full sm:w-auto"
                aria-busy={menyimpan}
              >
                {menyimpan
                  ? 'Menyimpan…'
                  : sedangEdit
                    ? 'Perbarui agenda'
                    : 'Simpan agenda'}
              </Button>
              {sedangEdit && (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 w-full sm:w-auto"
                  onClick={resetForm}
                >
                  Batal ubah
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Daftar agenda</h2>
          </CardTitle>
          <CardDescription>
            Ubah status tampil di TV atau perbarui detail agenda.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {galatAksiList && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{galatAksiList}</AlertDescription>
            </Alert>
          )}

          {daftar.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada agenda yang tercatat.
            </p>
          ) : (
            <div className="grid gap-3">
              {daftar.map((item) => {
                const selesaiMs = item.selesaiIso
                  ? new Date(item.selesaiIso).getTime()
                  : new Date(item.mulaiIso).getTime()
                const sudahLewat =
                  item.berulang === 'tidak' && selesaiMs < nowMsAwal

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 rounded-lg border p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {item.judul}
                          </span>
                          <Badge
                            variant={item.tayangDiTv ? 'default' : 'secondary'}
                          >
                            {item.tayangDiTv ? 'Tayang di TV' : 'Disembunyikan'}
                          </Badge>
                          {item.berulang === 'mingguan' && (
                            <Badge variant="outline">Mingguan</Badge>
                          )}
                          {sudahLewat && (
                            <Badge variant="outline">Sudah lewat</Badge>
                          )}
                        </div>
                        <p className="text-sm text-foreground">
                          {formatWaktuZona(item.mulaiIso, zona)}
                          {item.selesaiIso
                            ? ` – ${formatWaktuZona(item.selesaiIso, zona)}`
                            : ''}
                        </p>
                        {(item.pemateri || item.tempat) && (
                          <p className="text-xs text-muted-foreground">
                            {item.pemateri ? `Pemateri: ${item.pemateri}` : ''}
                            {item.pemateri && item.tempat ? ' · ' : ''}
                            {item.tempat ? `Tempat: ${item.tempat}` : ''}
                          </p>
                        )}
                        {item.berulang === 'mingguan' &&
                          item.berulangSampai && (
                            <p className="text-xs text-muted-foreground">
                              Berulang sampai{' '}
                              {formatTanggalPendek(item.berulangSampai)}
                            </p>
                          )}
                        {item.catatan && (
                          <p className="text-xs text-muted-foreground">
                            {item.catatan}
                          </p>
                        )}
                      </div>

                      <div className="flex min-h-11 items-center gap-2 self-start">
                        <Switch
                          id={`tv-agenda-${item.id}`}
                          aria-label={`Tampilkan ${item.judul} di TV`}
                          checked={item.tayangDiTv}
                          disabled={mengubahTvId === item.id}
                          onCheckedChange={(checked) =>
                            void ubahTampilTv(item, checked)
                          }
                        />
                        <Label
                          htmlFor={`tv-agenda-${item.id}`}
                          className="text-xs text-muted-foreground"
                        >
                          Tayang di TV
                        </Label>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 flex-1 sm:flex-none"
                        onClick={() => muatEdit(item)}
                      >
                        Ubah agenda
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        className="min-h-11 flex-1 sm:flex-none"
                        onClick={() => {
                          setGalatAksiList(null)
                          setKonfirmasiHapus(item)
                        }}
                      >
                        Hapus agenda
                      </Button>
                    </div>
                  </div>
                )
              })}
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
            <DialogTitle>Hapus agenda</DialogTitle>
            <DialogDescription>
              {konfirmasiHapus
                ? `Hapus agenda "${konfirmasiHapus.judul}" dari daftar?`
                : ''}
            </DialogDescription>
          </DialogHeader>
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
              {menghapusId !== null ? 'Menghapus…' : 'Hapus agenda'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
