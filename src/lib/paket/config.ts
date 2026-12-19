/**
 * Konfigurasi terpusat halaman landing `/paket` SiMasjid.
 * Ubah nama brand, nomor WhatsApp, harga, dan isi paket di satu berkas ini.
 * Model harga: sekali bayar, sudah termasuk Layanan Online 3 tahun
 * (lihat docs/superpowers/specs/2026-12-19-simasjid-strategi-produk-dan-bisnis.md §10).
 */

export const KONFIG_PAKET = {
  brand: 'SiMasjid',
  taglineBrand: 'Layar Amanah Masjid',
  whatsappDisplay: '0853-4211-6212',
  whatsappE164: '6285342116212',
  repoGithub: 'https://github.com/rsuregar/simasjid',
  urlRilisApk: 'https://github.com/rsuregar/simasjid/releases',
  masaLayananTahun: 3,
  hargaPerpanjangan: 'Rp299.000',
  catatanPromo:
    'Harga Promo Perintis untuk 20 masjid pertama. Sekali bayar, tanpa biaya bulanan.',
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
}

export const DAFTAR_PAKET: ReadonlyArray<PaketUtama> = [
  {
    id: 'self-host',
    nama: 'Open Source / Self-Host',
    subjudul: 'Untuk masjid yang punya tim IT sendiri',
    badge: 'MIT · Gratis',
    harga: 'Rp0',
    satuan: 'selamanya',
    catatanHarga: 'Bebas pakai, ubah, dan kelola di server sendiri.',
    fitur: [
      'Seluruh fitur layar TV, Remote HP & Admin DKM',
      'APK Android TV & Remote resmi',
      'Panduan pasang VPS, Docker & Desktop',
      'Tanpa iklan di layar salat',
    ],
    teksCta: 'Buka di GitHub',
    hrefCta: KONFIG_PAKET.repoGithub,
    eksternal: true,
  },
  {
    id: 'aplikasi',
    nama: 'Aplikasi untuk TV yang Sudah Ada',
    subjudul: 'Sudah punya Android TV / Google TV',
    harga: 'Rp990.000',
    hargaCoret: 'Rp1.490.000',
    satuan: 'sekali bayar',
    catatanHarga: 'Sudah termasuk Layanan Online 3 tahun.',
    fitur: [
      'Kami setel nama masjid, kota & jadwal Kemenag',
      'Layanan Online 3 tahun: hosting, backup, update',
      'Kelola layar & kas dari HP pengurus',
      'Dukungan langsung via WhatsApp',
    ],
    teksCta: 'Pesan Aplikasi',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin memesan *Aplikasi SiMasjid untuk TV yang sudah ada* (Rp990.000 sekali bayar).',
    ),
  },
  {
    id: 'stb',
    nama: 'Box Siap Colok',
    subjudul: 'Sudah punya TV biasa (ada port HDMI)',
    badge: 'Paling Diminati',
    unggulan: true,
    harga: 'Rp1.490.000',
    hargaCoret: 'Rp1.990.000',
    satuan: 'sekali bayar',
    catatanHarga: 'Termasuk Layanan Online 3 tahun & garansi unit 1 tahun.',
    fitur: [
      'Android TV Box lolos uji nyala 72 jam',
      'Aplikasi terpasang, menyala sendiri saat listrik masuk',
      'Data masjid sudah disetel sebelum dikirim',
      'Tetap jalan saat internet mati',
      'Remote dari HP pengurus',
    ],
    teksCta: 'Pesan Box Siap Colok',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin memesan *Box Siap Colok SiMasjid* (Rp1.490.000 sekali bayar).',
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
    harga: 'Rp3.990.000',
    hargaCoret: 'Rp4.790.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 32 Inci* (Rp3.990.000 sekali bayar).',
  },
  {
    ukuran: 'TV 43 Inci',
    rekomendasi: 'Masjid lingkungan, jarak 5–10 m',
    harga: 'Rp5.490.000',
    hargaCoret: 'Rp6.390.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 43 Inci* (Rp5.490.000 sekali bayar).',
  },
  {
    ukuran: 'TV 55 Inci',
    rekomendasi: 'Masjid jami & aula besar, 8–15 m',
    harga: 'Rp8.990.000',
    hargaCoret: 'Rp10.690.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket Lengkap SiMasjid TV 55 Inci* (Rp8.990.000 sekali bayar).',
  },
]

