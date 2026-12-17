import Link from 'next/link'
import {
  ArrowRight,
  Calendar,
  Package,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react'
import { formatJamZona, singkatanZona } from '#/app/admin/format'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import { LABEL_WAKTU_HARIAN } from '#/lib/dkm/skema'
import {
  LABEL_KATEGORI_INVENTARIS,
  LABEL_KONDISI_INVENTARIS,
} from '#/lib/inventaris/skema'
import { formatBulanPanjang, formatRupiah } from '#/lib/kas/format'
import type { BerandaPublik } from '#/lib/publik/beranda'
import type { WaktuPublik } from '#/lib/publik/waktu-berikutnya'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { tambahMenitJam } from '#/lib/tv/progres'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const LABEL_WAKTU: Record<WaktuPublik, string> = {
  subuh: 'Subuh',
  terbit: 'Terbit',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
}

const URUTAN_KARTU_JADWAL: readonly WaktuPublik[] = [
  'subuh',
  'terbit',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

const NAMA_BULAN_PENDEK = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'AGU',
  'SEP',
  'OKT',
  'NOV',
  'DES',
] as const

export function BerandaPublikView({
  data,
  berikut,
  slugMasjid,
}: {
  data: BerandaPublik
  berikut: { waktu: WaktuPublik; besok: boolean }
  slugMasjid?: string
}) {
  const kasHref = slugMasjid ? `/m/${slugMasjid}/kas` : '/kas'
  const kajianHref = slugMasjid ? `/m/${slugMasjid}/kajian` : '/kajian'
  const tvHref = slugMasjid ? `/tv/${slugMasjid}` : '/tv'
  const {
    masjid,
    hariIni,
    jadwal,
    petugasJumat,
    petugasHarian,
    pengurusDkm,
    programDonasi,
    wakafPublik,
    agenda,
    kas,
  } = data
  const jadwalHariIni = jadwal[0]
  const jadwalBesok = jadwal[1]
  const hijriah = formatHijriah(hariIni, masjid.koreksiHijriah)
  const zonaLabel = singkatanZona(masjid.zonaWaktu)
  const jadwalBerikut = berikut.besok
    ? (jadwalBesok ?? jadwalHariIni)
    : jadwalHariIni
  const jamBerikut = jadwalBerikut ? jadwalBerikut[berikut.waktu] : '--:--'

  function subInfoJadwal(w: WaktuPublik): string | null {
    if (!jadwalHariIni) return null
    if (w === 'terbit') return `Dhuha ${jadwalHariIni.dhuha}`
    const menit = masjid.iqamahMenit[w]
    return `Iqamah ${tambahMenitJam(jadwalHariIni[w], menit)}`
  }

  function iqamahBerikut(): string | null {
    if (!jadwalBerikut || berikut.waktu === 'terbit') return null
    const menit = masjid.iqamahMenit[berikut.waktu]
    return `Iqamah ${tambahMenitJam(jadwalBerikut[berikut.waktu], menit)}`
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sidebar-border py-4">
            <div className="flex items-center gap-3">
              <LogoSiMasjid size={36} />
              <span className="font-serif text-lg font-bold tracking-tight">
                SiMasjid
              </span>
              <span className="hidden rounded-full border border-sidebar-border bg-[#153527] px-3 py-0.5 text-xs font-medium text-sidebar-muted sm:inline-block">
                Portal Jamaah
              </span>
            </div>

            <nav
              aria-label="Navigasi beranda publik"
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            >
              <a
                href="#jadwal-salat"
                className="hidden min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-muted transition-colors hover:text-white sm:inline-flex"
              >
                Jadwal salat
              </a>
              <Link
                href={kajianHref}
                className="hidden min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-muted transition-colors hover:text-white sm:inline-flex"
              >
                Kajian &amp; Acara
              </Link>
              {kas !== null && (
                <Link
                  href={kasHref}
                  className="hidden min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-muted transition-colors hover:text-white sm:inline-flex"
                >
                  Laporan kas
                </Link>
              )}
              <Link
                href={tvHref}
                className="hidden min-h-11 items-center rounded-md px-3 text-sm font-medium text-sidebar-muted transition-colors hover:text-white sm:inline-flex"
              >
                Layar TV
              </Link>
              <Button
                asChild
                variant="outline"
                className="min-h-11 border-sidebar-border bg-sidebar-hover text-sidebar-foreground hover:bg-sidebar-accent hover:text-white"
              >
                <Link href="/masuk">Masuk pengurus</Link>
              </Button>
            </nav>
          </div>

          <div className="grid items-end gap-6 py-7 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <span className="inline-flex rounded-full border border-sidebar-border bg-[#153527] px-3 py-1 text-[11px] font-semibold tracking-wider text-[#E8C476] uppercase">
                Waktu Salat Kemenag RI · {zonaLabel}
              </span>
              <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {masjid.nama}
              </h1>
              <p className="text-sm text-sidebar-muted">
                {masjid.alamat}
                {masjid.kabkota ? `, ${masjid.kabkota}` : ''}
              </p>
              <p className="text-sm font-medium text-sidebar-foreground">
                {formatTanggalPanjang(hariIni)}
                {hijriah ? (
                  <span className="text-[#E8C476]"> · {hijriah}</span>
                ) : null}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl border border-brass/50 bg-[#153527] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex rounded-full bg-brass px-3 py-0.5 text-xs font-bold text-[#15201B]">
                    Berikutnya{berikut.besok ? ' (besok)' : ''}
                  </span>
                  <span className="text-xs text-sidebar-muted">
                    {masjid.kabkota ?? masjid.nama} · {zonaLabel}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="font-serif text-2xl font-bold text-white">
                      {LABEL_WAKTU[berikut.waktu]}
                      {berikut.besok ? ' (besok)' : ''}
                    </p>
                    {iqamahBerikut() && (
                      <p className="mt-0.5 text-xs text-sidebar-muted tabular-nums">
                        {iqamahBerikut()}
                      </p>
                    )}
                  </div>
                  <p className="font-serif text-3xl font-bold tracking-tight text-[#E8C476] tabular-nums sm:text-4xl">
                    {jamBerikut}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <nav
            aria-label="Pintasan cepat portal seluler"
            className="flex items-center gap-2 overflow-x-auto pb-4 sm:hidden"
          >
            <Link
              href={kajianHref}
              className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-sidebar-border bg-[#153527] px-3.5 text-xs font-semibold text-sidebar-foreground transition-colors hover:border-brass/60 hover:text-white"
            >
              Kajian &amp; Acara
            </Link>
            {kas !== null && (
              <Link
                href={kasHref}
                className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-sidebar-border bg-[#153527] px-3.5 text-xs font-semibold text-sidebar-foreground transition-colors hover:border-brass/60 hover:text-white"
              >
                Laporan kas
              </Link>
            )}
            <Link
              href={tvHref}
              className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-sidebar-border bg-[#153527] px-3.5 text-xs font-semibold text-[#E8C476] transition-colors hover:border-brass/60 hover:text-white"
            >
              Layar TV
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6">
        <section id="jadwal-salat" aria-labelledby="judul-jadwal-salat">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="judul-jadwal-salat"
              className="font-serif text-xl font-bold tracking-tight text-foreground"
            >
              Jadwal salat hari ini
            </h2>
            <p className="text-xs text-muted-foreground">
              Zona waktu {zonaLabel} · {masjid.zonaWaktu}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {URUTAN_KARTU_JADWAL.map((w) => {
              const aktifHariIni = !berikut.besok && berikut.waktu === w
              const aktifBesok = berikut.besok && w === 'subuh'
              const disorot = aktifHariIni || aktifBesok
              const jam = jadwalHariIni ? jadwalHariIni[w] : '--:--'
              const sub = subInfoJadwal(w)

              return (
                <div
                  key={w}
                  className={
                    disorot
                      ? 'flex flex-col justify-between gap-2 rounded-xl border border-primary bg-primary p-4 text-primary-foreground shadow-sm'
                      : 'flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[0_1px_2px_rgba(21,32,27,0.04)]'
                  }
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={
                        disorot
                          ? 'text-sm font-semibold text-white'
                          : 'text-sm font-medium text-muted-foreground'
                      }
                    >
                      {LABEL_WAKTU[w]}
                    </span>
                    {disorot && (
                      <span className="rounded-full bg-brass px-2 py-0.5 text-[10px] font-bold text-[#15201B]">
                        Berikutnya{aktifBesok ? ' (besok)' : ''}
                      </span>
                    )}
                  </div>
                  <div>
                    <p
                      className={
                        disorot
                          ? 'font-serif text-2xl font-bold text-white tabular-nums'
                          : 'font-serif text-2xl font-bold text-foreground tabular-nums'
                      }
                    >
                      {jam}
                    </p>
                    {sub && (
                      <p
                        className={
                          disorot
                            ? 'mt-0.5 text-xs text-white/85 tabular-nums'
                            : 'mt-0.5 text-xs text-muted-foreground tabular-nums'
                        }
                      >
                        {sub}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <div
          className={
            kas !== null
              ? 'grid items-start gap-6 lg:grid-cols-12'
              : 'grid items-start gap-6'
          }
        >
          <div
            className={
              kas !== null
                ? 'grid gap-6 lg:col-span-7'
                : 'grid gap-6 md:grid-cols-2'
            }
          >
            <section aria-labelledby="judul-petugas-jumat">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>
                      <h2
                        id="judul-petugas-jumat"
                        className="flex items-center gap-2 font-serif text-lg font-bold"
                      >
                        <Users
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        <span>Petugas Jumat</span>
                      </h2>
                    </CardTitle>
                    {petugasJumat && (
                      <span className="rounded-full border border-brass-border bg-brass-soft px-3 py-1 text-xs font-semibold text-brass-text">
                        {formatTanggalPanjang(petugasJumat.tanggal)}
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {petugasJumat === null ? (
                    <p className="text-sm text-muted-foreground">
                      Belum ada petugas
                    </p>
                  ) : (
                    <div className="grid gap-3">
                      <dl className="grid gap-2.5 sm:grid-cols-3">
                        <div className="rounded-lg bg-muted/60 p-3">
                          <dt className="text-xs font-medium text-muted-foreground">
                            Khatib
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-foreground">
                            {petugasJumat.khatib}
                          </dd>
                        </div>
                        <div className="rounded-lg bg-muted/60 p-3">
                          <dt className="text-xs font-medium text-muted-foreground">
                            Imam
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-foreground">
                            {petugasJumat.imam}
                          </dd>
                        </div>
                        <div className="rounded-lg bg-muted/60 p-3">
                          <dt className="text-xs font-medium text-muted-foreground">
                            Muadzin
                          </dt>
                          <dd className="mt-1 text-sm font-semibold text-foreground">
                            {petugasJumat.muadzin || 'Belum diisi'}
                          </dd>
                        </div>
                      </dl>
                      {petugasJumat.tema && (
                        <p className="rounded-lg border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3.5 py-2.5 text-sm text-[var(--semantic-masuk-fg)]">
                          <span className="font-semibold">Tema khutbah: </span>
                          {petugasJumat.tema}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>

            <section aria-labelledby="judul-agenda-14">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>
                      <h2
                        id="judul-agenda-14"
                        className="flex items-center gap-2 font-serif text-lg font-bold"
                      >
                        <Calendar
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        <span>Agenda 14 hari ke depan</span>
                      </h2>
                    </CardTitle>
                    {agenda.length > 0 && (
                      <span className="text-xs font-medium text-muted-foreground tabular-nums">
                        {agenda.length} kegiatan terjadwal
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {agenda.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Belum ada agenda
                    </p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {agenda.map((item) => {
                        const d = new Date(item.mulai)
                        const tanggalNomor = d.toLocaleDateString('id-ID', {
                          timeZone: masjid.zonaWaktu,
                          day: '2-digit',
                        })
                        const bulanIndeks =
                          Number(
                            d.toLocaleDateString('en-CA', {
                              timeZone: masjid.zonaWaktu,
                              month: '2-digit',
                            }),
                          ) - 1
                        const namaBulan =
                          NAMA_BULAN_PENDEK[bulanIndeks] ?? 'BLN'

                        return (
                          <li
                            key={`${item.id}-${item.mulai}`}
                            className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                          >
                            <div
                              aria-hidden="true"
                              className="flex w-12 shrink-0 flex-col items-center rounded-lg border border-brass-border bg-brass-soft py-1.5 text-brass-text"
                            >
                              <span className="font-serif text-base leading-none font-bold tabular-nums">
                                {tanggalNomor}
                              </span>
                              <span className="mt-1 text-[10px] font-bold tracking-wider">
                                {namaBulan}
                              </span>
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-semibold text-foreground">
                                {item.judul}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {[
                                  item.pemateri,
                                  `${formatJamZona(item.mulai, masjid.zonaWaktu)} ${zonaLabel}`,
                                  item.tempat,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </section>
          </div>

          {kas !== null && (
            <section
              aria-labelledby="judul-kas-publik"
              className="lg:col-span-5"
            >
              <Card className="border-primary/40">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>
                      <h2
                        id="judul-kas-publik"
                        className="font-serif text-lg font-bold"
                      >
                        Kas bulan ini
                      </h2>
                    </CardTitle>
                    <span className="rounded-full border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3 py-0.5 text-xs font-semibold text-[var(--semantic-masuk-fg)]">
                      {formatBulanPanjang(kas.bulan)}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="rounded-xl bg-muted/60 p-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      Saldo saat ini (semua pos)
                    </p>
                    <p className="mt-1 font-serif text-2xl font-bold text-foreground tabular-nums sm:text-3xl">
                      {formatRupiah(kas.saldo)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] p-3">
                      <p className="text-xs font-medium text-[var(--semantic-masuk-fg)]">
                        Masuk bulan ini
                      </p>
                      <p className="mt-1 font-serif text-base font-bold text-[var(--semantic-masuk-fg)] tabular-nums sm:text-lg">
                        +{formatRupiah(kas.masuk)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--semantic-keluar-border)] bg-[var(--semantic-keluar-bg)] p-3">
                      <p className="text-xs font-medium text-[var(--semantic-keluar-fg)]">
                        Keluar bulan ini
                      </p>
                      <p className="mt-1 font-serif text-base font-bold text-[var(--semantic-keluar-fg)] tabular-nums sm:text-lg">
                        -{formatRupiah(kas.keluar)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brass-border bg-brass-soft px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-semibold text-brass-text">
                        Infaq Jumat{' '}
                        {formatTanggalPanjang(kas.infaqJumat.tanggal)}
                      </p>
                    </div>
                    <p className="font-serif text-base font-bold text-foreground tabular-nums">
                      {formatRupiah(kas.infaqJumat.jumlah)}
                    </p>
                  </div>

                  <div className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <p>
                      Hanya angka agregat bulanan yang dipublikasikan. Detail
                      transaksi dan nama donatur dirahasiakan.
                    </p>
                  </div>

                  <Button asChild variant="outline" className="min-h-11 w-full">
                    <Link href={kasHref}>
                      <span>Lihat laporan lengkap</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </section>
          )}
        </div>

        {programDonasi && programDonasi.length > 0 && (
          <section aria-labelledby="judul-program-donasi-publik">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="judul-program-donasi-publik"
                className="flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-foreground"
              >
                <Target className="size-5 text-primary" aria-hidden="true" />
                <span>Program Pembangunan &amp; Donasi</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Progres terhubung otomatis dengan pencatatan kas masjid
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {programDonasi.map((prog) => (
                <Card
                  key={prog.id}
                  className="overflow-hidden border-primary/30"
                >
                  <CardContent className="grid gap-4 pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="font-serif text-lg font-bold text-foreground">
                          {prog.judul}
                        </h3>
                        {prog.deskripsi && (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {prog.deskripsi}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full border border-brass-border bg-brass-soft px-2.5 py-0.5 text-xs font-bold text-brass-text tabular-nums">
                        {prog.persenAktual}%
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${prog.persenBar}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-bold text-foreground tabular-nums">
                          {formatRupiah(prog.terkumpulRp)}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          Target {formatRupiah(prog.targetRp)}
                        </span>
                      </div>
                    </div>

                    {prog.qris && (
                      <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
                        <div className="size-16 shrink-0 rounded-lg bg-white p-1.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={prog.qris.url}
                            alt={`QRIS ${prog.judul}`}
                            className="size-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 text-xs">
                          <p className="font-semibold text-foreground">
                            Infak via QRIS · {prog.qris.penerima}
                          </p>
                          {prog.qris.ajakan && (
                            <p className="mt-0.5 line-clamp-2 text-muted-foreground">
                              {prog.qris.ajakan}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {petugasHarian && (
          <section aria-labelledby="judul-petugas-harian-publik">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>
                  <h2
                    id="judul-petugas-harian-publik"
                    className="flex items-center gap-2 font-serif text-lg font-bold"
                  >
                    <Users className="size-4 text-primary" aria-hidden="true" />
                    <span>Petugas Salat Hari Ini</span>
                  </h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {petugasHarian.slots.map((s) => (
                    <div
                      key={s.waktu}
                      className="rounded-lg border border-border bg-muted/40 p-3"
                    >
                      <p className="text-xs font-bold tracking-wider text-primary uppercase">
                        {LABEL_WAKTU_HARIAN[s.waktu]}
                      </p>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Imam
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {s.imam || '—'}
                      </p>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Muadzin
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        {s.muadzin || '—'}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {wakafPublik && wakafPublik.length > 0 && (
          <section aria-labelledby="judul-wakaf-publik">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>
                    <h2
                      id="judul-wakaf-publik"
                      className="flex items-center gap-2 font-serif text-lg font-bold"
                    >
                      <Package
                        className="size-4 text-primary"
                        aria-hidden="true"
                      />
                      <span>Aset Wakaf Masjid</span>
                    </h2>
                  </CardTitle>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {wakafPublik.length} jenis aset tercatat
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {wakafPublik.map((item) => (
                    <div
                      key={item.id}
                      className="flex min-w-0 flex-col justify-between gap-1.5 rounded-lg border border-border bg-muted/30 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono text-[11px] font-semibold text-primary">
                            {item.kode}
                          </span>
                          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {LABEL_KONDISI_INVENTARIS[item.kondisi]}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-foreground">
                          {item.nama}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.jumlah} {item.satuan} ·{' '}
                        {LABEL_KATEGORI_INVENTARIS[item.kategori]} ·{' '}
                        {item.lokasi}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
        )}

        {pengurusDkm && pengurusDkm.length > 0 && (
          <section aria-labelledby="judul-pengurus-dkm">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>
                  <h2
                    id="judul-pengurus-dkm"
                    className="flex items-center gap-2 font-serif text-lg font-bold"
                  >
                    <Users className="size-4 text-primary" aria-hidden="true" />
                    <span>Struktur Pengurus DKM</span>
                  </h2>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pengurusDkm.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
                    >
                      {p.fotoUrl ? (
                        <div className="size-12 shrink-0 overflow-hidden rounded-full border bg-muted">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.fotoUrl}
                            alt={p.nama}
                            className="size-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border bg-muted text-sm font-bold text-muted-foreground">
                          {p.nama.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {p.nama}
                        </p>
                        <p className="truncate text-xs font-medium text-primary">
                          {p.jabatan}
                        </p>
                        {(p.bidang || p.periode) && (
                          <p className="truncate text-xs text-muted-foreground">
                            {[p.bidang, p.periode].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-muted-foreground sm:px-6">
          <p>{masjid.nama} · Dikelola dengan SiMasjid (Open Source)</p>
          <div className="flex flex-wrap items-center gap-4 font-medium">
            <Link
              href={tvHref}
              className="inline-flex min-h-11 items-center text-primary hover:underline"
            >
              Layar TV
            </Link>
            <Link
              href={kajianHref}
              className="inline-flex min-h-11 items-center text-primary hover:underline"
            >
              Kajian &amp; Acara
            </Link>
            {kas !== null && (
              <Link
                href={kasHref}
                className="inline-flex min-h-11 items-center text-primary hover:underline"
              >
                Laporan kas
              </Link>
            )}
            <Link
              href="/masuk"
              className="inline-flex min-h-11 items-center text-primary hover:underline"
            >
              Masuk pengurus
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
