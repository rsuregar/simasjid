import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  Gift,
  HandHeart,
  MessageCircle,
  Package,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  WifiOff,
} from 'lucide-react'
import { LogoSiMasjid } from '#/components/LogoSiMasjid'
import {
  ALASAN_TANPA_BIAYA_BULANAN,
  BARIS_PERBANDINGAN,
  buatTautanWa,
  DAFTAR_FAQ,
  DAFTAR_PAKET,
  KONFIG_PAKET,
  ISI_PAKET_TV,
  LAYAR_TAMBAHAN,
  PAKET_LAYAR,
  PAKET_UNIT_TV,
} from '#/lib/paket/config'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { PratinjauTvInteraktif } from './PratinjauTvInteraktif'

export const metadata: Metadata = {
  title: `${KONFIG_PAKET.brand} · Bayar Sekali, Layar Masjid Menyala Selamanya`,
  description:
    'Layar jadwal salat dan amanah masjid: kas, infak, dan QRIS tampil untuk jamaah. Sekali bayar, server ada di masjid sendiri, tanpa biaya bulanan. Gratis open source untuk dipasang sendiri.',
}

const TIGA_JANJI = [
  {
    ikon: BadgeCheck,
    judul: 'Tanpa biaya bulanan',
    deskripsi:
      'Bayar sekali, layar milik masjid. Tidak ada tagihan bulanan maupun tahunan.',
  },
  {
    ikon: HandHeart,
    judul: 'Jamaah percaya',
    deskripsi:
      'Saldo kas, infak Jumat, dan progres donasi tampil langsung dari buku kas, lengkap dengan QRIS. Data tersimpan di perangkat masjid sendiri.',
  },
  {
    ikon: Smartphone,
    judul: 'Pengurus tenang',
    deskripsi:
      'Layar tetap jalan tanpa internet, diatur dari HP lewat Wi-Fi masjid, dan ada orang yang menjawab WhatsApp Anda bila butuh bantuan.',
  },
] as const

const FITUR_DKM = [
  {
    ikon: Wallet,
    judul: 'Kas Transparan',
    deskripsi:
      'Catat masuk/keluar per pos, pembatalan beralasan, cetak mading, dan kirim ringkasan ke grup WhatsApp jamaah.',
  },
  {
    ikon: QrCode,
    judul: 'ZISWAF, Donasi & QRIS',
    deskripsi:
      'Zakat, infak, wakaf, dan mustahik; progres target donasi tampil di layar bersama QRIS masjid.',
  },
  {
    ikon: CalendarDays,
    judul: 'Kajian, Agenda & Petugas',
    deskripsi:
      'Khatib dan imam Jumat, agenda dengan pendaftaran jamaah, serta siaran kajian YouTube.',
  },
  {
    ikon: WifiOff,
    judul: 'Tahan Internet Mati',
    deskripsi:
      'Jadwal tersimpan di TV dan dihitung dari lokasi masjid, sehingga hitung mundur tetap tepat.',
  },
  {
    ikon: Package,
    judul: 'Inventaris & Ruangan',
    deskripsi:
      'Data aset, peminjaman barang, dan jadwal pemakaian aula agar tidak bentrok.',
  },
  {
    ikon: Building2,
    judul: 'Banyak Masjid, Satu Server',
    deskripsi:
      'Beberapa masjid dan mushola yang memakai satu server SiMasjid bisa dikelola dari satu tempat.',
  },
] as const

const LANGKAH_PASANG = [
  {
    nomor: '01',
    judul: 'Pilih Paket',
    deskripsi:
      'Pasang sendiri gratis, Desktop Pro untuk PC yang sudah ada, Box Server, atau paket TV lengkap.',
  },
  {
    nomor: '02',
    judul: 'Kami Setel Data Masjid',
    deskripsi:
      'Nama masjid, kota jadwal Kemenag, dan tema sudah disetel sebelum dikirim atau dipasang.',
  },
  {
    nomor: '03',
    judul: 'Colok & Langsung Jalan',
    deskripsi:
      'Sambungkan listrik, HDMI, dan Wi-Fi masjid, lalu atur layar dan laporan kas dari HP pengurus.',
  },
] as const

