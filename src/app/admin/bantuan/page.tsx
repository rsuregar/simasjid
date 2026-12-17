import {
  BookOpen,
  CalendarDays,
  Clock,
  ExternalLink,
  GraduationCap,
  HandHeart,
  Home,
  Megaphone,
  MonitorPlay,
  Package,
  QrCode,
  Radio,
  Settings,
  Smartphone,
  Target,
  Tv,
  Users,
  Wallet,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { wajibPeranAtauRedirect } from '../akses'

export const dynamic = 'force-dynamic'

type BagianBantuan = {
  id: string
  judul: string
  ringkas: string
  icon: LucideIcon
  rute?: string
  labelRute?: string
  poin: readonly string[]
}

const DAFTAR_BAGIAN: readonly BagianBantuan[] = [
  {
    id: 'beranda',
    judul: 'Beranda & Pratinjau TV',
    ringkas: 'Pantau kondisi layar masjid hari ini dari satu halaman.',
    icon: Home,
    rute: '/admin',
    labelRute: 'Buka Beranda',
    poin: [
      'Pratinjau layar TV berjalan dalam mode aman (?pratinjau=1) tanpa mengganggu jadwal di TV masjid.',
      'Jika ada pengumuman darurat yang sedang aktif, tombol hentikan cepat muncul di bagian atas.',
      'Gunakan tautan "Buka layar TV" atau "Buka Remote TV" di sisi kiri untuk akses cepat.',
    ],
  },
  {
    id: 'jadwal',
    judul: 'Jadwal Salat & Koreksi Waktu',
    ringkas: 'Sinkron otomatis Kemenag (equran.id) dengan cadangan lokal.',
    icon: Clock,
    rute: '/admin/jadwal',
    labelRute: 'Atur Jadwal',
    poin: [
      'Jadwal diperbarui otomatis setiap hari pukul 01.00 WIB. Bila layanan luar sedang gangguan, jadwal dihitung lokal dari koordinat masjid.',
      'Koreksi menit (-15 s.d. +15) menambah atau mengurangi waktu salat sebagai ihtiyat setempat.',
      'Isi jeda iqamah 0 menit bila ingin langsung beralih ke layar salat tanpa hitung mundur.',
      'Koreksi Hijriah (-2 s.d. +2 hari) menyesuaikan tanggal Hijriah TV mengikuti keputusan sidang isbat.',
      'Selisih awal Ramadan (-3 s.d. +3 hari) menggeser awal dan akhir Ramadan bila hasil sidang isbat berbeda dari perkiraan. 0 = ikut perkiraan.',
    ],
  },
  {
    id: 'petugas',
    judul: 'Petugas Jumat, Harian, Marbot & DKM',
    ringkas: 'Jadwal khatib Jumat, Imam/Muadzin harian, piket marbot internal, dan struktur pengurus.',
    icon: Users,
    rute: '/admin/petugas',
    labelRute: 'Kelola Petugas & DKM',
    poin: [
      'Petugas Jumat terdekat otomatis tampil sebagai slide Info Jumat di layar TV mulai Sabtu hingga Jumat.',
      'Pada tab Imam & Muadzin, atur pola mingguan sekali saja lalu tambahkan pengganti khusus bila ada imam tamu; aktifkan sakelar "Tampil di TV" untuk memunculkan slide Petugas Salat Hari Ini.',
      'Tab Piket Marbot beserta checklist harian bersifat internal DKM dan tidak pernah bocor ke layar TV maupun portal publik.',
      'Tab Struktur DKM yang ditandai "Tampil Publik" otomatis muncul rapi di portal jamaah.',
    ],
  },
  {
    id: 'agenda',
    judul: 'Agenda Masjid',
    ringkas: 'Kajian rutin, rapat takmir, dan kegiatan masjid 7 hari ke depan.',
    icon: CalendarDays,
    rute: '/admin/agenda',
    labelRute: 'Kelola Agenda',
    poin: [
      'Agenda yang berlangsung dalam 7 hari ke depan otomatis tampil di panel slide TV dan halaman depan publik (/).',
      'Agenda yang sudah lewat otomatis tidak lagi muncul di layar TV.',
    ],
  },
  {
    id: 'tayangan',
    judul: 'Tayangan, Poster Sorotan & Running Text',
    ringkas: 'Isi panel kanan TV berupa teks, poster, ayat, doa, dan pita info bawah.',
    icon: MonitorPlay,
    rute: '/admin/tayangan',
    labelRute: 'Kelola Tayangan',
    poin: [
      'Poster menerima JPEG, PNG, atau WebP maksimal 1 MB. Isi judul dan keterangan agar jamaah tetap mudah membaca dari jauh.',
      'Aktifkan "Sorot layar penuh" pada poster penting agar tampil penuh 15 detik setiap 3 putaran slide (jadwal salat tetap terlihat).',
      'Ayat Al-Qur’an dan Doa Harian dapat dicari langsung dari katalog equran.id tanpa perlu menyalin manual.',
      'Pada Running Text, pisahkan beberapa pesan dengan tanda "|" atau baris baru agar ikon pemisah tampil rapi, lalu atur kecepatannya sesuai kenyamanan baca.',
    ],
  },
  {
    id: 'siaran',
    judul: 'Siaran Kajian YouTube & Murottal',
    ringkas: 'Jadwalkan video kajian dan audio murottal tanpa mengganggu waktu salat.',
    icon: Radio,
    rute: '/admin/siaran',
    labelRute: 'Kelola Siaran',
    poin: [
      'Siaran YouTube mendukung satu video, siaran langsung (live), maupun playlist banyak video.',
      '10 menit sebelum adzan, pemutar YouTube dan murottal otomatis berhenti agar masjid khusyuk menyambut adzan. Setelah salat selesai, siaran otomatis berlanjut bila jam tayangnya belum habis.',
      'Murottal diputar langsung dari audio equran.id dan dapat dikendalikan lewat remote TV (OK / panah / tombol media) maupun Remote HP (/remote).',
    ],
  },
  {
    id: 'pengumuman',
    judul: 'Pengumuman Darurat & Kabar Duka',
    ringkas: 'Prioritas tinggi di layar TV untuk informasi mendesak dan berita duka.',
    icon: Megaphone,
    rute: '/admin/pengumuman',
    labelRute: 'Kelola Pengumuman',
    poin: [
      'Pengumuman darurat langsung menutup tampilan normal TV hingga dihentikan pengurus atau waktu berlakunya selesai.',
      'Kabar duka tampil tenang berlatar gelap selama 20 detik setiap 2 menit (atau sebagai pita bawah bila kajian YouTube sedang berlangsung).',
    ],
  },
  {
    id: 'kas',
    judul: 'Kas Masjid & Transparansi Publik',
    ringkas: 'Pembukuan immutable yang aman untuk audit jamaah.',
    icon: Wallet,
    rute: '/admin/kas',
    labelRute: 'Buka Kas',
    poin: [
      'Transaksi yang sudah dicatat tidak dapat diubah atau dihapus permanen. Bila ada salah catat, gunakan "Batalkan" disertai alasan agar jejak audit tetap utuh.',
      'Gunakan fitur Ekspor CSV untuk menyimpan atau mencetak laporan bulanan di Excel / Google Sheets.',
      'Aktifkan sakelar "Tampilkan kas di halaman publik & TV" di menu Pengaturan agar ringkasan kas Jumat tampil di TV dan halaman /kas.',
    ],
  },
  {
    id: 'qris',
    judul: 'QRIS Infaq',
    ringkas: 'Tampilkan kode QRIS infaq masjid di layar TV dan portal publik.',
    icon: QrCode,
    rute: '/admin/qris',
    labelRute: 'Kelola QRIS',
    poin: [
      'Unggah gambar QRIS beresolusi jelas (maksimal 1 MB) beserta label peruntukan (mis. Infaq Operasional).',
      'QRIS yang aktif otomatis muncul bergiliran pada panel layar TV dan halaman depan publik (/).',
    ],
  },
  {
    id: 'inventaris',
    judul: 'Inventaris & Aset Masjid',
    ringkas: 'Katalog barang milik masjid & wakaf, peminjaman warga, dan perawatan berkala.',
    icon: Package,
    rute: '/admin/inventaris',
    labelRute: 'Kelola Inventaris',
    poin: [
      'Catat barang masjid beserta kode otomatis (INV-001), kondisi, lokasi, sumber dana/wakaf, dan foto (maks. 1 MB).',
      'Saat mencatat peminjaman warga, stok tersedia otomatis berkurang sampai barang ditandai kembali.',
      'Pinjaman lewat jatuh tempo dan jadwal servis berkala (H-7) otomatis memunculkan pengingat di Beranda Admin serta bisa disalin ke WhatsApp grup pengurus.',
    ],
  },
  {
    id: 'ziswaf',
    judul: 'ZISWAF & Panitia Kurban',
    ringkas: 'Pencatatan zakat fitrah/maal/fidyah dan patungan hewan kurban terpisah dari kas harian.',
    icon: HandHeart,
    rute: '/admin/ziswaf',
    labelRute: 'Buka ZISWAF & Kurban',
    poin: [
      'Berat beras disimpan dalam satuan gram presisi dan setiap catatan bersifat void-only (batal dengan alasan, tanpa hapus permanen).',
      'Kelompok hewan sapi/kerbau otomatis membatasi maksimal 7 peserta aktif dan membuka slot kembali bila ada peserta batal.',
      'Jika sakelar "Tampil di TV" diaktifkan, layar TV hanya menampilkan agregat angka (tanpa nama muzakki, mustahik, atau shohibul qurban).',
    ],
  },
  {
    id: 'donasi',
    judul: 'Program Donasi & Pembangunan',
    ringkas: 'Progres target penggalangan dana yang tersinkron otomatis dari Pos Kas.',
    icon: Target,
    rute: '/admin/donasi',
    labelRute: 'Kelola Program Donasi',
    poin: [
      'Tautkan program ke Pos Kas (mis. Dana Pembangunan) agar nominal terkumpul otomatis bertambah setiap bendahara mencatat pemasukan.',
      'Aktifkan "Slide TV" untuk tampil di panel info, atau "Sorotan Layar Penuh" agar bergantian penuh dengan poster & kas tanpa memutus murottal.',
      'Gunakan tombol "Salin WA" untuk membagikan pembaruan progres donasi siap tempel ke grup WhatsApp jamaah.',
    ],
  },
  {
    id: 'kajian',
    judul: 'Arsip Kajian & Pendaftaran Acara',
    ringkas: 'Katalog rekaman YouTube, materi kajian, serta formulir pendaftaran jamaah (RSVP) dengan kuota aman.',
    icon: GraduationCap,
    rute: '/admin/kajian',
    labelRute: 'Kelola Kajian & Acara',
    poin: [
      'Tambahkan tautan YouTube kajian beserta ringkasan dan tautan materi (PDF/slide) agar jamaah dapat menyimak ulang di halaman publik /kajian.',
      'Buka pendaftaran acara (iktikaf, daurah, bazar) dengan batas kuota yang dijaga otomatis dari pendaftaran ganda dan menghasilkan kode registrasi unik (REG-XXXXX).',
      'Aktifkan "Tampil di TV" agar sisa kuota acara muncul di layar TV tanpa menampilkan data pribadi peserta, lalu ekspor daftar hadir ke CSV kapan saja.',
    ],
  },
  {
    id: 'pengaturan',
    judul: 'Pengaturan Masjid, Tema & Pengguna',
    ringkas: 'Profil masjid, tema warna atau foto sendiri, suara pengingat, dan akun pengurus.',
    icon: Settings,
    rute: '/admin/pengaturan',
    labelRute: 'Buka Pengaturan',
    poin: [
      'Tersedia 5 tema bawaan (Zaitun, Kobalt, Pualam, Bata, Arang) dan pilihan Foto Masjid Sendiri yang otomatis diberi lapisan gelap agar kontras jadwal tetap tinggi.',
      'Perubahan tema atau profil langsung menyegarkan cache /api/tv. Di server mandiri TV memperbarui tampilannya dalam sekitar 5 detik; bila memakai Vercel, maksimal dalam 1 menit.',
      'Buat akun terpisah untuk tiap pengurus (Admin, Editor, Bendahara) dan nonaktifkan akun bila pengurus sudah tidak bertugas.',
      'Pengurus lupa sandi: Admin/Owner menekan "Reset sandi" pada baris pengurus di Pengaturan, lalu menyampaikan sandi baru secara langsung. Sandi sendiri dapat diganti lewat kartu "Ubah kata sandi saya". Owner yang lupa sandi memakai /pemulihan.',
    ],
  },
  {
    id: 'remote',
    judul: 'Remote TV dari HP (/remote)',
    ringkas: 'Kendalikan murottal, volume, dan pengumuman darurat langsung dari ponsel.',
    icon: Smartphone,
    rute: '/remote',
    labelRute: 'Buka Remote TV',
    poin: [
      'Dapat diakses oleh akun Admin atau Editor melalui halaman /remote (bisa dipasang ke Layar Utama HP sebagai PWA) maupun APK SiMasjid Remote.',
      'Pasangkan TV Android dengan memasukkan kode 6 karakter atau memindai QR code yang tampil pada aplikasi SiMasjid TV.',
      'Kontrol yang tersedia: putar/jeda/ganti surat murottal, atur volume & bisu TV, kirim/hentikan pengumuman darurat cepat, serta sinkron paksa TV.',
      'Layar belum berubah setelah menyimpan? Tekan tombol "Perbarui layar TV sekarang" di kartu TV Siap Tayang (sidebar) atau di bawah Pratinjau layar TV pada Beranda. Layar TV di browser akan memuat data terbaru dalam sekitar 5 detik, dan TV Android yang dipasangkan diminta memuat ulang penuh dalam sekitar 15 detik. Bila masih sama, periksa koneksi internet TV, lalu coba sinkron paksa dari Remote.',
    ],
  },
  {
    id: 'tv',
    judul: 'Pemasangan TV & Mode Offline',
    ringkas: 'Cara menjaga layar masjid tetap menyala stabil 24/7.',
    icon: Tv,
    poin: [
      'Untuk Android TV / STB Android, disarankan memasang APK resmi SiMasjid TV agar otomatis terbuka saat listrik menyala kembali dan layar tidak pernah tidur.',
      'Untuk browser Smart TV, buka https://<domain-masjid>/tv (atau pakai Fully Kiosk Browser dengan Fullscreen, Launch on Boot, dan Autoplay Audio aktif).',
      'Jika internet masjid putus, TV tetap menampilkan jadwal akurat dari cache lokal hingga 36 hari, lalu beralih ke jadwal perkiraan lokal bila lebih lama.',
      'Setiap pukul 03.00 waktu masjid, layar TV menyegarkan dirinya secara otomatis.',
    ],
  },
]

export default async function BantuanAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor', 'bendahara')
  const masjid = await bacaMasjid(db, sesi.masjidId)
  const urlTvPratinjau =
    masjid && masjid.id !== 1
      ? `/tv/${masjid.slug}?pratinjau=1`
      : '/tv?pratinjau=1'

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Panduan Pengurus
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Cara kerja SiMasjid
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Ringkasan cara menggunakan setiap fitur panel pengurus, layar TV
            masjid, dan Remote TV dari HP.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={urlTvPratinjau}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>Buka pratinjau TV</span>
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      <nav
        aria-label="Daftar topik bantuan"
        className="rounded-xl border border-border bg-card p-4"
      >
        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          <BookOpen className="size-4 text-primary" aria-hidden="true" />
          <span>Lompat ke topik</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DAFTAR_BAGIAN.map((bagian) => (
            <a
              key={bagian.id}
              href={`#${bagian.id}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {bagian.judul.split(' ')[0] === 'Pemasangan'
                ? 'Pemasangan TV'
                : bagian.judul.split('&')[0].trim()}
            </a>
          ))}
        </div>
      </nav>

      <div className="grid gap-4 md:grid-cols-2">
        {DAFTAR_BAGIAN.map((bagian) => {
          const Icon = bagian.icon
          return (
            <Card
              key={bagian.id}
              id={bagian.id}
              className="scroll-mt-20 border-border bg-card"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <CardTitle className="font-serif text-lg font-bold text-foreground">
                        {bagian.judul}
                      </CardTitle>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {bagian.ringkas}
                      </p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground/90">
                  {bagian.poin.map((teks) => (
                    <li key={teks}>{teks}</li>
                  ))}
                </ul>
                {bagian.rute && bagian.labelRute && (
                  <div className="pt-1">
                    <Link
                      href={bagian.rute}
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span>{bagian.labelRute}</span>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card className="border-border bg-muted/40">
        <CardContent className="flex flex-col gap-2 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-foreground">
              Lupa kata sandi akun Admin utama?
            </p>
            <p className="mt-0.5">
              Pemilik akun Vercel dapat mengaktifkan variabel lingkungan{' '}
              <code className="rounded bg-background px-1.5 py-0.5 font-mono text-xs text-foreground">
                PEMULIHAN_TOKEN
              </code>{' '}
              sementara untuk membuka halaman pemulihan{' '}
              <code className="rounded bg-background px-1.5 py-0.5 font-mono text-xs text-foreground">
                /pemulihan
              </code>
              . Lihat langkah lengkap di README repositori.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
