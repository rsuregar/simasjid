'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useDirtyGuard } from '#/hooks/useDirtyGuard'
import { formatRibuan, formatRupiah, parseJumlah } from '#/lib/kas/format'
import {
  bangunPayload,
  buatIdTransaksi,
  LABEL_JENIS,
  PESAN_TRANSAKSI_SUDAH_TERCATAT,
  periksaTransaksi,
  type GalatRingkasan,
  type IsianTransaksi,
  type JenisForm,
} from '#/lib/kas/form'
import { PESAN_ID_TRANSAKSI_BENTROK } from '#/lib/kas/skema'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { catatTransaksiAction } from '../actions-m4'

export type PropsFormTransaksi = {
  /** Pos aktif saja, sudah berurutan. */
  pos: { id: number; nama: string }[]
  /** Kategori aktif saja. */
  kategori: { id: number; nama: string; jenis: 'masuk' | 'keluar' }[]
  /** YYYY-MM-DD di zona waktu masjid. */
  hariIni: string
}

type Isi = Omit<IsianTransaksi, 'id'>

const KUNCI_POS_TERAKHIR = 'simasjid:kas:pos-terakhir'

const URUTAN_JENIS: JenisForm[] = ['masuk', 'keluar', 'pindah']

const kelasSelect =
  'min-h-11 w-full rounded-md border border-input bg-transparent px-3 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30'

function langgananPenyimpanan(sesudahBerubah: () => void) {
  window.addEventListener('storage', sesudahBerubah)
  return () => window.removeEventListener('storage', sesudahBerubah)
}

function bacaPosTerakhir(): string | null {
  try {
    return localStorage.getItem(KUNCI_POS_TERAKHIR)
  } catch {
    return null
  }
}

