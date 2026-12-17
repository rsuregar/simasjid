import Link from 'next/link'
import { and, desc, eq, gt, isNull, or } from 'drizzle-orm'
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  ExternalLink,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  Megaphone,
  MonitorPlay,
  Package,
  Plus,
  QrCode,
  Radio,
  Settings,
  Target,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  agendaDalam7Hari,
  daftarAgenda,
  daftarTayangan,
} from '#/lib/admin/aksi-m2'
import { daftarSiaran, siaranDalamJendela } from '#/lib/admin/aksi-m3'
import { daftarPeringatan } from '#/lib/admin/peringatan'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeranAtauRedirect } from './akses'
import { db } from '#/lib/db/client'
import { pengumuman, petugasJumat, ruanganBooking } from '#/lib/db/schema'
import { daftarDonasiPublik } from '#/lib/donasi/publik'
import { muatHalamanKas } from '#/lib/kas/baca'
import { formatRupiah } from '#/lib/kas/format'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { MagicCard } from '@/components/ui/magic-card'
import {
  empatJumatBerikutnya,
  formatJamZona,
  formatSisaWaktu,
  formatTanggalPendek,
  formatWaktuZona,
  zonaAtauBawaan,
} from './format'
import type { RuteAdmin } from './AdminShell'
import { PosterQrPortal } from '#/components/admin/PosterQrPortal'
import { TombolHentikanPengumuman } from './TombolHentikanPengumuman'

export const dynamic = 'force-dynamic'

type TautanCepat = {
  href: RuteAdmin
  judul: string
  keterangan: string
  icon: LucideIcon
  peran: readonly Peran[]
}

const PINTASAN_CEPAT: readonly TautanCepat[] = [
  {
    href: '/admin/kas',
    judul: 'Catat transaksi',
    keterangan: 'Pemasukan, keluar, dan pindah pos kas.',
    icon: Wallet,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/pengumuman',
    judul: 'Kirim pengumuman',
    keterangan: 'Darurat atau kabar duka ke layar TV.',
    icon: Megaphone,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/petugas',
    judul: 'Atur petugas Jumat',
    keterangan: 'Khatib, imam, muadzin, dan tema khutbah.',
    icon: Users,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/tayangan',
    judul: 'Kelola tayangan',
    keterangan: 'Teks berjalan, poster, ayat, dan doa.',
    icon: MonitorPlay,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/agenda',
    judul: 'Kelola agenda',
    keterangan: 'Jadwal kajian dan kegiatan 7 hari ke depan.',
    icon: CalendarDays,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/siaran',
    judul: 'Atur siaran TV',
    keterangan: 'Video YouTube kajian dan murottal otomatis.',
    icon: Radio,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/qris',
    judul: 'Atur QRIS infak',
    keterangan: 'Kode QRIS dan status tampil di layar TV.',
    icon: QrCode,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/inventaris',
    judul: 'Inventaris & aset',
    keterangan: 'Barang masjid, peminjaman warga, dan jadwal servis.',
    icon: Package,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/ziswaf',
    judul: 'ZISWAF & Kurban',
    keterangan: 'Buku zakat fitrah/maal dan panitia kurban.',
    icon: HandHeart,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/donasi',
    judul: 'Program donasi',
    keterangan: 'Progres target pembangunan tertaut ke pos kas.',
    icon: Target,
    peran: ['admin', 'bendahara', 'editor'],
  },
  {
    href: '/admin/kajian',
    judul: 'Kajian & Acara',
    keterangan: 'Arsip rekaman kajian YouTube dan pendaftaran acara jamaah.',
    icon: GraduationCap,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/jamaah',
    judul: 'Mustahik & Donatur',
    keterangan: 'Direktori privat penerima manfaat ZISWAF dan donatur tetap.',
    icon: HeartHandshake,
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/ruangan',
    judul: 'Booking Ruangan',
    keterangan: 'Jadwal peminjaman aula/fasilitas dengan cek bentrok otomatis.',
    icon: CalendarCheck,
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/jadwal',
    judul: 'Pengaturan jadwal',
    keterangan: 'Koreksi waktu, iqamah, dan sinkronisasi.',
    icon: Clock,
    peran: ['admin'],
  },
  {
    href: '/admin/pengaturan',
    judul: 'Profil & tema TV',
    keterangan: 'Identitas masjid, lokasi, audio, dan kas publik.',
    icon: Settings,
    peran: ['admin'],
  },
]

