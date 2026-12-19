/**
 * Konfigurasi terpusat halaman landing `/paket` SiMasjid.
 * Ubah nama brand, nomor WhatsApp, harga, dan isi paket di satu berkas ini.
 */

export const KONFIG_PAKET = {
  brand: 'SiMasjid',
  taglineBrand: 'Layanan Siap Pakai untuk DKM',
  whatsappDisplay: '0853-4211-6212',
  whatsappE164: '6285342116212',
  repoGithub: 'https://github.com/rsuregar/simasjid',
  urlRilisApk: 'https://github.com/rsuregar/simasjid/releases',
  catatanPromo:
    'Harga Promo Perintis berlaku untuk 20 masjid pertama. Gratis konsultasi sebelum pasang.',
} as const

export function buatTautanWa(pesan: string): string {
  return `https://wa.me/${KONFIG_PAKET.whatsappE164}?text=${encodeURIComponent(pesan)}`
}

export type PaketUtama = {
  id: string
  nama: string
  subjudul: string
  badge?: string
  unggulan?: boolean
  harga: string
  hargaCoret?: string
  satuan: string
  catatanHarga: string
  fitur: readonly string[]
  teksCta: string
  hrefCta: string
  eksternal?: boolean
  pesanWa?: string
}

export const DAFTAR_PAKET: ReadonlyArray<PaketUtama> = [
  {
    id: 'self-host',
    nama: 'Open Source / Self-Host',
    subjudul: 'Untuk masjid yang memiliki tim IT sendiri',
    badge: 'MIT · Gratis',
    harga: 'Rp0',
    satuan: 'selamanya',
    catatanHarga: 'Bebas pakai, ubah, dan kelola di server sendiri.',
    fitur: [
      'Seluruh fitur layar TV, Remote HP & Admin DKM',
      'APK Android TV & Android Remote resmi',
      'Panduan install VPS, Docker, Vercel & Desktop',
      'Tanpa batas waktu & tanpa iklan di layar salat',
    ],
    teksCta: 'Buka di GitHub',
    hrefCta: KONFIG_PAKET.repoGithub,
    eksternal: true,
  },
  {
    id: 'cloud',
    nama: 'Cloud Terkelola',
    subjudul: 'Sudah punya Android TV / Google TV',
    harga: 'Rp499.000',
    hargaCoret: 'Rp588.000',
    satuan: '/ tahun',
    catatanHarga: 'Atau Rp49.000/bulan (hemat 2 bulan dengan bayar tahunan).',
    fitur: [
      'Hosting cepat, HTTPS & backup harian otomatis',
      'Update fitur & rilis APK terbaru dari kami',
      'Setup awal nama masjid, lokasi & jadwal Kemenag',
      'Dukungan langsung pengurus via WhatsApp',
    ],
    teksCta: 'Pesan Cloud Terkelola',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin konsultasi paket *Cloud Terkelola SiMasjid* (Rp499.000/thn).',
    ),
  },
  {
    id: 'stb',
    nama: 'Box / STB Siap Colok',
    subjudul: 'Sudah punya TV LED biasa (port HDMI)',
    badge: 'Paling Diminati',
    unggulan: true,
    harga: 'Rp990.000',
    hargaCoret: 'Rp1.490.000',
    satuan: 'sekali beli',
    catatanHarga: 'Termasuk gratis 1 tahun Cloud Terkelola & pre-setting.',
    fitur: [
      'Unit Android TV Box lolos uji nyala 72 jam',
      'Aplikasi SiMasjid TV terpasang & autostart',
      'Pre-pairing nama masjid, tema & jadwal kota',
      'Cache offline 36 hari + LAN Direct tanpa internet',
      'Remote HP Android / PWA + garansi unit 6 bulan',
    ],
    teksCta: 'Pesan Box Siap Colok',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin memesan paket *Box / STB Siap Colok SiMasjid* (Rp990.000).',
    ),
  },
]

