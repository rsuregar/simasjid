/**
 * Konfigurasi terpusat halaman landing `/paket` SiMasjid.
 * Ubah nama brand, nomor WhatsApp, harga, dan isi paket di satu berkas ini.
 * Model: "Server Masjid Lokal", sekali bayar, server berjalan di masjid sendiri
 * (lihat docs/superpowers/specs/2026-12-19-simasjid-strategi-produk-dan-bisnis.md §12).
 */

export const KONFIG_PAKET = {
  brand: 'SiMasjid',
  taglineBrand: 'Layar Amanah Masjid',
  whatsappDisplay: '0853-4211-6212',
  whatsappE164: '6285342116212',
  repoGithub: 'https://github.com/rsuregar/simasjid',
  urlRilisApk: 'https://github.com/rsuregar/simasjid/releases',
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
    id: 'gratis',
    nama: 'Gratis (Self-Host)',
    subjudul: 'Untuk masjid yang punya tim IT sendiri',
    badge: 'MIT · Gratis',
    harga: 'Rp0',
    satuan: 'selamanya',
    catatanHarga: 'Bebas pakai, ubah, dan kelola sendiri.',
    fitur: [
      'Kode sumber MIT, seluruh fitur layar TV, Remote HP & Admin DKM',
      'Dipasang sendiri lewat Docker, VPS, Vercel, atau SiMasjid Desktop',
      'APK Android TV & Remote resmi',
      'Tanpa iklan di layar salat',
    ],
    teksCta: 'Buka di GitHub',
    hrefCta: KONFIG_PAKET.repoGithub,
    eksternal: true,
  },
  {
    id: 'desktop-pro',
    nama: 'Desktop Pro',
    subjudul: 'Sudah punya PC/laptop di masjid',
    harga: 'Rp990.000',
    hargaCoret: 'Rp1.490.000',
    satuan: 'sekali bayar',
    catatanHarga: 'Tanpa biaya bulanan, tanpa sewa server.',
    fitur: [
      'Dipasang & disetel tim di PC/laptop masjid yang sudah ada',
      'Nama masjid, kota & jadwal Kemenag kami setel',
      'Bantuan jarak jauh lewat WhatsApp',
      'Update resmi aplikasi',
    ],
    teksCta: 'Pesan Desktop Pro',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin memesan *SiMasjid Desktop Pro* (Rp990.000 sekali bayar).',
    ),
  },
  {
    id: 'box-server',
    nama: 'Box Server Masjid',
    subjudul: 'Terima beres, tinggal colok ke TV',
    badge: 'Paling Diminati',
    unggulan: true,
    harga: 'Rp3.490.000',
    hargaCoret: 'Rp4.290.000',
    satuan: 'sekali bayar',
    catatanHarga: 'Termasuk garansi perangkat 1 tahun.',
    fitur: [
      'Mini-PC Intel N100 dengan SiMasjid sudah terpasang',
      'Colok HDMI ke TV, menyala sendiri saat listrik masuk',
      'Data masjid sudah disetel sebelum dikirim',
      'Tetap jalan saat internet mati',
      'Garansi perangkat 1 tahun & update resmi',
    ],
    teksCta: 'Pesan Box Server',
    hrefCta: buatTautanWa(
      'Assalamu’alaikum, saya ingin memesan *Box Server Masjid SiMasjid* (Rp3.490.000 sekali bayar).',
    ),
  },
]

