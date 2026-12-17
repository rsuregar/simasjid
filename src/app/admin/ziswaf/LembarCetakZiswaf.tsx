'use client'

import { Printer } from 'lucide-react'
import { formatRupiah } from '#/lib/kas/format'
import type { DataHalamanZiswaf } from '#/lib/ziswaf/baca'
import { formatKgDariGram, LABEL_JENIS_ZAKAT } from '#/lib/ziswaf/skema'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export type ZakatTerimaItem = DataHalamanZiswaf['zakat']['terima'][number]
export type KurbanDistribusiItem = DataHalamanZiswaf['kurban']['distribusi'][number]

export type DokumenCetakZiswaf =
  | {
      jenis: 'kuitansi_zakat'
      namaMasjid: string
      namaPeriode: string
      terima: ZakatTerimaItem
    }
  | {
      jenis: 'kupon_kurban'
      namaMasjid: string
      namaPeriode: string
      distribusi: KurbanDistribusiItem
    }

const MAKS_KUPON_CETAK = 100

function formatNomorBuktiZakat(id: number): string {
  return `ZKT-${String(id).padStart(4, '0')}`
}

function formatNomorKuponKurban(distribusiId: number, urutan: number): string {
  return `KBN-${String(distribusiId).padStart(2, '0')}-${String(urutan).padStart(3, '0')}`
}