export const PAKET_UNIT_TV: ReadonlyArray<{
  ukuran: string
  rekomendasi: string
  harga: string
  hargaCoret: string
  pesanWa: string
}> = [
  {
    ukuran: 'TV 32 Inci',
    rekomendasi: 'Mushola & ruang salat jarak 3–6 m',
    harga: 'Rp3.890.000',
    hargaCoret: 'Rp4.690.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 32 Inci* (Rp3.890.000).',
  },
  {
    ukuran: 'TV 43 Inci',
    rekomendasi: 'Masjid lingkungan / jarak 5–10 m',
    harga: 'Rp5.390.000',
    hargaCoret: 'Rp6.290.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 43 Inci* (Rp5.390.000).',
  },
  {
    ukuran: 'TV 55 Inci',
    rekomendasi: 'Masjid jami / aula besar 8–15 m',
    harga: 'Rp8.790.000',
    hargaCoret: 'Rp10.490.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 55 Inci* (Rp8.790.000).',
  },
]

export const BARIS_PERBANDINGAN: ReadonlyArray<{
  fitur: string
  simasjid: string
  biasa: string
}> = [
  {
    fitur: 'Jadwal salat Kemenag, hitung mundur Adzan, Iqamah & Ramadan',
    simasjid: 'Tersedia otomatis',
    biasa: 'Tersedia',
  },
  {
    fitur: 'Kendali dari HP (murottal, volume, tema, darurat, konten)',
    simasjid: 'APK Android + PWA',
    biasa: 'Umumnya terbatas / opsional',
  },
  {
    fitur: 'Tetap bisa dikontrol saat internet putus',
    simasjid: 'LAN Direct Wi-Fi lokal',
    biasa: 'Tidak tersedia / terbatas',
  },
  {
    fitur: 'Tahan offline saat listrik padam & nyala ulang',
    simasjid: 'Cache 36 hari + SQLite',
    biasa: 'Bervariasi',
  },
  {
    fitur: 'Manajemen Kas, ZISWAF, QRIS, Inventaris & Kajian',
    simasjid: 'Terintegrasi penuh',
    biasa: 'Umumnya hanya angka tampil',
  },
  {
    fitur: 'Banyak masjid / cabang dalam 1 akun pengurus',
    simasjid: 'Multi-masjid bawaan',
    biasa: 'Beli lisensi per unit',
  },
  {
    fitur: 'Kode sumber & risiko vendor lock-in',
    simasjid: 'Open source MIT, bebas pindah',
    biasa: 'Tertutup',
  },
]

export const DAFTAR_FAQ: ReadonlyArray<{ tanya: string; jawab: string }> = [
  {
    tanya: 'Apakah benar gratis untuk self-host?',
    jawab:
      'Ya. Kode sumber SiMasjid berlisensi MIT sehingga gratis selamanya untuk dipasang sendiri di VPS, Docker, Vercel, atau komputer Desktop. Paket berbayar hanya untuk masjid yang menginginkan layanan hosting terkelola, unit siap colok, dan dukungan teknis.',
  },
  {
    tanya: 'Bagaimana jika internet masjid sedang mati?',
    jawab:
      'Layar TV tetap berjalan normal menampilkan jadwal salat, jam, dan hitung mundur dari cache lokal hingga 36 hari (dan perhitungan koordinat lokal sesudahnya). Bila HP dan TV masih satu Wi-Fi lokal, kontrol volume dan murottal tetap jalan lewat LAN Direct.',
  },
  {
    tanya: 'Setelah 1 tahun paket STB / TV selesai, apakah layar mati?',
    jawab:
      'Tidak. Anda bebas memperpanjang Cloud Terkelola (Rp499.000/thn), memindahkan ke server sendiri secara gratis, atau tetap menjalankan mode lokal tanpa kehilangan data.',
  },
  {
    tanya: 'Apakah ada iklan di layar TV masjid?',
    jawab:
      'Tidak ada. Layar TV masjid sepenuhnya bersih dari iklan komersial — fokus untuk kekhusyukan jamaah.',
  },
  {
    tanya: 'Apakah cocok untuk yayasan sekolah atau beberapa masjid?',
    jawab:
      'Sangat cocok. Satu instalasi SiMasjid sudah mendukung multi-masjid dengan pemilih masjid aktif di Panel Admin dan Remote HP. Hubungi kami via WhatsApp untuk paket khusus yayasan atau jaringan cabang.',
  },
]