export const LAYAR_TAMBAHAN = {
  nama: 'Layar Tambahan',
  harga: 'Rp690.000',
  satuan: 'per layar',
  deskripsi:
    'STB Android dengan aplikasi TV, tersambung ke Box Server lewat Wi-Fi masjid. Untuk serambi, aula, atau ruang wudu.',
  teksCta: 'Pesan Layar Tambahan',
  hrefCta: buatTautanWa(
    'Assalamu’alaikum, saya ingin memesan *Layar Tambahan SiMasjid* (Rp690.000 per layar).',
  ),
} as const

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
    harga: 'Rp5.490.000',
    hargaCoret: 'Rp6.490.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket TV Lengkap SiMasjid 32 Inci* (Rp5.490.000 sekali bayar).',
  },
  {
    ukuran: 'TV 43 Inci',
    rekomendasi: 'Masjid lingkungan, jarak 5–10 m',
    harga: 'Rp6.990.000',
    hargaCoret: 'Rp8.290.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket TV Lengkap SiMasjid 43 Inci* (Rp6.990.000 sekali bayar).',
  },
  {
    ukuran: 'TV 55 Inci',
    rekomendasi: 'Masjid jami & aula besar, 8–15 m',
    harga: 'Rp9.490.000',
    hargaCoret: 'Rp11.290.000',
    pesanWa:
      'Assalamu’alaikum, saya ingin memesan *Paket TV Lengkap SiMasjid 55 Inci* (Rp9.490.000 sekali bayar).',
  },
]

/** Isi yang sama di setiap Paket TV Lengkap. */
export const ISI_PAKET_TV: ReadonlyArray<string> = [
  'Box Server Masjid (mini-PC) dengan SiMasjid terpasang',
  'TV TCL Google TV sesuai ukuran, bergaransi resmi',
  'Bracket dinding & pemasangan di masjid',
  'Data masjid disetel sebelum dipasang',
  'Garansi Box 1 tahun & bantuan lewat WhatsApp',
]

/** Paket pemula tanpa manajemen kas. Belum bisa dipesan: hanya daftar antrean. */
export const PAKET_LAYAR = {
  nama: 'SiMasjid Layar',
  badge: 'Segera Hadir',
  subjudul:
    'Khusus layar jadwal salat, tanpa manajemen kas. Paling ringan untuk masjid yang baru mulai.',
  opsi: [
    {
      nama: 'Layar (Aplikasi)',
      deskripsi: 'Untuk Android/Google TV yang sudah dimiliki masjid.',
      harga: 'Rp490.000',
      hargaCoret: 'Rp990.000',
    },
    {
      nama: 'Layar + Stick',
      deskripsi:
        'Termasuk Android stick yang sudah terpasang aplikasinya, garansi stick 1 tahun.',
      harga: 'Rp1.190.000',
      hargaCoret: 'Rp1.690.000',
    },
  ],
  fitur: [
    'Jadwal salat Kemenag dihitung di perangkat, jalan tanpa internet',
    'Hitung mundur azan & iqamah, mode Jumat dan Ramadan/imsakiyah',
    'Pengumuman, teks berjalan, agenda & kajian, petugas Jumat, poster',
    'Murottal dan semua tema',
    'Diatur dari HP lewat Wi-Fi masjid (mode tanpa Wi-Fi sedang disiapkan)',
  ],
  catatan:
    'Tidak termasuk kas, infak, dan ZISWAF. Kelak bisa ditingkatkan ke Box Server; stick tetap terpakai sebagai layar tambahan.',
  teksCta: 'Daftar Antrean',
  hrefCta: buatTautanWa(
    'Assalamu’alaikum, saya ingin didaftarkan saat paket *SiMasjid Layar* sudah tersedia.',
  ),
} as const

/** Jawaban atas pertanyaan DKM: "kenapa tidak ada biaya bulanan?" */
export const ALASAN_TANPA_BIAYA_BULANAN: ReadonlyArray<{
  judul: string
  deskripsi: string
}> = [
  {
    judul: 'Server ada di masjid Anda',
    deskripsi:
      'SiMasjid berjalan di mini-PC atau PC sekretariat masjid sendiri, jadi tidak ada server sewaan yang harus dibayar tiap bulan.',
  },
  {
    judul: 'Layar tetap jalan tanpa internet',
    deskripsi:
      'Jadwal salat, hitung mundur azan/iqamah, serta mode Jumat & Ramadan dihitung langsung di perangkat masjid.',
  },
  {
    judul: 'Data tersimpan di masjid',
    deskripsi:
      'Kas, infak, dan data pengurus ada di perangkat milik masjid, bukan di server vendor, dan bisa diekspor kapan saja.',
  },
  {
    judul: 'Update aplikasi tetap dikirim',
    deskripsi:
      'Pembaruan resmi SiMasjid tetap bisa Anda pasang tanpa langganan.',
  },
]