export function KontenCetakZiswaf({
  dokumen,
}: {
  dokumen: DokumenCetakZiswaf
}) {
  if (dokumen.jenis === 'kuitansi_zakat') {
    const { terima, namaMasjid, namaPeriode } = dokumen
    const jumlahTeks =
      terima.bentuk === 'beras'
        ? formatKgDariGram(terima.beratBerasGram)
        : formatRupiah(terima.nominalRp)

    return (
      <article
        aria-label="Tanda Terima Zakat"
        className="mx-auto max-w-xl rounded-xl border-2 border-foreground/80 bg-white p-6 text-black print:max-w-none print:rounded-none print:border"
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase">
              Panitia Amil Zakat · {namaMasjid}
            </p>
            <h2 className="mt-0.5 font-serif text-xl font-bold">
              Tanda Terima {LABEL_JENIS_ZAKAT[terima.jenis]}
            </h2>
            <p className="text-xs text-neutral-600">{namaPeriode}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-bold">
              {formatNomorBuktiZakat(terima.id)}
            </p>
            <p className="text-xs text-neutral-600">{terima.tanggal}</p>
          </div>
        </div>

        <dl className="mt-4 grid gap-2.5 text-sm">
          <div className="flex justify-between gap-4 border-b border-dashed border-neutral-300 pb-2">
            <dt className="text-neutral-600">Telah diterima dari (Muzakki)</dt>
            <dd className="text-right font-semibold">{terima.namaMuzakki}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-dashed border-neutral-300 pb-2">
            <dt className="text-neutral-600">Jenis &amp; Bentuk</dt>
            <dd className="text-right font-medium">
              {LABEL_JENIS_ZAKAT[terima.jenis]} (
              {terima.bentuk === 'beras' ? 'Beras' : 'Uang'})
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-dashed border-neutral-300 pb-2">
            <dt className="text-neutral-600">Jumlah Jiwa</dt>
            <dd className="text-right font-medium">{terima.jumlahJiwa} jiwa</dd>
          </div>
          <div className="flex justify-between gap-4 rounded-lg bg-neutral-100 px-3 py-2.5">
            <dt className="font-semibold">Total Diterima</dt>
            <dd className="font-serif text-lg font-bold tabular-nums">
              {jumlahTeks}
            </dd>
          </div>
          {terima.catatan && (
            <div className="text-xs text-neutral-600">
              <span className="font-semibold">Catatan: </span>
              {terima.catatan}
            </div>
          )}
        </dl>

        <p className="mt-4 text-center text-xs italic text-neutral-600">
          &ldquo;Ajarakallahu fima a&apos;thaita, wa baraka laka fima abqaita,
          wa ja&apos;alahu laka thahura.&rdquo;
        </p>

        <div className="mt-6 grid grid-cols-2 gap-6 text-center text-xs">
          <div>
            <p className="text-neutral-600">Penyerah / Muzakki</p>
            <div className="mt-12 border-t border-neutral-400 pt-1 font-semibold">
              {terima.namaMuzakki}
            </div>
          </div>
          <div>
            <p className="text-neutral-600">Petugas Amil</p>
            <div className="mt-12 border-t border-neutral-400 pt-1 font-semibold">
              {terima.dicatatOlehNama}
            </div>
          </div>
        </div>
      </article>
    )
  }

  const { distribusi, namaMasjid, namaPeriode } = dokumen
  const jumlahDicetak = Math.min(Math.max(1, distribusi.jumlahPaket), MAKS_KUPON_CETAK)
  const terpotong = distribusi.jumlahPaket > MAKS_KUPON_CETAK

  return (
    <section
      aria-label="Kupon Pengambilan Daging Kurban"
      className="grid gap-3 bg-white text-black"
    >
      {terpotong && (
        <p className="rounded border border-amber-400 bg-amber-50 px-3 py-2 text-xs text-amber-900 print:hidden">
          Menampilkan {MAKS_KUPON_CETAK} kupon pertama dari{' '}
          {distribusi.jumlahPaket} paket agar halaman cetak tetap ringan.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 print:grid-cols-2">
        {Array.from({ length: jumlahDicetak }, (_, idx) => {
          const nomor = formatNomorKuponKurban(distribusi.id, idx + 1)
          return (
            <article
              key={nomor}
              className="break-inside-avoid rounded-lg border-2 border-dashed border-neutral-700 bg-white p-3.5"
            >
              <div className="flex items-start justify-between gap-2 border-b border-neutral-300 pb-2">
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-bold tracking-wider uppercase">
                    Panitia Kurban · {namaMasjid}
                  </p>
                  <p className="font-serif text-sm font-bold">
                    Kupon Daging Kurban
                  </p>
                </div>
                <span className="shrink-0 rounded border border-neutral-700 px-1.5 py-0.5 font-mono text-[11px] font-bold">
                  {nomor}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs">
                <p>
                  <span className="text-neutral-600">Periode: </span>
                  <span className="font-medium">{namaPeriode}</span>
                </p>
                <p>
                  <span className="text-neutral-600">Kelompok: </span>
                  <span className="font-semibold">
                    {distribusi.kelompokPenerima}
                  </span>
                </p>
                <p>
                  <span className="text-neutral-600">Alokasi: </span>
                  <span className="font-medium">
                    1 paket (±{formatKgDariGram(distribusi.estimasiGramPerPaket)})
                  </span>
                </p>
              </div>
              <p className="mt-2 border-t border-dotted border-neutral-300 pt-1.5 text-[10px] text-neutral-500">
                Harap dibawa saat pengambilan daging kurban di masjid.
              </p>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function DialogCetakZiswaf({
  dokumen,
  onTutup,
}: {
  dokumen: DokumenCetakZiswaf | null
  onTutup: () => void
}) {
  return (
    <>
      {/* Area cetak terfokus — hanya muncul saat window.print() */}
      {dokumen && (
        <div className="hidden print:block">
          <KontenCetakZiswaf dokumen={dokumen} />
        </div>
      )}

      {/* Dialog pratinjau di layar */}
      <Dialog
        open={dokumen !== null}
        onOpenChange={(open) => {
          if (!open) onTutup()
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl print:hidden">
          <DialogHeader>
            <DialogTitle>
              {dokumen?.jenis === 'kuitansi_zakat'
                ? 'Pratinjau Tanda Terima Zakat'
                : 'Pratinjau Kupon Daging Kurban'}
            </DialogTitle>
            <DialogDescription>
              Klik &ldquo;Cetak Sekarang&rdquo; untuk mencetak lewat printer
              atau simpan sebagai PDF dari dialog cetak browser.
            </DialogDescription>
          </DialogHeader>

          {dokumen && <KontenCetakZiswaf dokumen={dokumen} />}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onTutup}>
              Tutup
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" />
              <span>Cetak Sekarang</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
