'use client'

import { Download, Eye, EyeOff, Printer } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { TombolBroadcastWa } from '#/components/admin/TombolBroadcastWa'
import { formatWaLaporanKas } from '#/lib/broadcast/wa'
import type { DataHalamanKas } from '#/lib/kas/baca'
import { formatBulanPanjang, formatRupiah } from '#/lib/kas/format'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DaftarTransaksi } from './DaftarTransaksi'
import { FormTransaksi } from './FormTransaksi'
import { DialogCetakKasMading } from './LembarCetakKas'
import { PengaturanKas } from './PengaturanKas'

export type PropsKasClient = {
  data: DataHalamanKas
  namaMasjid?: string
  alamatMasjid?: string
  bisaUbahSaldoAwal: boolean
  posTerpilih?: number
  kategoriTerpilih?: number
}

const kelasSelect =
  'min-h-11 rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function KasClient({
  data,
  namaMasjid = 'Masjid',
  alamatMasjid,
  bisaUbahSaldoAwal,
  posTerpilih,
  kategoriTerpilih,
}: PropsKasClient) {
  const router = useRouter()
  const [bukaCetakMading, setBukaCetakMading] = useState(false)

  function pindahFilter(param: {
    bulan?: string
    posId?: string
    kategoriId?: string
  }) {
    const q = new URLSearchParams()
    const b = param.bulan ?? data.bulan
    if (b) q.set('bulan', b)
    const p =
      param.posId !== undefined
        ? param.posId
        : posTerpilih !== undefined
          ? String(posTerpilih)
          : ''
    if (p) q.set('posId', p)
    const k =
      param.kategoriId !== undefined
        ? param.kategoriId
        : kategoriTerpilih !== undefined
          ? String(kategoriTerpilih)
          : ''
    if (k) q.set('kategoriId', k)
    router.push(`/admin/kas?${q.toString()}`)
  }

  const posAktif = data.pos
    .filter((p) => p.aktif)
    .map((p) => ({ id: p.id, nama: p.nama }))
  const kategoriAktif = data.kategori
    .filter((k) => k.aktif)
    .map((k) => ({
      id: k.id,
      nama: k.nama,
      jenis: (k.jenis === 'keluar' ? 'keluar' : 'masuk') as 'masuk' | 'keluar',
    }))

  const daftarPosRingkasan = data.ringkasan.pos.filter((p) => {
    const asli = data.pos.find((item) => item.id === p.posId)
    return asli?.aktif || p.saldoAkhir !== 0
  })

  return (
    <>
      <DialogCetakKasMading
        terbuka={bukaCetakMading}
        onTutup={() => setBukaCetakMading(false)}
        namaMasjid={namaMasjid}
        alamatMasjid={alamatMasjid}
        data={data}
      />
      <div
        className={
          bukaCetakMading
            ? 'grid min-w-0 gap-6 print:hidden'
            : 'grid min-w-0 gap-6'
        }
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
              Kas masjid
            </h1>
            <p className="text-sm text-muted-foreground">
              Pencatatan permanen tanpa ubah/hapus. Pembatalan tercatat beserta
              alasannya.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="kas-pilih-bulan" className="sr-only">
              Pilih bulan
            </label>
            <select
              id="kas-pilih-bulan"
              className={kelasSelect}
              value={data.bulan}
              onChange={(e) => pindahFilter({ bulan: e.target.value })}
            >
              {data.bulanTersedia.map((b) => (
                <option key={b} value={b}>
                  {formatBulanPanjang(b)}
                </option>
              ))}
            </select>

            <TombolBroadcastWa
              label="Format WA"
              judulDialog="Broadcast Laporan Kas ke WhatsApp"
              deskripsiDialog="Hanya angka agregat bulanan (tanpa nama donatur / keterangan transaksi)."
              pesanAwal={formatWaLaporanKas({
                namaMasjid,
                bulan: data.bulan,
                saldoAwal: data.ringkasan.total.saldoAwal,
                masuk: data.ringkasan.total.masuk,
                keluar: data.ringkasan.total.keluar,
                saldoAkhir: data.ringkasan.total.saldoAkhir,
                perPos: daftarPosRingkasan.map((p) => ({
                  nama: p.nama,
                  saldoAkhir: p.saldoAkhir,
                })),
              })}
            />

            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setBukaCetakMading(true)}
            >
              <Printer className="size-4" aria-hidden="true" />
              <span>Cetak Mading</span>
            </Button>

            <Button asChild variant="outline" className="min-h-11">
              <a
                href={`/admin/kas/ekspor?bulan=${encodeURIComponent(data.bulan)}`}
                download
              >
                <Download className="size-4" aria-hidden="true" />
                <span>Ekspor CSV</span>
              </a>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="transaksi" className="gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList className="h-auto bg-muted p-1">
              <TabsTrigger value="transaksi" className="min-h-10 px-4">
                Transaksi
              </TabsTrigger>
              <TabsTrigger value="pengaturan" className="min-h-10 px-4">
                Pos dan kategori
              </TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-2">
              {daftarPosRingkasan.map((p) => (
                <span
                  key={p.posId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground tabular-nums"
                >
                  <span className="text-muted-foreground">{p.nama}</span>
                  <span className="font-semibold">
                    {formatRupiah(p.saldoAkhir)}
                  </span>
                </span>
              ))}

              <Badge
                variant="outline"
                className="gap-1.5 bg-card py-1 text-xs font-medium"
              >
                {data.tampilkanKasPublik ? (
                  <>
                    <Eye
                      className="size-3.5 text-[var(--semantic-masuk-fg)]"
                      aria-hidden="true"
                    />
                    <span>
                      {data.tampilkanKasSorotan
                        ? 'Tampil publik · Layar penuh TV'
                        : 'Tampil di publik'}
                    </span>
                  </>
                ) : (
                  <>
                    <EyeOff
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>Disembunyikan dari publik</span>
                  </>
                )}
                {bisaUbahSaldoAwal && (
                  <Link
                    href="/admin/pengaturan"
                    className="ml-1 font-semibold text-primary underline underline-offset-2"
                  >
                    Atur
                  </Link>
                )}
              </Badge>
            </div>
          </div>

          <TabsContent value="transaksi" className="grid min-w-0 gap-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <KartuKpi
                label="Saldo akhir bulan"
                nilai={formatRupiah(data.ringkasan.total.saldoAkhir)}
                aksen="utama"
              />
              <KartuKpi
                label="Saldo awal bulan"
                nilai={formatRupiah(data.ringkasan.total.saldoAwal)}
              />
              <KartuKpi
                label="Total masuk"
                nilai={`+${formatRupiah(data.ringkasan.total.masuk)}`}
                aksen="masuk"
              />
              <KartuKpi
                label="Total keluar"
                nilai={`-${formatRupiah(data.ringkasan.total.keluar)}`}
                aksen="keluar"
              />
            </div>

            {data.ringkasan.pos.length > 1 && (
              <Card className="p-4 sm:p-5">
                <h2 className="mb-3 font-serif text-base font-bold tracking-tight text-foreground">
                  Ringkasan per pos · {formatBulanPanjang(data.bulan)}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs font-semibold text-muted-foreground">
                        <th scope="col" className="py-2 pr-4">
                          Pos kas
                        </th>
                        <th scope="col" className="px-3 py-2 text-right">
                          Saldo awal
                        </th>
                        <th scope="col" className="px-3 py-2 text-right">
                          Masuk
                        </th>
                        <th scope="col" className="px-3 py-2 text-right">
                          Keluar
                        </th>
                        <th scope="col" className="py-2 pl-3 text-right">
                          Saldo akhir
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border tabular-nums">
                      {data.ringkasan.pos.map((p) => (
                        <tr key={p.posId}>
                          <th
                            scope="row"
                            className="py-2 pr-4 text-left font-medium text-foreground"
                          >
                            {p.nama}
                          </th>
                          <td className="px-3 py-2 text-right text-muted-foreground">
                            {formatRupiah(p.saldoAwal)}
                          </td>
                          <td className="px-3 py-2 text-right text-[var(--semantic-masuk-fg)]">
                            +{formatRupiah(p.masuk)}
                          </td>
                          <td className="px-3 py-2 text-right text-[var(--semantic-keluar-fg)]">
                            -{formatRupiah(p.keluar)}
                          </td>
                          <td className="py-2 pl-3 text-right font-semibold text-foreground">
                            {formatRupiah(p.saldoAkhir)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-12">
              <Card className="p-5 lg:sticky lg:top-6 lg:col-span-5">
                <FormTransaksi
                  pos={posAktif}
                  kategori={kategoriAktif}
                  hariIni={data.hariIni}
                />
              </Card>

              <Card className="grid gap-4 p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <h2 className="font-serif text-lg font-bold tracking-tight">
                    Daftar transaksi · {formatBulanPanjang(data.bulan)}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="kas-filter-pos" className="sr-only">
                      Filter pos kas
                    </label>
                    <select
                      id="kas-filter-pos"
                      className={kelasSelect}
                      value={
                        posTerpilih !== undefined ? String(posTerpilih) : ''
                      }
                      onChange={(e) => pindahFilter({ posId: e.target.value })}
                    >
                      <option value="">Semua pos</option>
                      {data.pos.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama}
                        </option>
                      ))}
                    </select>

                    <label htmlFor="kas-filter-kategori" className="sr-only">
                      Filter kategori kas
                    </label>
                    <select
                      id="kas-filter-kategori"
                      className={kelasSelect}
                      value={
                        kategoriTerpilih !== undefined
                          ? String(kategoriTerpilih)
                          : ''
                      }
                      onChange={(e) =>
                        pindahFilter({ kategoriId: e.target.value })
                      }
                    >
                      <option value="">Semua kategori</option>
                      {data.kategori.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama} ({k.jenis})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <DaftarTransaksi
                  transaksi={data.transaksi}
                  onCatat={() => {
                    const input = document.getElementById('kas-jumlah')
                    input?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    })
                    input?.focus()
                  }}
                />
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="pengaturan">
            <PengaturanKas
              pos={data.pos}
              kategori={data.kategori}
              hariIni={data.hariIni}
              zona={data.zona}
              bisaUbahSaldoAwal={bisaUbahSaldoAwal}
              auditSaldoAwal={data.auditSaldoAwal}
            />
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}

function KartuKpi({
  label,
  nilai,
  aksen = 'netral',
}: {
  label: string
  nilai: string
  aksen?: 'netral' | 'utama' | 'masuk' | 'keluar'
}) {
  const kelasBorder = aksen === 'utama' ? 'border-primary/45' : 'border-border'
  const kelasNilai =
    aksen === 'utama'
      ? 'text-primary'
      : aksen === 'masuk'
        ? 'text-[var(--semantic-masuk-fg)]'
        : aksen === 'keluar'
          ? 'text-[var(--semantic-keluar-fg)]'
          : 'text-foreground'

  return (
    <Card className={`gap-1 p-4 ${kelasBorder}`}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={`font-serif text-xl font-bold tracking-tight tabular-nums sm:text-2xl ${kelasNilai}`}
      >
        {nilai}
      </p>
    </Card>
  )
}
