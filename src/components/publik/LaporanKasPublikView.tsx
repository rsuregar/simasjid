import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { formatBulanPanjang, formatRupiah } from '#/lib/kas/format'
import type { LaporanKasPublik } from '#/lib/kas/publik'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export function LaporanKasPublikView({
  namaMasjid,
  laporan,
  berandaHref = '/',
  kasHref = '/kas',
}: {
  namaMasjid: string
  laporan: LaporanKasPublik | null
  berandaHref?: string
  kasHref?: string
}) {
  if (laporan === null) {
    return (
      <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
        <header className="bg-sidebar text-sidebar-foreground">
          <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
            <Link
              href={berandaHref}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#E8C476] hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span>Kembali ke Beranda {namaMasjid}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          <Card>
            <CardHeader>
              <CardTitle>
                <h1 className="font-serif text-2xl font-bold tracking-tight">
                  Kas
                </h1>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <p className="text-sm text-muted-foreground">
                Laporan kas tidak dipublikasikan.
              </p>
              <div>
                <Button asChild variant="outline" className="min-h-11">
                  <Link href={berandaHref}>Kembali ke beranda</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const katByPos = new Map(laporan.kategoriPerPos.map((k) => [k.posId, k]))

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <Link
            href={berandaHref}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[#E8C476] hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Beranda {namaMasjid}</span>
          </Link>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-serif text-3xl font-bold tracking-tight text-white">
                Laporan Kas Masjid
              </h1>
              <p className="text-sm text-sidebar-muted">
                Rekapitulasi saldo per pos dan kategori tanpa rincian transaksi
                individual.
              </p>
            </div>
            {laporan.diperbaruiPada && (
              <span className="rounded-full border border-brass/50 bg-[#153527] px-3.5 py-1 text-xs font-medium text-[#E8C476]">
                Diperbarui {formatTanggalPanjang(laporan.diperbaruiPada)}
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <form
              method="get"
              action={kasHref}
              className="flex flex-wrap items-center gap-2.5"
            >
              <label
                htmlFor="bulan-publik"
                className="text-sm font-medium text-foreground"
              >
                Periode bulan
              </label>
              <select
                id="bulan-publik"
                name="bulan"
                defaultValue={laporan.bulan}
                className="min-h-11 rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {laporan.bulanTersedia.map((b) => (
                  <option key={b} value={b}>
                    {formatBulanPanjang(b)}
                  </option>
                ))}
              </select>
              <Button type="submit" className="min-h-11 px-5">
                Tampilkan
              </Button>
            </form>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3 py-1 text-xs font-semibold text-[var(--semantic-masuk-fg)]">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Privasi: Nama donatur tidak ditampilkan</span>
            </span>
          </div>
        </Card>

        <section
          aria-label="Ringkasan total bulan ini"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <KartuTotal
            label="Saldo awal bulan"
            nilai={formatRupiah(laporan.ringkasan.total.saldoAwal)}
          />
          <KartuTotal
            label="Total masuk"
            nilai={`+${formatRupiah(laporan.ringkasan.total.masuk)}`}
            aksen="masuk"
          />
          <KartuTotal
            label="Total keluar"
            nilai={`-${formatRupiah(laporan.ringkasan.total.keluar)}`}
            aksen="keluar"
          />
          <KartuTotal
            label="Saldo akhir"
            nilai={formatRupiah(laporan.ringkasan.total.saldoAkhir)}
            aksen="utama"
          />
        </section>

        <div
          className={
            laporan.ringkasan.pos.length > 1
              ? 'grid items-start gap-6 lg:grid-cols-2'
              : 'grid items-start gap-6'
          }
        >
          {laporan.ringkasan.pos.map((pos) => {
            const kat = katByPos.get(pos.posId)
            const masukKat = kat?.masuk ?? []
            const keluarKat = kat?.keluar ?? []

            return (
              <Card key={pos.posId} className="overflow-hidden p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-lg font-bold text-foreground">
                    {pos.nama}
                  </h2>
                  <span className="rounded-full bg-[var(--semantic-masuk-bg)] px-3 py-0.5 text-xs font-bold text-[var(--semantic-masuk-fg)] tabular-nums">
                    {formatRupiah(pos.saldoAkhir)}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[280px] border-collapse text-sm">
                    <caption className="sr-only">
                      Rincian {pos.nama} bulan{' '}
                      {formatBulanPanjang(laporan.bulan)}
                    </caption>
                    <thead>
                      <tr className="border-b border-border text-left text-xs font-semibold text-muted-foreground">
                        <th scope="col" className="py-2 pr-3">
                          Pos &amp; kategori
                        </th>
                        <th scope="col" className="py-2 pl-3 text-right">
                          Jumlah
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border tabular-nums">
                      <tr>
                        <th
                          scope="row"
                          className="py-2.5 pr-3 text-left font-medium text-foreground"
                        >
                          Saldo awal
                        </th>
                        <td className="py-2.5 pl-3 text-right font-semibold text-foreground">
                          {formatRupiah(pos.saldoAwal)}
                        </td>
                      </tr>

                      {masukKat.map((m) => (
                        <tr key={`masuk-${m.kategoriId}`}>
                          <th
                            scope="row"
                            className="py-2 pr-3 text-left font-normal text-foreground"
                          >
                            Masuk · {m.nama}
                          </th>
                          <td className="py-2 pl-3 text-right text-foreground">
                            {formatRupiah(m.jumlah)}
                          </td>
                        </tr>
                      ))}

                      <tr className="bg-[var(--semantic-masuk-bg)]/70">
                        <th
                          scope="row"
                          className="px-2 py-2.5 text-left font-semibold text-[var(--semantic-masuk-fg)]"
                        >
                          Total masuk
                        </th>
                        <td className="px-2 py-2.5 text-right font-bold text-[var(--semantic-masuk-fg)]">
                          {formatRupiah(pos.masuk)}
                        </td>
                      </tr>

                      {keluarKat.map((k) => (
                        <tr key={`keluar-${k.kategoriId}`}>
                          <th
                            scope="row"
                            className="py-2 pr-3 text-left font-normal text-foreground"
                          >
                            Keluar · {k.nama}
                          </th>
                          <td className="py-2 pl-3 text-right text-foreground">
                            {formatRupiah(k.jumlah)}
                          </td>
                        </tr>
                      ))}

                      <tr className="bg-[var(--semantic-keluar-bg)]/70">
                        <th
                          scope="row"
                          className="px-2 py-2.5 text-left font-semibold text-[var(--semantic-keluar-fg)]"
                        >
                          Total keluar
                        </th>
                        <td className="px-2 py-2.5 text-right font-bold text-[var(--semantic-keluar-fg)]">
                          {formatRupiah(pos.keluar)}
                        </td>
                      </tr>

                      {pos.pindahMasuk > 0 && (
                        <tr className="bg-[var(--semantic-pindah-bg)]/70">
                          <th
                            scope="row"
                            className="px-2 py-2.5 text-left font-medium text-[var(--semantic-pindah-fg)]"
                          >
                            Pindah masuk antar-pos
                          </th>
                          <td className="px-2 py-2.5 text-right font-semibold text-[var(--semantic-pindah-fg)]">
                            +{formatRupiah(pos.pindahMasuk)}
                          </td>
                        </tr>
                      )}

                      {pos.pindahKeluar > 0 && (
                        <tr className="bg-[var(--semantic-pindah-bg)]/70">
                          <th
                            scope="row"
                            className="px-2 py-2.5 text-left font-medium text-[var(--semantic-pindah-fg)]"
                          >
                            Pindah keluar antar-pos
                          </th>
                          <td className="px-2 py-2.5 text-right font-semibold text-[var(--semantic-pindah-fg)]">
                            -{formatRupiah(pos.pindahKeluar)}
                          </td>
                        </tr>
                      )}

                      <tr className="bg-muted/70">
                        <th
                          scope="row"
                          className="px-2 py-3 text-left font-bold text-foreground"
                        >
                          Saldo akhir pos
                        </th>
                        <td className="px-2 py-3 text-right font-serif text-base font-bold text-primary">
                          {formatRupiah(pos.saldoAkhir)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          })}
        </div>

        <Card className="border-primary/35 bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-base font-bold text-foreground">
                Total seluruh pos · {formatBulanPanjang(laporan.bulan)}
              </h2>
              <p className="text-xs text-muted-foreground">
                Saldo awal {formatRupiah(laporan.ringkasan.total.saldoAwal)} ·
                Masuk {formatRupiah(laporan.ringkasan.total.masuk)} · Keluar{' '}
                {formatRupiah(laporan.ringkasan.total.keluar)}
              </p>
            </div>
            <p className="font-serif text-2xl font-bold text-primary tabular-nums">
              {formatRupiah(laporan.ringkasan.total.saldoAkhir)}
            </p>
          </div>
        </Card>
      </main>
    </div>
  )
}

function KartuTotal({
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
    <Card className={`min-w-0 gap-1 p-4 ${kelasBorder}`}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={`break-words font-serif text-lg font-bold tracking-tight tabular-nums sm:text-2xl ${kelasNilai}`}
      >
        {nilai}
      </p>
    </Card>
  )
}