export function FormTransaksi({ pos, kategori, hariIni }: PropsFormTransaksi) {
  const router = useRouter()
  // localStorage hanya ada di browser: di server nilainya null, dan klien
  // membacanya setelah hidrasi tanpa menyentuh HTML hasil render server.
  const posTersimpan = useSyncExternalStore(
    langgananPenyimpanan,
    bacaPosTerakhir,
    () => null,
  )
  const [id, setId] = useState(buatIdTransaksi)
  const [isi, setIsi] = useState<Isi>(() => ({
    jenis: 'masuk',
    tanggal: hariIni,
    jumlah: '',
    posId: '',
    posTujuanId: '',
    kategoriId: '',
    keterangan: '',
  }))
  const [galatKolom, setGalatKolom] = useState<Record<string, string>>({})
  const [ringkasan, setRingkasan] = useState<GalatRingkasan[]>([])
  const [failTick, setFailTick] = useState(0)
  const [menyimpan, setMenyimpan] = useState(false)
  const [terputus, setTerputus] = useState(false)
  const [status, setStatus] = useState('')

  const sedangKirim = useRef(false)
  const ringkasanRef = useRef<HTMLDivElement>(null)
  const jumlahRef = useRef<HTMLInputElement>(null)

  // Pos: pilihan pengguna, lalu pos terakhir yang tersimpan, lalu pos pertama;
  // hanya pos aktif yang dihitung.
  const aktif = (v: string | null) =>
    v !== null && pos.some((p) => String(p.id) === v)
  const pilihPos = (dipilih: string) =>
    aktif(dipilih)
      ? dipilih
      : aktif(posTersimpan)
        ? (posTersimpan ?? '')
        : String(pos[0]?.id ?? '')
  const posId = pilihPos(isi.posId)
  const isian: IsianTransaksi = { id, ...isi, posId }

  // Hanya jumlah dan keterangan yang diketik yang hilang bila halaman
  // ditinggalkan; memilih jenis, kategori, atau pos tujuan bukan pekerjaan
  // yang layak ditanyakan.
  const dirty = isi.jumlah !== '' || isi.keterangan !== ''
  useDirtyGuard(dirty, 'Isian transaksi belum dicatat. Tinggalkan halaman ini?')

  useEffect(() => {
    if (failTick > 0) ringkasanRef.current?.focus()
  }, [failTick])

  function ubah(sebagian: Partial<Isi>) {
    const berikut: Isi = { ...isi, ...sebagian }
    setIsi(berikut)
    // Galat yang sudah tampil diperbarui atau dihapus saat isiannya diperbaiki.
    const kini = periksaTransaksi(
      { id, ...berikut, posId: pilihPos(berikut.posId) },
      hariIni,
    ).kolom
    setGalatKolom((prev) => {
      const salinan: Record<string, string> = {}
      for (const k of Object.keys(prev)) if (kini[k]) salinan[k] = kini[k]
      return salinan
    })
  }

  function ubahJenis(jenis: JenisForm) {
    const cocok =
      kategori.find((k) => String(k.id) === isi.kategoriId)?.jenis === jenis
    ubah({
      jenis,
      kategoriId: cocok ? isi.kategoriId : '',
      posTujuanId: jenis === 'pindah' ? isi.posTujuanId : '',
    })
  }

  function ubahPos(nilai: string) {
    ubah({
      posId: nilai,
      posTujuanId: isi.posTujuanId === nilai ? '' : isi.posTujuanId,
    })
  }

  function periksaKolom(idKolom: string) {
    const { kolom } = periksaTransaksi(isian, hariIni)
    setGalatKolom((prev) => {
      const salinan = { ...prev }
      if (kolom[idKolom]) salinan[idKolom] = kolom[idKolom]
      else delete salinan[idKolom]
      return salinan
    })
  }

  function tampilkanRingkasan(daftar: GalatRingkasan[]) {
    setRingkasan(daftar)
    setFailTick((n) => n + 1)
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    if (sedangKirim.current) return

    const hasil = periksaTransaksi(isian, hariIni)
    if (hasil.ringkasan.length > 0) {
      setGalatKolom(hasil.kolom)
      setStatus('')
      tampilkanRingkasan(hasil.ringkasan)
      return
    }

    sedangKirim.current = true
    setMenyimpan(true)
    setGalatKolom({})
    setRingkasan([])
    setStatus('')
    try {
      const res = await catatTransaksiAction(bangunPayload(isian))
      if (!res.ok) {
        if (res.error === PESAN_ID_TRANSAKSI_BENTROK) {
          // Percobaan sebelumnya ternyata sudah sampai, lalu isian diubah
          // sebelum dicoba lagi. Id lama milik transaksi itu: isian ini perlu
          // id baru, dan daftar perlu disegarkan agar yang sudah tercatat
          // terlihat.
          setId(buatIdTransaksi())
          setTerputus(false)
          router.refresh()
          tampilkanRingkasan([
            { id: 'form-kas', pesan: PESAN_TRANSAKSI_SUDAH_TERCATAT },
          ])
        } else {
          tampilkanRingkasan([{ id: 'form-kas', pesan: res.error }])
        }
        return
      }
      try {
        localStorage.setItem(KUNCI_POS_TERAKHIR, posId)
      } catch {
        // penyimpanan diblokir: pos terakhir tidak diingat
      }
      setStatus(
        `Transaksi dicatat: ${LABEL_JENIS[isi.jenis]} ${formatRupiah(parseJumlah(isi.jumlah) ?? 0)}`,
      )
      setIsi((s) => ({ ...s, jumlah: '', kategoriId: '', keterangan: '' }))
      setId(buatIdTransaksi())
      setTerputus(false)
      router.refresh()
      jumlahRef.current?.focus()
    } catch {
      setTerputus(true)
      tampilkanRingkasan([
        { id: 'form-kas', pesan: 'Koneksi terputus. Isian Anda masih ada.' },
      ])
    } finally {
      sedangKirim.current = false
      setMenyimpan(false)
    }
  }

  function atributGalat(idKolom: string, petunjuk?: string) {
    const ids = [galatKolom[idKolom] && `${idKolom}-galat`, petunjuk].filter(
      Boolean,
    )
    return {
      'aria-invalid': Boolean(galatKolom[idKolom]),
      'aria-describedby': ids.length > 0 ? ids.join(' ') : undefined,
    }
  }

  function pesanGalat(idKolom: string) {
    return galatKolom[idKolom] ? (
      <p id={`${idKolom}-galat`} className="text-xs text-destructive">
        {galatKolom[idKolom]}
      </p>
    ) : null
  }

  const kategoriJenis = kategori.filter((k) => k.jenis === isi.jenis)
  const pindah = isi.jenis === 'pindah'

  return (
    <section className="grid gap-4">
      <h2 className="text-lg font-semibold">Catat transaksi</h2>

      <div role="status" aria-live="polite" className="text-sm font-medium">
        {status}
      </div>

      <form onSubmit={kirim} noValidate className="grid gap-4">
        {ringkasan.length > 0 && (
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
                {ringkasan.map((g) => (
                  <li key={g.id}>
                    {g.id === 'form-kas' ? (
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

        <fieldset className="grid min-w-0 gap-1.5">
          <legend className="text-sm font-medium">Jenis</legend>
          <div id="kas-jenis" className="flex flex-wrap gap-2">
            {URUTAN_JENIS.map((j) => (
              <label
                key={j}
                className={cn(
                  'flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-md border border-input bg-card px-3 text-sm transition-colors hover:bg-muted/50',
                  isi.jenis === j &&
                    'border-primary bg-accent font-semibold text-primary',
                )}
              >
                <input
                  type="radio"
                  name="kas-jenis"
                  value={j}
                  checked={isi.jenis === j}
                  onChange={() => ubahJenis(j)}
                  className="size-5 accent-primary"
                />
                {LABEL_JENIS[j]}
              </label>
            ))}
          </div>
        </fieldset>

        {pos.length > 1 && (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="kas-pos">Pos</Label>
            <select
              id="kas-pos"
              className={kelasSelect}
              value={posId}
              onChange={(e) => ubahPos(e.target.value)}
              onBlur={() => periksaKolom('kas-pos')}
              {...atributGalat('kas-pos')}
            >
              {pos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>
            {pesanGalat('kas-pos')}
          </div>
        )}

        {pindah ? (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="kas-pos-tujuan">Pos tujuan</Label>
            <select
              id="kas-pos-tujuan"
              className={kelasSelect}
              value={isi.posTujuanId}
              onChange={(e) => ubah({ posTujuanId: e.target.value })}
              onBlur={() => periksaKolom('kas-pos-tujuan')}
              {...atributGalat('kas-pos-tujuan')}
            >
              <option value="">Pilih pos tujuan</option>
              {pos
                .filter((p) => String(p.id) !== posId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama}
                  </option>
                ))}
            </select>
            {pesanGalat('kas-pos-tujuan')}
          </div>
        ) : (
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="kas-kategori">Kategori</Label>
            <select
              id="kas-kategori"
              className={kelasSelect}
              value={isi.kategoriId}
              onChange={(e) => ubah({ kategoriId: e.target.value })}
              onBlur={() => periksaKolom('kas-kategori')}
              {...atributGalat('kas-kategori')}
            >
              <option value="">Pilih kategori</option>
              {kategoriJenis.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </select>
            {pesanGalat('kas-kategori')}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2">
          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="kas-tanggal">Tanggal</Label>
            <Input
              id="kas-tanggal"
              type="date"
              className="min-h-11"
              max={hariIni}
              value={isi.tanggal}
              onChange={(e) => ubah({ tanggal: e.target.value })}
              onBlur={() => periksaKolom('kas-tanggal')}
              {...atributGalat('kas-tanggal')}
            />
            {pesanGalat('kas-tanggal')}
          </div>

          <div className="grid min-w-0 gap-1.5">
            <Label htmlFor="kas-jumlah">Jumlah (Rp)</Label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground"
              >
                Rp
              </span>
              <Input
                ref={jumlahRef}
                id="kas-jumlah"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                className="min-h-11 pl-10"
                value={isi.jumlah}
                onChange={(e) => ubah({ jumlah: formatRibuan(e.target.value) })}
                onBlur={() => periksaKolom('kas-jumlah')}
                {...atributGalat('kas-jumlah')}
              />
            </div>
            {pesanGalat('kas-jumlah')}
          </div>
        </div>

        <div className="grid min-w-0 gap-1.5">
          <Label htmlFor="kas-keterangan">Keterangan</Label>
          <Input
            id="kas-keterangan"
            className="min-h-11"
            maxLength={200}
            value={isi.keterangan}
            onChange={(e) => ubah({ keterangan: e.target.value })}
            onBlur={() => periksaKolom('kas-keterangan')}
            {...atributGalat('kas-keterangan', 'kas-keterangan-petunjuk')}
          />
          <p
            id="kas-keterangan-petunjuk"
            className="text-xs text-muted-foreground"
          >
            Opsional. Hanya terlihat oleh bendahara dan admin, tidak tampil di
            halaman publik.
          </p>
          {pesanGalat('kas-keterangan')}
        </div>

        <div className="sticky bottom-0 z-10 border-t border-border bg-background pt-3 pb-[env(safe-area-inset-bottom)]">
          <Button
            type="submit"
            className="mb-3 min-h-11 w-full sm:w-auto"
            aria-busy={menyimpan}
          >
            {menyimpan
              ? 'Menyimpan…'
              : terputus
                ? 'Coba simpan lagi'
                : 'Catat transaksi'}
          </Button>
        </div>
      </form>
    </section>
  )
}
