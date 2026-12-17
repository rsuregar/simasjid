'use client'

import { Printer } from 'lucide-react'
import type { DataHalamanKas } from '#/lib/kas/baca'
import { formatBulanPanjang, formatRupiah } from '#/lib/kas/format'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export function KontenCetakKasMading({
  namaMasjid,
  alamatMasjid,
  data,
}: {
  namaMasjid: string
  alamatMasjid?: string
  data: DataHalamanKas
}) {
  const { total, pos } = data.ringkasan
  const posTampil = pos.filter((p) => {
    const asli = data.pos.find((item) => item.id === p.posId)
    return asli?.aktif || p.saldoAkhir !== 0
  })

  return (
    <article
      aria-label="Laporan Kas Bulanan Masjid Siap Cetak"
      className="mx-auto max-w-3xl rounded-xl border-2 border-foreground/80 bg-white p-6 text-black print:max-w-none print:rounded-none print:border-0 print:p-0"
    >
      <header className="border-b-2 border-black pb-3 text-center">
        <p className="text-xs font-semibold tracking-widest uppercase">
          Dewan Kemakmuran Masjid · Transparansi Keuangan
        </p>
        <h2 className="mt-1 font-serif text-2xl font-bold">{namaMasjid}</h2>
        {alamatMasjid && (
          <p className="text-xs text-neutral-600">{alamatMasjid}</p>
        )}
        <p className="mt-2 inline-block rounded border border-black px-3 py-0.5 text-sm font-bold">
          Laporan Kas Periode {formatBulanPanjang(data.bulan)}
        </p>
      </header>

      <section className="mt-5 grid grid-cols-4 gap-2.5 text-center">
        <div className="rounded border border-neutral-400 p-2.5">
          <p className="text-[11px] text-neutral-600">Saldo Awal</p>
          <p className="mt-1 font-serif text-sm font-bold tabular-nums">
            {formatRupiah(total.saldoAwal)}
          </p>
        </div>
        <div className="rounded border border-neutral-400 p-2.5">
          <p className="text-[11px] text-neutral-600">Total Masuk</p>
          <p className="mt-1 font-serif text-sm font-bold tabular-nums">
            +{formatRupiah(total.masuk)}
          </p>
        </div>
        <div className="rounded border border-neutral-400 p-2.5">
          <p className="text-[11px] text-neutral-600">Total Keluar</p>
          <p className="mt-1 font-serif text-sm font-bold tabular-nums">
            -{formatRupiah(total.keluar)}
          </p>
        </div>
        <div className="rounded border-2 border-black bg-neutral-100 p-2.5">
          <p className="text-[11px] font-semibold">Saldo Akhir</p>
          <p className="mt-1 font-serif text-base font-bold tabular-nums">
            {formatRupiah(total.saldoAkhir)}
          </p>
        </div>
      </section>

      <section className="mt-5">
        <h3 className="mb-2 font-serif text-sm font-bold">
          Rekapitulasi per Pos Kas
        </h3>
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-y-2 border-black bg-neutral-100 text-left">
              <th scope="col" className="px-2 py-2">
                Pos Kas
              </th>
              <th scope="col" className="px-2 py-2 text-right">
                Saldo Awal
              </th>
              <th scope="col" className="px-2 py-2 text-right">
                Masuk
              </th>
              <th scope="col" className="px-2 py-2 text-right">
                Keluar
              </th>
              <th scope="col" className="px-2 py-2 text-right">
                Saldo Akhir
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-300 tabular-nums">
            {posTampil.map((p) => (
              <tr key={p.posId}>
                <th scope="row" className="px-2 py-2 text-left font-medium">
                  {p.nama}
                </th>
                <td className="px-2 py-2 text-right">
                  {formatRupiah(p.saldoAwal)}
                </td>
                <td className="px-2 py-2 text-right">
                  {formatRupiah(p.masuk)}
                </td>
                <td className="px-2 py-2 text-right">
                  {formatRupiah(p.keluar)}
                </td>
                <td className="px-2 py-2 text-right font-bold">
                  {formatRupiah(p.saldoAkhir)}
                </td>
              </tr>
            ))}
            <tr className="border-t-2 border-black bg-neutral-100 font-bold">
              <th scope="row" className="px-2 py-2.5 text-left">
                Total Seluruh Pos
              </th>
              <td className="px-2 py-2.5 text-right">
                {formatRupiah(total.saldoAwal)}
              </td>
              <td className="px-2 py-2.5 text-right">
                {formatRupiah(total.masuk)}
              </td>
              <td className="px-2 py-2.5 text-right">
                {formatRupiah(total.keluar)}
              </td>
              <td className="px-2 py-2.5 text-right">
                {formatRupiah(total.saldoAkhir)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <p className="mt-4 text-[11px] text-neutral-600">
        Dicetak dari sistem pembukuan permanen SiMasjid (hanya angka agregat
        bulanan; nama donatur tidak ditampilkan demi menjaga privasi jamaah).
      </p>

      <footer className="mt-8 grid grid-cols-2 gap-8 text-center text-xs">
        <div>
          <p className="text-neutral-600">Mengetahui,</p>
          <p className="font-semibold">Ketua DKM {namaMasjid}</p>
          <div className="mx-auto mt-14 w-44 border-t border-black pt-1">
            ( ........................................ )
          </div>
        </div>
        <div>
          <p className="text-neutral-600">Dibuat oleh,</p>
          <p className="font-semibold">Bendahara Masjid</p>
          <div className="mx-auto mt-14 w-44 border-t border-black pt-1">
            ( ........................................ )
          </div>
        </div>
      </footer>
    </article>
  )
}

export function DialogCetakKasMading({
  terbuka,
  onTutup,
  namaMasjid,
  alamatMasjid,
  data,
}: {
  terbuka: boolean
  onTutup: () => void
  namaMasjid: string
  alamatMasjid?: string
  data: DataHalamanKas
}) {
  return (
    <>
      {terbuka && (
        <div className="hidden print:block">
          <KontenCetakKasMading
            namaMasjid={namaMasjid}
            alamatMasjid={alamatMasjid}
            data={data}
          />
        </div>
      )}
      <Dialog
        open={terbuka}
        onOpenChange={(open) => {
          if (!open) onTutup()
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl print:hidden">
          <DialogHeader>
            <DialogTitle>Pratinjau Laporan Kas Mading</DialogTitle>
            <DialogDescription>
              Siap dicetak ke kertas A4 atau disimpan sebagai PDF untuk ditempel
              di papan pengumuman masjid.
            </DialogDescription>
          </DialogHeader>

          <KontenCetakKasMading
            namaMasjid={namaMasjid}
            alamatMasjid={alamatMasjid}
            data={data}
          />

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