/** Jawaban jujur atas ketakutan utama DKM: "kalau tidak bayar lagi, layarnya mati?" */
export const SETELAH_MASA_LAYANAN: {
  tetapJalan: readonly string[]
  berhenti: readonly string[]
} = {
  tetapJalan: [
    'Jadwal salat & hitung mundur azan/iqamah',
    'Mode Jumat & Ramadan otomatis',
    'Tema, poster & teks berjalan terakhir',
    'Murottal yang sudah tersimpan di TV',
    'Remote dari HP lewat Wi-Fi masjid',
  ],
  berhenti: [
    'Mengubah konten dari luar masjid',
    'Kas & laporan online untuk jamaah',
    'Backup otomatis & update fitur',
  ],
}

export const BARIS_PERBANDINGAN: ReadonlyArray<{
  fitur: string
  simasjid: string
  biasa: string
}> = [
  {
    fitur: 'Cara bayar',
    simasjid: 'Sekali bayar, online 3 tahun termasuk',
    biasa: 'Sekali bayar',
  },
  {
    fitur: 'Kalau tidak bayar lagi',
    simasjid: 'Layar tetap menyala',
    biasa: 'Layar tetap menyala',
  },
  {
    fitur: 'Jadwal Kemenag, hitung mundur azan, iqamah & Ramadan',
    simasjid: 'Otomatis',
    biasa: 'Tersedia',
  },
  {
    fitur: 'Kas, infak & progres donasi tampil untuk jamaah',
    simasjid: 'Terhubung langsung dengan buku kas',
    biasa: 'Diketik manual / tidak ada',
  },
  {
    fitur: 'QRIS infak di layar',
    simasjid: 'Tersedia',
    biasa: 'Umumnya gambar statis',
  },
  {
    fitur: 'Diatur dari HP pengurus, juga saat internet mati',
    simasjid: 'Aplikasi Android + web, lewat Wi-Fi masjid',
    biasa: 'Terbatas',
  },
  {
    fitur: 'Data milik masjid, bisa dibawa pindah',
    simasjid: 'Open source, ekspor kapan saja',
    biasa: 'Tertutup',
  },
]

export const DAFTAR_FAQ: ReadonlyArray<{ tanya: string; jawab: string }> = [
  {
    tanya: 'Benar tidak ada biaya bulanan?',
    jawab:
      'Benar. Semua paket dibayar sekali dan sudah termasuk Layanan Online 3 tahun (hosting, backup, update, dukungan WhatsApp). Tidak ada tagihan bulanan.',
  },
  {
    tanya: 'Setelah 3 tahun, apakah layar mati?',
    jawab:
      'Tidak. Jadwal salat, hitung mundur azan dan iqamah, mode Jumat & Ramadan, serta konten terakhir tetap tampil. Bila ingin tetap mengelola dari luar masjid dan menampilkan kas online, perpanjangan opsional Rp299.000/tahun. Biaya ini bisa dibayar dari infak jamaah lewat QRIS di layar, atau Anda pindahkan ke server sendiri secara gratis dengan data utuh.',
  },
  {
    tanya: 'Bagaimana jika internet masjid mati?',
    jawab:
      'Layar tetap berjalan menampilkan jadwal salat, jam, dan hitung mundur dari data yang tersimpan di TV. Bila HP pengurus dan TV masih satu Wi-Fi, murottal dan volume tetap bisa diatur.',
  },
  {
    tanya: 'Bisakah donatur membelikan untuk masjid lain?',
    jawab:
      'Bisa. Lewat program Wakaf Layar, donatur memilih paket dan masjid tujuan; kami setel, kirim, dan pasang, lalu mengirimkan foto pemasangan kepada donatur.',
  },
  {
    tanya: 'Apakah ada iklan di layar TV masjid?',
    jawab:
      'Tidak ada. Layar masjid bersih dari iklan komersial, fokus untuk kekhusyukan jamaah.',
  },
  {
    tanya: 'Kenapa ada versi gratis?',
    jawab:
      'SiMasjid open source (lisensi MIT) agar data dan sistem tetap milik masjid, tidak terkunci pada satu penjual. Masjid dengan tim IT boleh memasang sendiri gratis; paket berbayar untuk yang ingin terima beres dan didampingi.',
  },
  {
    tanya: 'Cocok untuk yayasan atau beberapa masjid?',
    jawab:
      'Cocok. Satu sistem bisa mengelola banyak masjid dan mushola sekaligus. Hubungi kami via WhatsApp untuk paket yayasan.',
  },
]
