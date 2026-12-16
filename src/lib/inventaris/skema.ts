import { z } from 'zod'

export const KATEGORI_INVENTARIS = [
  'elektronik',
  'pendingin',
  'karpet_ibadah',
  'jenazah',
  'mushaf_buku',
  'kebersihan',
  'perabot',
  'lainnya',
] as const
export type KategoriInventaris = (typeof KATEGORI_INVENTARIS)[number]

export const LABEL_KATEGORI_INVENTARIS: Record<KategoriInventaris, string> = {
  elektronik: 'Elektronik & Audio',
  pendingin: 'AC & Kipas',
  karpet_ibadah: 'Karpet & Ibadah',
  jenazah: 'Perlengkapan Jenazah',
  mushaf_buku: 'Mushaf & Buku',
  kebersihan: 'Sarana Kebersihan',
  perabot: 'Perabot & Tenda',
  lainnya: 'Lainnya',
}

export const KONDISI_INVENTARIS = [
  'baik',
  'perlu_perbaikan',
  'rusak',
  'hilang',
] as const
export type KondisiInventaris = (typeof KONDISI_INVENTARIS)[number]

export const LABEL_KONDISI_INVENTARIS: Record<KondisiInventaris, string> = {
  baik: 'Baik',
  perlu_perbaikan: 'Perlu Perbaikan',
  rusak: 'Rusak',
  hilang: 'Hilang',
}

export const SUMBER_INVENTARIS = ['kas', 'wakaf', 'hibah', 'lainnya'] as const
export type SumberInventaris = (typeof SUMBER_INVENTARIS)[number]

export const LABEL_SUMBER_INVENTARIS: Record<SumberInventaris, string> = {
  kas: 'Pembelian Kas',
  wakaf: 'Wakaf',
  hibah: 'Hibah / Bantuan',
  lainnya: 'Lainnya',
}

export const STATUS_PINJAM = ['dipinjam', 'kembali', 'batal'] as const
export type StatusPinjam = (typeof STATUS_PINJAM)[number]

export const LABEL_STATUS_PINJAM: Record<StatusPinjam, string> = {
  dipinjam: 'Dipinjam',
  kembali: 'Dikembalikan',
  batal: 'Dibatalkan',
}

const REGEX_TANGGAL = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

const tanggalOpsional = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v && v !== '' ? v : null))
  .refine((v) => v === null || REGEX_TANGGAL.test(v), {
    message: 'Format tanggal harus YYYY-MM-DD',
  })

const teksOpsional = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks, `Maksimal ${maks} karakter`)
    .optional()
    .nullable()
    .transform((v) => (v && v !== '' ? v : null))

const urlFotoOpsional = z
  .string()
  .trim()
  .max(1000, 'URL foto terlalu panjang')
  .optional()
  .nullable()
  .transform((v) => (v && v !== '' ? v : null))
  .refine(
    (v) =>
      v === null ||
      v.startsWith('/api/media/') ||
      v.startsWith('https://') ||
      v.startsWith('http://'),
    { message: 'URL foto tidak valid' },
  )

