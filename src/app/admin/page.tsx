import Link from 'next/link'
import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import {
  agendaDalam7Hari,
  daftarAgenda,
  daftarTayangan,
} from '#/lib/admin/aksi-m2'
import { daftarSiaran, siaranDalamJendela } from '#/lib/admin/aksi-m3'
import { daftarPeringatan } from '#/lib/admin/peringatan'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeran } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { pengumuman, petugasJumat } from '#/lib/db/schema'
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
import { Separator } from '@/components/ui/separator'
import {
  empatJumatBerikutnya,
  formatJamZona,
  formatSisaWaktu,
  formatTanggalPendek,
  formatWaktuZona,
  zonaAtauBawaan,
} from './format'
import type { RuteAdmin } from './AdminShell'
import { TombolHentikanPengumuman } from './TombolHentikanPengumuman'

export const dynamic = 'force-dynamic'

type TautanCepat = {
  href: RuteAdmin
  judul: string
  keterangan: string
  peran: readonly Peran[]
}

const PINTASAN_CEPAT: readonly TautanCepat[] = [
  {
    href: '/admin/petugas',
    judul: 'Atur petugas Jumat',
    keterangan: 'Isi jadwal khatib, imam, muadzin, dan tema khutbah.',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/pengumuman',
    judul: 'Kirim pengumuman',
    keterangan: 'Tayangkan pengumuman darurat atau kabar duka di TV.',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/tayangan',
    judul: 'Kelola tayangan',
    keterangan: 'Atur teks berjalan, poster, ayat Al-Quran, dan doa.',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/siaran',
    judul: 'Atur siaran kajian & murottal',
    keterangan: 'Jadwalkan video YouTube kajian dan murottal Al-Quran di TV.',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/agenda',
    judul: 'Kelola agenda',
    keterangan: 'Jadwalkan kajian dan kegiatan masjid 7 hari ke depan.',
    peran: ['admin', 'editor'],
  },
  {
    href: '/admin/kas',
    judul: 'Catat transaksi',
    keterangan: 'Catat pemasukan, pengeluaran, atau pindah pos kas.',
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/qris',
    judul: 'Atur QRIS infak',
    keterangan: 'Unggah kode QRIS dan ubah status tampil di layar TV.',
    peran: ['admin', 'bendahara'],
  },
  {
    href: '/admin/jadwal',
    judul: 'Pengaturan jadwal',
    keterangan: 'Sesuaikan koreksi waktu, durasi iqamah, dan sinkronisasi.',
    peran: ['admin'],
  },
  {
    href: '/admin/pengaturan',
    judul: 'Profil dan tema',
    keterangan: 'Ubah identitas masjid, lokasi, foto latar, dan tema TV.',
    peran: ['admin'],
  },
]

async function muatDataBeranda() {
  const nowMs = Date.now()
  const now = new Date(nowMs)

  const [
    m,
    peringatan,
    pengumumanAktif,
    semuaTayangan,
    semuaAgenda,
    semuaSiaran,
  ] = await Promise.all([
    bacaMasjid(db),
    daftarPeringatan(db, nowMs),
    db
      .select()
      .from(pengumuman)
      .where(
        and(isNull(pengumuman.dihentikanPada), gt(pengumuman.selesai, now)),
      )
      .orderBy(desc(pengumuman.mulai), desc(pengumuman.id)),
    daftarTayangan(db),
    daftarAgenda(db),
    daftarSiaran(db),
  ])

  const zona = zonaAtauBawaan(m?.zonaWaktu)
  const hariIni = tanggalDiZona(nowMs, zona)
  const jumatBerikutnya = empatJumatBerikutnya(nowMs, zona)[0]

  const [petugasMingguIni] = jumatBerikutnya
    ? await db
        .select()
        .from(petugasJumat)
        .where(eq(petugasJumat.tanggal, jumatBerikutnya))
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
    masjid: m,
    zona,
    peringatan,
    pengumumanAktif,
    jumatBerikutnya,
    petugasMingguIni: petugasMingguIni ?? null,
    jumlahTayanganAktif,
    jumlahAgendaMendatang,
    siaranHariIni,
  }
}