const LABEL_TEMA: Record<string, string> = {
  zaitun: 'Zaitun',
  kobalt: 'Kobalt',
  pualam: 'Pualam',
  bata: 'Bata',
  arang: 'Arang',
}

const LABEL_BUNYI_PENGINGAT: Record<string, string> = {
  mati: 'Mati',
  bip: 'Bip lembut',
  nada: 'Nada pengingat',
}

async function muatDataBeranda(
  pengguna: { peran: string[]; nonaktifPada: Date | null; masjidId: number },
  bolehLihatKas: boolean,
) {
  const nowMs = Date.now()
  const now = new Date(nowMs)
  const { masjidId } = pengguna

  const [
    m,
    peringatan,
    pengumumanAktif,
    semuaTayangan,
    semuaAgenda,
    semuaSiaran,
    dataKas,
    programDonasi,
    bookingMendatang,
  ] = await Promise.all([
    bacaMasjid(db, masjidId),
    daftarPeringatan(db, nowMs, masjidId),
    db
      .select()
      .from(pengumuman)
      .where(
        and(
          eq(pengumuman.masjidId, masjidId),
          isNull(pengumuman.dihentikanPada),
          gt(pengumuman.selesai, now),
        ),
      )
      .orderBy(desc(pengumuman.mulai), desc(pengumuman.id)),
    daftarTayangan(db, masjidId),
    daftarAgenda(db, masjidId),
    daftarSiaran(db, masjidId),
    bolehLihatKas
      ? muatHalamanKas(db, pengguna, {}, nowMs)
      : Promise.resolve(null),
    daftarDonasiPublik(db, masjidId),
    db
      .select({
        id: ruanganBooking.id,
        status: ruanganBooking.status,
      })
      .from(ruanganBooking)
      .where(
        and(
          eq(ruanganBooking.masjidId, masjidId),
          or(
            eq(ruanganBooking.status, 'diajukan'),
            eq(ruanganBooking.status, 'disetujui'),
          ),
          gt(ruanganBooking.selesai, now),
        ),
      ),
  ])

  const zona = zonaAtauBawaan(m?.zonaWaktu)
  const hariIni = tanggalDiZona(nowMs, zona)
  const jumatBerikutnya = empatJumatBerikutnya(nowMs, zona)[0]

  const [petugasMingguIni] = jumatBerikutnya
    ? await db
        .select()
        .from(petugasJumat)
        .where(
          and(
            eq(petugasJumat.masjidId, masjidId),
            eq(petugasJumat.tanggal, jumatBerikutnya),
          ),
        )
        .limit(1)
    : [undefined]

  const jumlahTayanganAktif = semuaTayangan.filter((t) => t.aktif).length
  const jumlahAgendaMendatang = agendaDalam7Hari(
    semuaAgenda,
    hariIni,
    zona,
    nowMs,
  ).length
  const siaranHariIni = siaranDalamJendela(semuaSiaran, hariIni, zona, 1)

  return {
    nowMs,
    hariIni,
    masjid: m,
    zona,
    peringatan,
    pengumumanAktif,
    jumatBerikutnya,
    petugasMingguIni: petugasMingguIni ?? null,
    jumlahTayanganAktif,
    jumlahAgendaMendatang,
    siaranHariIni,
    dataKas,
    programDonasi,
    bookingMenunggu: bookingMendatang.filter((b) => b.status === 'diajukan')
      .length,
    bookingDisetujui: bookingMendatang.filter((b) => b.status === 'disetujui')
      .length,
  }
}

