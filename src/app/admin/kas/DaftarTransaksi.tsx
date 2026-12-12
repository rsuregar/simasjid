'use client'

import { useState } from 'react'
import type { TransaksiAdmin } from '#/lib/kas/baca'
import { formatRupiah } from '#/lib/kas/format'
import { LABEL_JENIS } from '#/lib/kas/form'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatTanggalPendek } from '../format'
import { DialogBatal } from './DialogBatal'

export type PropsDaftarTransaksi = {
  transaksi: TransaksiAdmin[]
  onCatat: () => void
}

/** Satu model baris dipakai tabel dan kartu agar isinya selalu sama. */
type Baris = {
  t: TransaksiAdmin
  jenis: string
  tanggal: string
  pos: string
  kategori: string
  jumlah: string
  keterangan: string
  oleh: string
  namaTombol: string
}

const VARIAN_JENIS = {
  masuk: 'default',
  keluar: 'destructive',
  pindah: 'outline',
} as const

function jumlahBertanda(t: TransaksiAdmin): string {
  if (t.jenis === 'masuk') return `+${formatRupiah(t.jumlah)}`
  if (t.jenis === 'keluar') return `-${formatRupiah(t.jumlah)}`
  return formatRupiah(t.jumlah)
}

function bangunBaris(t: TransaksiAdmin): Baris {
  const jenis = LABEL_JENIS[t.jenis]
  const tanggal = formatTanggalPendek(t.tanggal)
  return {
    t,
    jenis,
    tanggal,
    pos: t.posTujuanNama ? `${t.posNama} → ${t.posTujuanNama}` : t.posNama,
    kategori: t.kategoriNama ?? '-',
    jumlah: jumlahBertanda(t),
    keterangan: t.keterangan ?? '-',
    oleh: `Dicatat oleh ${t.dibuatOlehNama}`,
    namaTombol: `Batalkan transaksi ${jenis} ${formatRupiah(t.jumlah)} ${tanggal}`,
  }
}

function Status({ b }: { b: Baris }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {b.t.dibatalkan ? (
        <>
          <Badge variant="outline">Dibatalkan</Badge>
          <span className="text-xs text-muted-foreground">
            Dibatalkan oleh {b.t.dibatalkan.olehNama}: {b.t.dibatalkan.alasan}
          </span>
        </>
      ) : (
        <Badge variant="secondary">Aktif</Badge>
      )}
      {b.t.terlambat && <Badge variant="outline">Dicatat terlambat</Badge>}
    </div>
  )
}

function Aksi({
  b,
  onBatal,
}: {
  b: Baris
  onBatal: (t: TransaksiAdmin) => void
}) {
  if (b.t.dibatalkan) return null
  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-11"
      aria-label={b.namaTombol}
      onClick={() => onBatal(b.t)}
    >
      Batalkan
    </Button>
  )
}

export function DaftarTransaksi({ transaksi, onCatat }: PropsDaftarTransaksi) {
  const [dibatalkan, setDibatalkan] = useState<TransaksiAdmin | null>(null)
  const [status, setStatus] = useState('')
  const baris = transaksi.map(bangunBaris)

  function bukaDialog(t: TransaksiAdmin) {
    setStatus('')
    setDibatalkan(t)
  }

  return (
    <div className="grid gap-3">
      <div role="status" aria-live="polite" className="text-sm font-medium">
        {status}
      </div>

      {baris.length === 0 ? (
        <div className="grid justify-items-start gap-3 rounded-lg border border-dashed p-6">
          <p className="text-sm text-muted-foreground">
            Belum ada transaksi di bulan ini
          </p>
          <Button type="button" className="min-h-11" onClick={onCatat}>
            Catat transaksi
          </Button>
        </div>
      ) : (
        <>
          <table className="hidden w-full text-left text-sm md:table">
            <caption className="sr-only">Daftar transaksi bulan ini</caption>
            <thead>
              <tr className="border-b">
                {[
                  'Tanggal',
                  'Jenis',
                  'Pos',
                  'Kategori',
                  'Jumlah',
                  'Keterangan',
                  'Dicatat oleh',
                  'Status',
                  'Aksi',
                ].map((judul) => (
                  <th
                    key={judul}
                    scope="col"
                    className="px-2 py-2 font-medium text-muted-foreground"
                  >
                    {judul}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => {
                const coret = b.t.dibatalkan ? 'line-through' : undefined
                return (
                  <tr key={b.t.id} className="border-b align-top">
                    <td className="px-2 py-2">{b.tanggal}</td>
                    <td className="px-2 py-2">
                      <Badge variant={VARIAN_JENIS[b.t.jenis]}>{b.jenis}</Badge>
                    </td>
                    <td className="px-2 py-2">
                      <span className={coret}>{b.pos}</span>
                    </td>
                    <td className="px-2 py-2">
                      <span className={coret}>{b.kategori}</span>
                    </td>
                    <td className="px-2 py-2 font-medium">
                      <span className={coret}>{b.jumlah}</span>
                    </td>
                    <td className="px-2 py-2">
                      <span className={coret}>{b.keterangan}</span>
                    </td>
                    <td className="px-2 py-2">{b.oleh}</td>
                    <td className="px-2 py-2">
                      <Status b={b} />
                    </td>
                    <td className="px-2 py-2">
                      <Aksi b={b} onBatal={bukaDialog} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          <ul className="grid gap-3 md:hidden">
            {baris.map((b) => {
              const coret = b.t.dibatalkan ? 'line-through' : undefined
              return (
                <li
                  key={b.t.id}
                  className="grid min-w-0 gap-2 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm">{b.tanggal}</span>
                    <Badge variant={VARIAN_JENIS[b.t.jenis]}>{b.jenis}</Badge>
                  </div>
                  <span className={cn('text-lg font-semibold', coret)}>
                    {b.jumlah}
                  </span>
                  <span className={cn('text-sm', coret)}>{b.pos}</span>
                  <span className={cn('text-sm', coret)}>{b.kategori}</span>
                  <span className={cn('text-sm break-words', coret)}>
                    {b.keterangan}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {b.oleh}
                  </span>
                  <Status b={b} />
                  <Aksi b={b} onBatal={bukaDialog} />
                </li>
              )
            })}
          </ul>
        </>
      )}

      <DialogBatal
        transaksi={dibatalkan}
        onTutup={() => setDibatalkan(null)}
        onBerhasil={() => setStatus('Transaksi dibatalkan')}
      />
    </div>
  )
}