const LABEL_BUNYI_PENGINGAT: Record<string, string> = {
  mati: 'Mati',
  bip: 'Bip lembut',
  nada: 'Nada pengingat',
}

export default async function BerandaAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ akses?: string }>
}) {
  const { akses } = await searchParams
  const sesi = await wajibPeran('admin', 'bendahara', 'editor')
  const peranPengguna = sesi.user.peran ?? []
  const bolehKelolaKonten =
    peranPengguna.includes('admin') || peranPengguna.includes('editor')

  const {
    nowMs,
    masjid,
    zona,
    peringatan,
    pengumumanAktif,
    jumatBerikutnya,
    petugasMingguIni,
    jumlahTayanganAktif,
    jumlahAgendaMendatang,
    siaranHariIni,
  } = await muatDataBeranda()

  const pintasanTerlihat = PINTASAN_CEPAT.filter((item) =>
    peranPengguna.some((p) => (item.peran as readonly string[]).includes(p)),
  )

  const runningText = masjid?.runningText?.trim() ?? ''
  const statusQris =
    masjid?.qrisTampil && masjid.qrisPenerima
      ? `Aktif · ${masjid.qrisPenerima}`
      : 'Nonaktif'
  const siaranBerlangsung = siaranHariIni.find(
    (s) => s.mulai.getTime() <= nowMs && s.selesai.getTime() > nowMs,
  )
  const siaranMendatang = siaranHariIni.find((s) => s.mulai.getTime() > nowMs)
  const labelBunyi =
    LABEL_BUNYI_PENGINGAT[masjid?.bunyiPengingat ?? 'mati'] ?? 'Mati'
  const labelSuaraPengumuman = masjid?.suaraPengumuman
    ? 'Suara pengumuman aktif'
    : 'Suara pengumuman nonaktif'

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Beranda</h1>
        <p className="text-sm text-muted-foreground">
          {masjid?.nama ?? 'SiMasjid'}
        </p>
      </div>

      {akses === 'ditolak' && (
        <Alert variant="destructive">
          <AlertDescription>
            Anda tidak punya akses ke halaman itu
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Status layar</h2>
          </CardTitle>
          <CardDescription>
            Pantau kondisi jadwal salat, sinkronisasi Kemenag, dan kesiapan
            konten.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {peringatan.length === 0 ? (
            <p className="text-sm font-medium text-foreground">
              Semua siap tayang
            </p>
          ) : (
            peringatan.map((p) => (
              <Alert
                key={p.kode}
                variant="destructive"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <AlertDescription className="text-sm">
                  {p.pesan}
                </AlertDescription>
                {p.kode === 'petugas-jumat-kosong' && bolehKelolaKonten && (
                  <Button
                    asChild
                    variant="outline"
                    className="min-h-11 w-full shrink-0 border-destructive/40 text-foreground sm:w-auto"
                  >
                    <Link href="/admin/petugas">Isi petugas Jumat</Link>
                  </Button>
                )}
              </Alert>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-base font-semibold">Sedang tayang</h2>
          </CardTitle>
          <CardDescription>
            Ringkasan konten dan pengumuman yang tampil di layar TV saat ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {pengumumanAktif.length > 0 && (
            <div className="grid gap-3">
              {pengumumanAktif.map((item) => (
                <div
                  key={item.id}
                  className="grid gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="destructive">
                        {item.jenis === 'darurat'
                          ? 'Pengumuman darurat'
                          : 'Kabar duka'}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Berakhir {formatWaktuZona(item.selesai, zona)} (
                        {formatSisaWaktu(item.selesai.getTime(), nowMs)})
                      </span>
                    </div>
                  </div>
                  <div className="grid gap-1">
                    <p className="font-semibold text-foreground">
                      {item.judul}
                    </p>
                    {item.namaAlmarhum && (
                      <p className="text-sm font-medium text-foreground">
                        {item.namaAlmarhum}
                        {item.keteranganDuka ? ` · ${item.keteranganDuka}` : ''}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">{item.isi}</p>
                  </div>
                  {bolehKelolaKonten && (
                    <div className="pt-1">
                      <TombolHentikanPengumuman id={item.id} />
                    </div>
                  )}
                </div>
              ))}
              <Separator />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Petugas Jumat minggu ini
                {jumatBerikutnya
                  ? ` (${formatTanggalPendek(jumatBerikutnya)})`
                  : ''}
              </span>
              {petugasMingguIni ? (
                <div className="grid gap-0.5 text-sm">
                  <p className="font-medium text-foreground">
                    Khatib: {petugasMingguIni.khatib}
                  </p>
                  <p className="text-muted-foreground">
                    Imam: {petugasMingguIni.imam}
                  </p>
                </div>
              ) : (
                <p className="text-sm font-medium text-destructive">
                  Belum diisi
                </p>
              )}
            </div>

            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Tayangan dan agenda
              </span>
              <div className="grid gap-0.5 text-sm">
                <p className="font-medium text-foreground">
                  {jumlahTayanganAktif} tayangan aktif
                </p>
                <p className="text-muted-foreground">
                  {jumlahAgendaMendatang} agenda 7 hari ke depan
                </p>
              </div>
            </div>

            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                QRIS infak di TV
              </span>
              <p className="text-sm font-medium text-foreground">
                {statusQris}
              </p>
            </div>

            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Teks berjalan
              </span>
              {runningText ? (
                <p className="line-clamp-2 text-sm text-foreground">
                  {runningText}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">Belum diisi</p>
              )}
            </div>

            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Siaran terjadwal hari ini
              </span>
              {siaranBerlangsung ? (
                <div className="grid gap-0.5 text-sm">
                  <p className="font-medium text-foreground">
                    Sedang tayang · {siaranBerlangsung.judul}
                  </p>
                  <p className="text-muted-foreground">
                    {formatJamZona(siaranBerlangsung.mulai, zona)} –{' '}
                    {formatJamZona(siaranBerlangsung.selesai, zona)}
                  </p>
                </div>
              ) : siaranMendatang ? (
                <div className="grid gap-0.5 text-sm">
                  <p className="font-medium text-foreground">
                    {siaranHariIni.length} siaran terjadwal hari ini
                  </p>
                  <p className="text-muted-foreground">
                    Berikutnya: {siaranMendatang.judul} (
                    {formatJamZona(siaranMendatang.mulai, zona)})
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Tidak ada siaran terjadwal hari ini
                </p>
              )}
            </div>

            <div className="grid gap-1 rounded-lg border p-3">
              <span className="text-xs font-medium text-muted-foreground">
                Audio & pengingat TV
              </span>
              <div className="grid gap-0.5 text-sm">
                <p className="font-medium text-foreground">
                  Bunyi pengingat: {labelBunyi}
                </p>
                <p className="text-muted-foreground">{labelSuaraPengumuman}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {pintasanTerlihat.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2 className="text-base font-semibold">Pintasan cepat</h2>
            </CardTitle>
            <CardDescription>
              Akses langsung halaman pengelolaan sesuai peran Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pintasanTerlihat.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <MagicCard
                  className="h-full rounded-lg"
                  gradientColor="var(--color-accent)"
                  gradientOpacity={0.9}
                  gradientFrom="var(--color-ring)"
                  gradientTo="var(--color-border)"
                >
                  <div className="flex h-full min-h-11 flex-col justify-between gap-1 p-4">
                    <span className="text-sm font-semibold text-foreground">
                      {item.judul}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {item.keterangan}
                    </span>
                  </div>
                </MagicCard>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              <h2 className="text-base font-semibold">Pratinjau layar TV</h2>
            </CardTitle>
            <CardDescription>
              Tampilan saat ini dalam rasio 16:9.
            </CardDescription>
          </div>
          <Button asChild className="min-h-11 w-full sm:w-auto">
            <a href="/tv" target="_blank" rel="noopener noreferrer">
              Buka layar TV
            </a>
          </Button>
        </CardHeader>
        <CardContent>
          <iframe
            src="/tv?pratinjau=1"
            title="Pratinjau layar TV"
            className="aspect-video w-full rounded-lg border bg-black"
          />
        </CardContent>
      </Card>
    </div>
  )
}