export const BARIS_PERBANDINGAN: ReadonlyArray<{
  fitur: string
  simasjid: string
  biasa: string
}> = [
  {
    fitur: 'Cara bayar',
    simasjid: 'Sekali bayar, tanpa biaya bulanan',
    biasa: 'Sekali bayar',
  },
  {
    fitur: 'Tempat data & server',
    simasjid: 'Di masjid sendiri, milik masjid',
    biasa: 'Hanya di perangkat, tanpa pembukuan',
  },
  {
    fitur: 'Jadwal Kemenag, hitung mundur azan, iqamah & Ramadan',
    simasjid: 'Otomatis, tetap jalan tanpa internet',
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
    fitur: 'Diatur dari HP pengurus',
    simasjid: 'Aplikasi Android + web, lewat Wi-Fi masjid',
    biasa: 'Terbatas',
  },
  {
    fitur: 'Data bisa dibawa pindah',
    simasjid: 'Open source, ekspor kapan saja',
    biasa: 'Tertutup',
  },
  {
    fitur: 'Garansi perangkat',
    simasjid: '1 tahun, bantuan lewat WhatsApp',
    biasa: 'Umumnya 1 bulan',
  },
]

export const DAFTAR_FAQ: ReadonlyArray<{ tanya: string; jawab: string }> = [
  {
    tanya: 'Benar tidak ada biaya bulanan?',
    jawab:
      'Benar. Semua paket dibayar sekali. SiMasjid berjalan di perangkat masjid sendiri, jadi tidak ada sewa server yang harus Anda tanggung tiap bulan.',
  },
  {
    tanya: 'Apa bedanya Desktop Pro dan Box Server?',
    jawab:
      'Desktop Pro dipasang di PC atau laptop yang sudah ada di masjid. Box Server adalah mini-PC yang sudah terpasang SiMasjid: tinggal colok HDMI ke TV dan listrik, lalu menyala sendiri, lengkap dengan garansi perangkat 1 tahun.',
  },
  {
    tanya: 'Bagaimana jika internet masjid mati?',
    jawab:
      'Layar tetap berjalan menampilkan jadwal salat, jam, dan hitung mundur. Selama HP pengurus dan perangkat masjid satu Wi-Fi, murottal dan layar tetap bisa diatur.',
  },
  {
    tanya: 'Bisakah dikelola dari luar masjid?',
    jawab:
      'Saat ini pengelolaan lewat Wi-Fi masjid. Akses dari luar masjid sedang kami siapkan sebagai tambahan opsional, segera hadir.',
  },
  {
    tanya: 'Bagaimana kalau masjid punya lebih dari satu TV?',
    jawab:
      'Tambahkan Layar Tambahan Rp690.000 per layar. Layar itu tersambung ke Box Server lewat Wi-Fi masjid dan menampilkan isi yang sama.',
  },
  {
    tanya: 'Bisakah donatur membelikan untuk masjid lain?',
    jawab:
      'Bisa. Lewat program Wakaf Layar, donatur memilih paket dan masjid tujuan; kami setel, kirim, dan pasang, lalu mengirimkan foto pemasangan kepada donatur.',
  },
  {
    tanya: 'Kami hanya butuh jadwal salat, ada yang lebih murah?',
    jawab:
      'Ada, namanya SiMasjid Layar (Rp490.000 untuk TV yang sudah ada, Rp1.190.000 dengan stick). Paket ini khusus layar tanpa kas, segera hadir. Daftar antrean lewat WhatsApp dan kami kabari begitu tersedia.',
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
]