export default async function BerandaAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ akses?: string }>
}) {
  const { akses } = await searchParams
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara', 'editor')
  const peranPengguna = sesi.konteks?.peranDiMasjid ?? sesi.user.peran ?? []
  const bolehKelolaKonten =
    peranPengguna.includes('owner') ||
    peranPengguna.includes('admin') ||
    peranPengguna.includes('editor')
  const bolehKelolaKas =
    peranPengguna.includes('owner') ||
    peranPengguna.includes('admin') ||
    peranPengguna.includes('bendahara')
  const adalahAdmin =
    peranPengguna.includes('owner') || peranPengguna.includes('admin')

  const {
    nowMs,
    hariIni,
    masjid,
    zona,
    peringatan,
    pengumumanAktif,
    jumatBerikutnya,
    petugasMingguIni,
    jumlahTayanganAktif,
    jumlahAgendaMendatang,
    siaranHariIni,
    dataKas,
    programDonasi,
    bookingMenunggu,
    bookingDisetujui,
  } = await muatDataBeranda(
    {
      peran: peranPengguna,
      nonaktifPada: sesi.user.nonaktifPada ?? null,
      masjidId: sesi.masjidId,
    },
    bolehKelolaKas,
  )

  const urlTv = masjid && masjid.id !== 1 ? `/tv/${masjid.slug}` : '/tv'
  const urlTvPratinjau =
    masjid && masjid.id !== 1
      ? `/tv/${masjid.slug}?pratinjau=1`
      : '/tv?pratinjau=1'

  const adalahOwner = peranPengguna.includes('owner')
  const pintasanTerlihat = PINTASAN_CEPAT.filter(
    (item) =>
      adalahOwner ||
      peranPengguna.some((p) => (item.peran as readonly string[]).includes(p)),
  )

  const runningText = masjid?.runningText?.trim() ?? ''
  const labelTema = LABEL_TEMA[masjid?.tema ?? 'zaitun'] ?? 'Zaitun'
  const labelBunyi =
    LABEL_BUNYI_PENGINGAT[masjid?.bunyiPengingat ?? 'mati'] ?? 'Mati'
  const labelSuaraPengumuman = masjid?.suaraPengumuman
    ? 'Suara pengumuman aktif'
    : 'Suara pengumuman nonaktif'

  const qrisAda = Boolean(masjid?.qrisUrl)
  const qrisTampil = qrisAda && Boolean(masjid?.qrisTampil)

  return (
    <div className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground">
            Beranda
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {masjid?.nama ?? 'SiMasjid'}
            {masjid?.kabkota ? ` · ${masjid.kabkota}` : ''} ·{' '}
            {formatTanggalPendek(hariIni)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PosterQrPortal
            namaMasjid={masjid?.nama ?? 'SiMasjid'}
            alamatMasjid={masjid?.alamat ?? undefined}
            slugMasjid={masjid && masjid.id !== 1 ? masjid.slug : undefined}
            tampilkanKasPublik={Boolean(masjid?.tampilkanKasPublik ?? true)}
          />
          <Button asChild variant="outline" className="min-h-11">
            <a href={urlTv} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" aria-hidden="true" />
              <span>Buka layar TV</span>
            </a>
          </Button>
          {bolehKelolaKas && (
            <Button asChild className="min-h-11">
              <Link href="/admin/kas">
                <Plus className="size-4" aria-hidden="true" />
                <span>Catat transaksi</span>
              </Link>
            </Button>
          )}
        </div>
      </div>

      {akses === 'ditolak' && (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Anda tidak punya akses ke halaman itu.
          </AlertDescription>
        </Alert>
      )}

      {(bookingMenunggu > 0 || bookingDisetujui > 0) && (
        <Alert>
          <CalendarCheck className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Booking ruangan mendatang:{' '}
              <strong>{bookingDisetujui} disetujui</strong>
              {bookingMenunggu > 0 && (
                <>
                  {' '}
                  · <strong>{bookingMenunggu} menunggu persetujuan</strong>
                </>
              )}
              .
            </span>
            <Link
              href="/admin/ruangan"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Kelola booking
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                <h2 className="text-base font-semibold">Status layar</h2>
              </CardTitle>
              <CardDescription>
                Pantau kesiapan jadwal salat Kemenag dan data petugas.
              </CardDescription>
            </div>
            {peringatan.length === 0 && (
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] px-3 py-1 text-xs font-semibold text-[var(--semantic-masuk-fg)]">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-[var(--semantic-masuk-fg)]"
                />
                Semua siap tayang
              </span>
            )}
          </div>
        </CardHeader>
        {peringatan.length > 0 && (
          <CardContent className="grid gap-2.5">
            {peringatan.map((p) => {
              const targetPetugas = p.kode === 'petugas-jumat-kosong'
              const targetInventaris =
                p.kode === 'inventaris-pinjaman-terlambat' ||
                p.kode === 'inventaris-servis-jatuh-tempo'
              const bisaPerbaiki =
                targetPetugas || targetInventaris
                  ? bolehKelolaKonten
                  : adalahAdmin
              const hrefPerbaiki = targetPetugas
                ? '/admin/petugas'
                : targetInventaris
                  ? '/admin/inventaris'
                  : '/admin/jadwal'
              const labelPerbaiki = targetPetugas
                ? 'Isi petugas Jumat'
                : targetInventaris
                  ? 'Buka inventaris'
                  : 'Periksa jadwal'
              return (
                <Alert
                  key={p.kode}
                  variant={
                    targetPetugas || p.kode === 'inventaris-servis-jatuh-tempo'
                      ? 'warning'
                      : 'destructive'
                  }
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <AlertDescription>{p.pesan}</AlertDescription>
                  </div>
                  {bisaPerbaiki && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="min-h-11 shrink-0 bg-card text-foreground"
                    >
                      <Link href={hrefPerbaiki}>{labelPerbaiki}</Link>
                    </Button>
                  )}
                </Alert>
              )
            })}
          </CardContent>
        )}
      </Card>

      {pengumumanAktif.length > 0 && (
        <Card className="border-[var(--semantic-danger-border)] bg-[var(--semantic-danger-bg)]/60">
          <CardHeader className="pb-3">
            <CardTitle>
              <h2 className="text-base font-semibold text-[var(--semantic-danger-fg)]">
                Pengumuman darurat sedang tayang ({pengumumanAktif.length})
              </h2>
            </CardTitle>
            <CardDescription>
              Pengumuman mengambil alih layar TV sampai selesai atau dihentikan.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {pengumumanAktif.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-lg border border-[var(--semantic-danger-border)] bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="destructive">{item.jenis}</Badge>
                    <span className="font-semibold text-foreground">
                      {item.judul}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {item.isi}
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Berakhir {formatWaktuZona(item.selesai, zona)} (
                    {formatSisaWaktu(item.selesai.getTime(), nowMs)})
                  </p>
                </div>
                {bolehKelolaKonten && <TombolHentikanPengumuman id={item.id} />}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="min-w-0 overflow-hidden lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <CardTitle>
                  <h2 className="text-base font-semibold">
                    Pratinjau layar TV (16:9)
                  </h2>
                </CardTitle>
                <CardDescription>
                  Layar siaga aktual tanpa membuka tab baru.
                </CardDescription>
              </div>
              <Badge className="border border-[var(--semantic-masuk-border)] bg-[var(--semantic-masuk-bg)] text-[var(--semantic-masuk-fg)]">
                Tema: {labelTema} · {jumlahTayanganAktif} tayangan aktif
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex min-w-0 flex-col gap-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-[#0E1E16]">
              <iframe
                src={urlTvPratinjau}
                title="Pratinjau layar TV"
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <p className="min-w-0 flex-1 truncate">
                {runningText
                  ? `Teks berjalan: ${runningText}`
                  : 'Teks berjalan belum diisi'}{' '}
                · Audio: {labelBunyi} · {labelSuaraPengumuman}
              </p>
              {adalahAdmin && (
                <Link
                  href="/admin/pengaturan"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <span>Atur tampilan</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0 border-primary/25 lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle>
              <h2 className="font-serif text-lg font-bold">
                Ringkasan operasional
              </h2>
            </CardTitle>
            <CardDescription>
              Kondisi konten layar TV dan catatan masjid terbaru.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              <BarisRingkasan
                judul="Petugas Jumat minggu ini"
                isi={
                  petugasMingguIni
                    ? `${jumatBerikutnya ? formatTanggalPendek(jumatBerikutnya) : 'Jumat'} · Khatib ${petugasMingguIni.khatib}`
                    : `${jumatBerikutnya ? formatTanggalPendek(jumatBerikutnya) : 'Jumat'} · Belum diisi`
                }
                href={bolehKelolaKonten ? '/admin/petugas' : undefined}
                labelTautan="Petugas"
              />

              {dataKas && (
                <BarisRingkasan
                  judul={`Kas masjid (${dataKas.bulan})`}
                  isi={`Saldo ${formatRupiah(dataKas.ringkasan.total.saldoAkhir)} · Masuk ${formatRupiah(dataKas.ringkasan.total.masuk)}`}
                  href="/admin/kas"
                  labelTautan="Kas"
                  tabular
                />
              )}

              {programDonasi.length > 0 && (
                <BarisRingkasan
                  judul={`Program donasi aktif (${programDonasi.length})`}
                  isi={`${programDonasi[0].judul} · ${formatRupiah(programDonasi[0].terkumpulRp)} / ${formatRupiah(programDonasi[0].targetRp)} (${programDonasi[0].persenAktual}%)`}
                  href="/admin/donasi"
                  labelTautan="Donasi"
                  tabular
                />
              )}

              <BarisRingkasan
                judul="Tayangan & agenda TV"
                isi={`${jumlahTayanganAktif} tayangan aktif · ${jumlahAgendaMendatang} agenda 7 hari ke depan`}
                href={bolehKelolaKonten ? '/admin/tayangan' : undefined}
                labelTautan="Tayangan"
              />

              <BarisRingkasan
                judul="Siaran terjadwal hari ini"
                isi={
                  siaranHariIni.length > 0
                    ? `${formatJamZona(siaranHariIni[0].mulai, zona)} · ${siaranHariIni[0].judul}`
                    : 'Tidak ada siaran terjadwal'
                }
                href={bolehKelolaKonten ? '/admin/siaran' : undefined}
                labelTautan="Siaran"
              />

              <BarisRingkasan
                judul="QRIS infak & pengumuman"
                isi={`${qrisTampil ? 'QRIS aktif di TV' : qrisAda ? 'QRIS tersembunyi' : 'QRIS belum diatur'} · ${pengumumanAktif.length > 0 ? `${pengumumanAktif.length} darurat aktif` : 'Tidak ada darurat'}`}
                href={bolehKelolaKas ? '/admin/qris' : '/admin/pengumuman'}
                labelTautan={bolehKelolaKas ? 'QRIS' : 'Pengumuman'}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {pintasanTerlihat.length > 0 && (
        <section aria-labelledby="judul-pintasan" className="grid gap-3">
          <h2
            id="judul-pintasan"
            className="font-serif text-lg font-bold tracking-tight text-foreground"
          >
            Pintasan cepat
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pintasanTerlihat.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MagicCard
                    className="h-full rounded-xl p-[1px]"
                    gradientColor="rgba(24, 92, 62, 0.14)"
                    gradientFrom="#185C3E"
                    gradientTo="#C99B45"
                  >
                    <div className="flex h-full flex-col gap-3 rounded-[11px] border border-border bg-card p-4 transition-colors group-hover:border-primary/40">
                      <span className="inline-flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">
                          {item.judul}
                        </p>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.keterangan}
                        </p>
                      </div>
                    </div>
                  </MagicCard>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

function BarisRingkasan({
  judul,
  isi,
  href,
  labelTautan,
  tabular = false,
}: {
  judul: string
  isi: string
  href?: RuteAdmin
  labelTautan: string
  tabular?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium text-muted-foreground">{judul}</p>
        <p
          className={
            tabular
              ? 'truncate text-sm font-semibold text-foreground tabular-nums'
              : 'truncate text-sm font-semibold text-foreground'
          }
        >
          {isi}
        </p>
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary hover:underline"
        >
          <span>{labelTautan}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