export const SkemaSimpanBarangInventaris = z.object({
  id: z.number().int().positive().optional(),
  kode: z
    .string()
    .trim()
    .max(32, 'Kode barang maksimal 32 karakter')
    .optional()
    .nullable()
    .transform((v) => (v && v !== '' ? v.toUpperCase() : null)),
  nama: z
    .string()
    .trim()
    .min(2, 'Nama barang minimal 2 karakter')
    .max(120, 'Nama barang maksimal 120 karakter'),
  kategori: z.enum(KATEGORI_INVENTARIS, {
    error: 'Kategori barang tidak valid',
  }),
  jumlah: z
    .number({ error: 'Jumlah harus berupa angka' })
    .int('Jumlah harus bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(100_000, 'Jumlah terlalu besar'),
  satuan: z
    .string()
    .trim()
    .min(1, 'Satuan wajib diisi')
    .max(24, 'Satuan maksimal 24 karakter')
    .default('unit'),
  kondisi: z.enum(KONDISI_INVENTARIS, {
    error: 'Kondisi barang tidak valid',
  }),
  lokasi: z
    .string()
    .trim()
    .max(80, 'Lokasi maksimal 80 karakter')
    .default(''),
  sumber: z.enum(SUMBER_INVENTARIS, {
    error: 'Sumber perolehan tidak valid',
  }),
  tanggalPerolehan: tanggalOpsional,
  nilaiEstimasi: z
    .number({ error: 'Nilai estimasi harus berupa angka' })
    .int('Nilai estimasi harus bilangan bulat')
    .min(0, 'Nilai estimasi tidak boleh negatif')
    .max(1_000_000_000_000, 'Nilai estimasi terlalu besar')
    .optional()
    .nullable()
    .transform((v) => (v === undefined ? null : v)),
  fotoUrl: urlFotoOpsional,
  catatan: teksOpsional(500),
})

export type InputSimpanBarangInventaris = z.input<
  typeof SkemaSimpanBarangInventaris
>

export const SkemaCatatPeminjaman = z
  .object({
    barangId: z.number().int().positive('Pilih barang yang dipinjam'),
    peminjamNama: z
      .string()
      .trim()
      .min(2, 'Nama peminjam minimal 2 karakter')
      .max(100, 'Nama peminjam maksimal 100 karakter'),
    peminjamKontak: teksOpsional(60),
    jumlah: z
      .number({ error: 'Jumlah pinjam harus berupa angka' })
      .int('Jumlah harus bilangan bulat')
      .min(1, 'Jumlah pinjam minimal 1'),
    tanggalPinjam: z
      .string()
      .trim()
      .regex(REGEX_TANGGAL, 'Tanggal pinjam harus berformat YYYY-MM-DD'),
    jatuhTempoKembali: tanggalOpsional,
    keperluan: teksOpsional(200),
  })
  .refine(
    (d) =>
      !d.jatuhTempoKembali || d.jatuhTempoKembali >= d.tanggalPinjam,
    {
      path: ['jatuhTempoKembali'],
      message: 'Jatuh tempo kembali tidak boleh lebih awal dari tanggal pinjam',
    },
  )

export type InputCatatPeminjaman = z.input<typeof SkemaCatatPeminjaman>

export const SkemaKembalikanPeminjaman = z.object({
  id: z.number().int().positive(),
  kondisiKembali: z.enum(KONDISI_INVENTARIS, {
    error: 'Kondisi saat kembali tidak valid',
  }),
  perbaruiKondisiBarang: z.boolean().default(false),
  catatanKembali: teksOpsional(300),
})

export type InputKembalikanPeminjaman = z.input<
  typeof SkemaKembalikanPeminjaman
>

export const SkemaCatatPerawatan = z
  .object({
    barangId: z.number().int().positive('Pilih barang yang dirawat'),
    judul: z
      .string()
      .trim()
      .min(2, 'Nama kegiatan perawatan minimal 2 karakter')
      .max(140, 'Nama kegiatan perawatan maksimal 140 karakter'),
    tanggalServis: z
      .string()
      .trim()
      .regex(REGEX_TANGGAL, 'Tanggal servis harus berformat YYYY-MM-DD'),
    jadwalBerikutnya: tanggalOpsional,
    biaya: z
      .number({ error: 'Biaya harus berupa angka' })
      .int('Biaya harus bilangan bulat')
      .min(0, 'Biaya tidak boleh negatif')
      .max(1_000_000_000_000, 'Biaya terlalu besar')
      .optional()
      .nullable()
      .transform((v) => (v === undefined ? null : v)),
    pelaksana: teksOpsional(100),
    catatan: teksOpsional(500),
  })
  .refine(
    (d) => !d.jadwalBerikutnya || d.jadwalBerikutnya > d.tanggalServis,
    {
      path: ['jadwalBerikutnya'],
      message: 'Jadwal servis berikutnya harus setelah tanggal servis',
    },
  )

export type InputCatatPerawatan = z.input<typeof SkemaCatatPerawatan>