export default function PaketPage() {
  const linkWaUmum = buatTautanWa(
    'Assalamu’alaikum, saya ingin konsultasi pemasangan *SiMasjid* untuk masjid kami.',
  )
  const linkWaYayasan = buatTautanWa(
    'Assalamu’alaikum, saya ingin menanyakan paket *Yayasan / Multi-Masjid SiMasjid*.',
  )
  const linkWaWakaf = buatTautanWa(
    'Assalamu’alaikum, saya ingin *mewakafkan layar SiMasjid* untuk sebuah masjid. Mohon info paket dan caranya.',
  )

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
      {/* Navigasi Ringkas */}
      <header className="sticky top-0 z-30 border-b border-sidebar-border/80 bg-[#0E231A]/95 text-[#F4F1E8] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoSiMasjid size={32} />
            <div className="leading-tight">
              <div className="font-serif text-base font-bold tracking-tight">
                {KONFIG_PAKET.brand}
              </div>
              <div className="text-[11px] text-[#B7C8BF]">
                {KONFIG_PAKET.taglineBrand}
              </div>
            </div>
          </Link>

          <nav
            aria-label="Navigasi paket"
            className="hidden items-center gap-6 text-sm font-medium text-[#D8E2DC] md:flex"
          >
            <a href="#paket" className="hover:text-[#E8C476]">
              Paket
            </a>
            <a href="#kenapa" className="hover:text-[#E8C476]">
              Tanpa Biaya Bulanan
            </a>
            <a href="#wakaf" className="hover:text-[#E8C476]">
              Wakaf Layar
            </a>
            <a href="#faq" className="hover:text-[#E8C476]">
              FAQ
            </a>
          </nav>

          <Button
            asChild
            size="sm"
            className="min-h-9 bg-[#C99B45] font-semibold text-[#0E231A] hover:bg-[#E8C476]"
          >
            <a href={linkWaUmum} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>Tanya WA</span>
            </a>
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#153527] via-[#0E231A] to-[#0A1812] text-[#F4F1E8]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-5">
            <Badge className="border-[#C99B45]/50 bg-[#C99B45]/15 text-[#E8C476] hover:bg-[#C99B45]/20">
              Tanpa Biaya Bulanan · Bebas Iklan
            </Badge>

            <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]">
              Bayar Sekali, Layar Masjid Menyala Selamanya
            </h1>

            <p className="text-base leading-relaxed text-[#CBD8D1]">
              Jadwal salat, pengumuman, dan{' '}
              <strong className="font-semibold text-white">
                kas masjid yang bisa dilihat jamaah
              </strong>{' '}
              dalam satu layar. Servernya ada di masjid Anda sendiri. Kami
              setel, pasang, dan dampingi.
            </p>

            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-12 bg-[#C99B45] px-6 text-sm font-bold text-[#0E231A] hover:bg-[#E8C476]"
              >
                <a href={linkWaUmum} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>Konsultasi via WhatsApp</span>
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="min-h-12 border-[#3C6A55] bg-transparent px-5 text-sm font-semibold text-[#F4F1E8] hover:bg-white/10 hover:text-white"
              >
                <a href="#paket">
                  <span>Lihat Harga</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-[#B7C8BF]">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck
                  className="size-4 text-[#E8C476]"
                  aria-hidden="true"
                />
                Server di masjid sendiri
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="size-4 text-[#E8C476]" aria-hidden="true" />
                Jalan tanpa internet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="size-4 text-[#E8C476]"
                  aria-hidden="true"
                />
                Data milik masjid
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="size-4 text-[#E8C476]" aria-hidden="true" />
                Garansi perangkat 1 tahun
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <PratinjauTvInteraktif />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-16 sm:px-6">
        {/* Tiga Janji */}
        <section aria-labelledby="judul-janji" className="space-y-8">
          <h2 id="judul-janji" className="sr-only">
            Tiga janji SiMasjid
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {TIGA_JANJI.map((j) => {
              const Icon = j.ikon
              return (
                <div
                  key={j.judul}
                  className="rounded-2xl border border-border bg-card p-6"
                >
                  <div className="inline-flex size-11 items-center justify-center rounded-xl bg-[#C99B45]/15 text-[#825D15]">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-serif text-xl font-bold">
                    {j.judul}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {j.deskripsi}
                  </p>
                </div>
              )
            })}
          </div>
        </section>

        {/* Pilihan Paket Utama */}
        <section id="paket" className="scroll-mt-20 space-y-8">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <Badge variant="outline" className="border-primary/30 text-primary">
              Sekali Bayar
            </Badge>
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              Pilih Paket Sesuai Kesiapan Masjid
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              {KONFIG_PAKET.catatanPromo}
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {DAFTAR_PAKET.map((paket) => (
              <Card
                key={paket.id}
                className={
                  paket.unggulan
                    ? 'relative flex flex-col border-2 border-[#C99B45] shadow-lg'
                    : 'flex flex-col border-border'
                }
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="font-serif text-xl font-bold">
                        {paket.nama}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {paket.subjudul}
                      </CardDescription>
                    </div>
                    {paket.badge && (
                      <Badge
                        className={
                          paket.unggulan
                            ? 'shrink-0 bg-[#C99B45] text-[#0E231A] hover:bg-[#C99B45]'
                            : 'shrink-0 bg-primary/10 text-primary hover:bg-primary/10'
                        }
                      >
                        {paket.badge}
                      </Badge>
                    )}
                  </div>

                  <div className="pt-2">
                    {paket.hargaCoret && (
                      <div className="text-xs font-medium text-muted-foreground line-through">
                        {paket.hargaCoret}
                      </div>
                    )}
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif text-3xl font-bold tracking-tight text-foreground tabular-nums">
                        {paket.harga}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {paket.satuan}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {paket.catatanHarga}
                    </p>
                  </div>
                </CardHeader>

                <CardContent className="flex-1">
                  <ul className="space-y-2.5 text-sm">
                    {paket.fitur.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 size-4 shrink-0 text-primary"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter>
                  <Button
                    asChild
                    className={
                      paket.unggulan
                        ? 'min-h-11 w-full bg-[#185C3E] font-semibold text-white hover:bg-[#124830]'
                        : 'min-h-11 w-full'
                    }
                    variant={paket.id === 'gratis' ? 'outline' : 'default'}
                  >
                    <a
                      href={paket.hrefCta}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {paket.eksternal ? (
                        <ExternalLink className="size-4" aria-hidden="true" />
                      ) : (
                        <MessageCircle className="size-4" aria-hidden="true" />
                      )}
                      <span>{paket.teksCta}</span>
                    </a>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* SiMasjid Layar (segera hadir) */}
          <Card className="border-dashed border-border bg-muted/30">
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-serif text-xl font-bold">
                    {PAKET_LAYAR.nama}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {PAKET_LAYAR.subjudul}
                  </CardDescription>
                </div>
                <Badge className="bg-[#C99B45] text-[#0E231A] hover:bg-[#C99B45]">
                  {PAKET_LAYAR.badge}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {PAKET_LAYAR.opsi.map((opsi) => (
                  <div
                    key={opsi.nama}
                    className="rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div className="font-serif text-base font-bold">
                      {opsi.nama}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {opsi.deskripsi}
                    </p>
                    <div className="mt-2 text-xs text-muted-foreground line-through">
                      {opsi.hargaCoret}
                    </div>
                    <div className="font-serif text-xl font-bold text-primary tabular-nums">
                      {opsi.harga}
                    </div>
                  </div>
                ))}
              </div>
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {PAKET_LAYAR.fitur.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {PAKET_LAYAR.catatan}
              </p>
            </CardContent>
            <CardFooter>
              <Button asChild variant="outline" className="min-h-10">
                <a
                  href={PAKET_LAYAR.hrefCta}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>{PAKET_LAYAR.teksCta}</span>
                </a>
              </Button>
            </CardFooter>
          </Card>

          {/* Paket Lengkap Sekalian Unit TV */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-serif text-xl font-bold">
                    Paket TV Lengkap (Terima Beres)
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Belum punya TV? Sekali bayar, semua ini sudah termasuk.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="border-[#C99B45] text-[#825D15]"
                >
                  Promo Perintis
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {ISI_PAKET_TV.map((isi) => (
                  <li key={isi} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{isi}</span>
                  </li>
                ))}
              </ul>
              <div className="grid gap-4 sm:grid-cols-3">
                {PAKET_UNIT_TV.map((item) => (
                  <div
                    key={item.ukuran}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div>
                      <div className="font-serif text-lg font-bold text-foreground">
                        {item.ukuran}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.rekomendasi}
                      </p>
                      <div className="mt-3 text-xs text-muted-foreground line-through">
                        {item.hargaCoret}
                      </div>
                      <div className="font-serif text-2xl font-bold text-primary tabular-nums">
                        {item.harga}
                      </div>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="min-h-10 w-full"
                    >
                      <a
                        href={buatTautanWa(item.pesanWa)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="size-4" aria-hidden="true" />
                        <span>Pesan {item.ukuran}</span>
                      </a>
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Layar Tambahan */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h3 className="font-serif text-lg font-bold">
                  {LAYAR_TAMBAHAN.nama}
                </h3>
                <span className="font-serif text-lg font-bold text-primary tabular-nums">
                  {LAYAR_TAMBAHAN.harga}
                </span>
                <span className="text-sm text-muted-foreground">
                  {LAYAR_TAMBAHAN.satuan}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                {LAYAR_TAMBAHAN.deskripsi}
              </p>
            </div>
            <Button asChild variant="outline" className="min-h-10 shrink-0">
              <a
                href={LAYAR_TAMBAHAN.hrefCta}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>{LAYAR_TAMBAHAN.teksCta}</span>
              </a>
            </Button>
          </div>
        </section>

        {/* Kenapa Tanpa Biaya Bulanan */}
        <section
          id="kenapa"
          className="scroll-mt-20 rounded-2xl border border-border bg-card p-6 sm:p-10"
        >
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              Kenapa tidak ada biaya bulanan?
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Karena SiMasjid berjalan di masjid Anda sendiri, bukan di server
              sewaan yang harus dibayar terus-menerus.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {ALASAN_TANPA_BIAYA_BULANAN.map((alasan) => (
              <div
                key={alasan.judul}
                className="rounded-xl border border-[#185C3E]/30 bg-[#185C3E]/5 p-5"
              >
                <h3 className="flex items-start gap-2.5 font-serif text-lg font-bold text-[#185C3E]">
                  <CheckCircle2
                    className="mt-1 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{alasan.judul}</span>
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground">
                  {alasan.deskripsi}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Wakaf Layar */}
        <section
          id="wakaf"
          className="scroll-mt-20 rounded-2xl bg-[#F6EEDC] p-7 sm:p-10"
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#825D15] uppercase">
                <Gift className="size-4" aria-hidden="true" />
                <span>Wakaf Layar</span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[#0E231A] sm:text-3xl">
                Hadiahkan layar untuk masjid kampung halaman
              </h2>
              <p className="text-sm leading-relaxed text-[#4A4234] sm:text-base">
                Pilih paket dan masjid tujuan. Kami setel, kirim, dan pasang,
                lalu mengirimkan foto pemasangan kepada Anda. Amal jariyah yang
                dilihat jamaah setiap waktu salat.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="min-h-12 shrink-0 bg-[#185C3E] px-6 font-bold text-white hover:bg-[#124830]"
            >
              <a href={linkWaWakaf} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>Wakafkan Layar</span>
              </a>
            </Button>
          </div>
        </section>

        {/* Cara Kerja 3 Langkah */}
        <section className="space-y-8">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              Tiga Langkah, Langsung Menyala
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Dirancang untuk pengurus masjid non-teknis tanpa keyboard atau
              mouse setelah pemasangan.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {LANGKAH_PASANG.map((step) => (
              <Card key={step.nomor} className="border-border">
                <CardHeader className="space-y-3">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 font-serif text-base font-bold text-primary tabular-nums">
                    {step.nomor}
                  </span>
                  <CardTitle className="font-serif text-lg font-bold">
                    {step.judul}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed">
                    {step.deskripsi}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {/* Fitur DKM */}
        <section id="fitur" className="scroll-mt-20 space-y-8">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              Bukan Sekadar Jam Azan
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Layar yang sama juga menjadi buku kas, papan infak, dan jadwal
              kegiatan masjid.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FITUR_DKM.map((f) => {
              const Icon = f.ikon
              return (
                <Card key={f.judul} className="border-border">
                  <CardHeader className="space-y-2.5">
                    <div className="inline-flex size-10 items-center justify-center rounded-lg bg-[#185C3E]/10 text-[#185C3E]">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="font-serif text-lg font-bold">
                      {f.judul}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed">
                      {f.deskripsi}
                    </CardDescription>
                  </CardHeader>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Tabel Perbandingan */}
        <section id="perbandingan" className="scroll-mt-20 space-y-6">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              SiMasjid vs Jam Digital TV Biasa
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Sama-sama sekali bayar. Bedanya ada pada apa yang dilihat jamaah.
            </p>
          </div>

          <Card className="overflow-hidden border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead className="border-b border-border bg-muted/60">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold text-foreground">
                      Kemampuan
                    </th>
                    <th className="bg-[#185C3E]/8 px-5 py-3.5 font-semibold text-[#185C3E]">
                      SiMasjid
                    </th>
                    <th className="px-5 py-3.5 font-semibold text-muted-foreground">
                      Jam TV Biasa
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {BARIS_PERBANDINGAN.map((baris) => (
                    <tr key={baris.fitur}>
                      <td className="px-5 py-3.5 font-medium text-foreground">
                        {baris.fitur}
                      </td>
                      <td className="bg-[#185C3E]/5 px-5 py-3.5 font-semibold text-[#185C3E]">
                        <span className="inline-flex items-center gap-1.5">
                          <Check
                            className="size-4 shrink-0"
                            aria-hidden="true"
                          />
                          {baris.simasjid}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-muted-foreground">
                        {baris.biasa}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Yayasan / Multi-Masjid */}
        <section className="rounded-2xl border border-[#274B3B] bg-gradient-to-br from-[#153527] to-[#0E231A] p-7 text-[#F4F1E8] sm:p-10">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#E8C476] uppercase">
                <Building2 className="size-4" aria-hidden="true" />
                <span>Yayasan, Sekolah &amp; Jaringan Masjid</span>
              </div>
              <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                Kelola Beberapa Masjid &amp; Mushola dari Satu Server
              </h2>
              <p className="text-sm leading-relaxed text-[#CBD8D1] sm:text-base">
                Cocok untuk yayasan dengan satu server pusat atau yang memasang
                sendiri (self-host): semua masjid di bawahnya memakai server
                yang sama. Tersedia jasa kustom branding, migrasi data kas,
                serta pelatihan pengurus langsung atau daring.
              </p>
            </div>
            <Button
              asChild
              size="lg"
              className="min-h-12 shrink-0 bg-[#C99B45] px-6 font-bold text-[#0E231A] hover:bg-[#E8C476]"
            >
              <a href={linkWaYayasan} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>Diskusi Paket Yayasan</span>
              </a>
            </Button>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 space-y-6">
          <div className="mx-auto max-w-2xl space-y-2 text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
              Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <div className="mx-auto grid max-w-3xl gap-3">
            {DAFTAR_FAQ.map((item) => (
              <details
                key={item.tanya}
                className="group rounded-xl border border-border bg-card p-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-base font-bold text-foreground">
                  <span>{item.tanya}</span>
                  <span
                    aria-hidden="true"
                    className="text-xl leading-none text-primary transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {item.jawab}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoSiMasjid size={28} />
            <div>
              <span className="font-semibold text-foreground">
                {KONFIG_PAKET.brand}
              </span>{' '}
              · Open source lisensi MIT · WA {KONFIG_PAKET.whatsappDisplay}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/" className="hover:text-foreground">
              Portal Masjid
            </Link>
            <Link href="/tv" className="hover:text-foreground">
              Layar TV
            </Link>
            <Link href="/remote" className="hover:text-foreground">
              Remote HP
            </Link>
            <a
              href={KONFIG_PAKET.repoGithub}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
