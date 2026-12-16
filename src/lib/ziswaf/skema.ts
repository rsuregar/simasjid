import { z } from 'zod'

export const JENIS_ZAKAT = [
  'fitrah',
  'mal',
  'fidyah',
  'infak_ramadan',
] as const
export type JenisZakat = (typeof JENIS_ZAKAT)[number]

export const LABEL_JENIS_ZAKAT: Record<JenisZakat, string> = {
  fitrah: 'Zakat Fitrah',
  mal: 'Zakat Mal',
  fidyah: 'Fidyah',
  infak_ramadan: 'Infak Ramadan',
}

export const BENTUK_ZAKAT = ['beras', 'uang'] as const
export type BentukZakat = (typeof BENTUK_ZAKAT)[number]

export const ASNAF_ZAKAT = [
  'fakir',
  'miskin',
  'amil',
  'muallaf',
  'riqab',
  'gharimin',
  'fisabilillah',
  'ibnu_sabil',
] as const
export type AsnafZakat = (typeof ASNAF_ZAKAT)[number]

export const LABEL_ASNAF_ZAKAT: Record<AsnafZakat, string> = {
  fakir: 'Fakir',
  miskin: 'Miskin',
  amil: 'Amil',
  muallaf: 'Muallaf',
  riqab: 'Riqab',
  gharimin: 'Gharimin',
  fisabilillah: 'Fisabilillah',
  ibnu_sabil: 'Ibnu Sabil',
}

export const JENIS_HEWAN_KURBAN = [
  'sapi',
  'kerbau',
  'kambing',
  'domba',
] as const
export type JenisHewanKurban = (typeof JENIS_HEWAN_KURBAN)[number]

export const LABEL_JENIS_HEWAN: Record<JenisHewanKurban, string> = {
  sapi: 'Sapi',
  kerbau: 'Kerbau',
  kambing: 'Kambing',
  domba: 'Domba',
}

export const STATUS_HEWAN_KURBAN = [
  'terbuka',
  'penuh',
  'disembelih',
  'selesai',
] as const
export type StatusHewanKurban = (typeof STATUS_HEWAN_KURBAN)[number]

export const LABEL_STATUS_HEWAN: Record<StatusHewanKurban, string> = {
  terbuka: 'Terbuka',
  penuh: 'Penuh',
  disembelih: 'Disembelih',
  selesai: 'Selesai',
}

export const STATUS_BAYAR_KURBAN = ['belum_lunas', 'lunas', 'batal'] as const
export type StatusBayarKurban = (typeof STATUS_BAYAR_KURBAN)[number]

export const LABEL_STATUS_BAYAR_KURBAN: Record<StatusBayarKurban, string> = {
  belum_lunas: 'Belum Lunas',
  lunas: 'Lunas',
  batal: 'Dibatalkan',
}

export function formatKgDariGram(gram: number): string {
  const kg = gram / 1000
  return `${kg.toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg`
}

const REGEX_TANGGAL = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

const teksOpsional = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks, `Maksimal ${maks} karakter`)
    .optional()
    .nullable()
    .transform((v) => (v && v !== '' ? v : null))

export const SkemaBuatZakatPeriode = z.object({
  nama: z.string().trim().min(2, 'Nama periode minimal 2 karakter').max(80),
  tahunHijriah: z
    .string()
    .trim()
    .min(2, 'Tahun Hijriah wajib diisi')
    .max(20),
  standarBerasGram: z.number().int().min(1000).max(10000).default(2500),
  standarUangRp: z.number().int().min(0).max(10_000_000).default(45000),
  tampilDiTv: z.boolean().default(false),
})

export const SkemaCatatZakatTerima = z
  .object({
    periodeId: z.number().int().positive(),
    jenis: z.enum(JENIS_ZAKAT),
    bentuk: z.enum(BENTUK_ZAKAT),
    namaMuzakki: z.string().trim().min(2, 'Nama muzakki minimal 2 karakter').max(120),
    jumlahJiwa: z.number().int().min(1).max(100).default(1),
    beratBerasGram: z.number().int().min(0).max(50_000_000).default(0),
    nominalRp: z.number().int().min(0).max(1_000_000_000_000).default(0),
    tanggal: z.string().trim().regex(REGEX_TANGGAL, 'Format tanggal YYYY-MM-DD'),
    catatan: teksOpsional(300),
  })
  .refine(
    (d) =>
      (d.bentuk === 'beras' && d.beratBerasGram > 0) ||
      (d.bentuk === 'uang' && d.nominalRp > 0),
    {
      message: 'Isi jumlah beras (> 0) atau nominal uang (> 0) sesuai bentuk',
    },
  )

export const SkemaCatatZakatSalur = z
  .object({
    periodeId: z.number().int().positive(),
    namaMustahik: z.string().trim().min(2, 'Nama mustahik minimal 2 karakter').max(120),
    asnaf: z.enum(ASNAF_ZAKAT),
    beratBerasGram: z.number().int().min(0).max(50_000_000).default(0),
    nominalRp: z.number().int().min(0).max(1_000_000_000_000).default(0),
    tanggal: z.string().trim().regex(REGEX_TANGGAL, 'Format tanggal YYYY-MM-DD'),
    status: z.enum(['terjadwal', 'tersalurkan']).default('tersalurkan'),
    catatan: teksOpsional(300),
  })
  .refine((d) => d.beratBerasGram > 0 || d.nominalRp > 0, {
    message: 'Minimal salah satu beras atau uang harus lebih dari 0',
  })

export const SkemaBatalCatatan = z.object({
  id: z.number().int().positive(),
  alasanBatal: z
    .string()
    .trim()
    .min(3, 'Alasan pembatalan minimal 3 karakter')
    .max(200),
})

export const SkemaBuatKurbanPeriode = z.object({
  nama: z.string().trim().min(2, 'Nama periode minimal 2 karakter').max(80),
  tahunHijriah: z.string().trim().min(2).max(20),
  hargaPatunganSapiRp: z.number().int().min(0).max(100_000_000).default(3000000),
  hargaKambingRp: z.number().int().min(0).max(100_000_000).default(3000000),
  tampilDiTv: z.boolean().default(false),
})

export const SkemaTambahHewanKurban = z.object({
  periodeId: z.number().int().positive(),
  kode: teksOpsional(24),
  jenis: z.enum(JENIS_HEWAN_KURBAN),
  hargaEstimasiRp: z.number().int().min(0).max(500_000_000).optional().nullable(),
  catatan: teksOpsional(300),
})

export const SkemaDaftarPesertaKurban = z.object({
  hewanId: z.number().int().positive('Pilih hewan kurban'),
  namaPeserta: z.string().trim().min(2, 'Nama peserta minimal 2 karakter').max(120),
  atasNama: teksOpsional(120),
  kontak: teksOpsional(60),
  nominalRp: z.number().int().min(0).max(500_000_000).default(0),
  statusBayar: z.enum(['belum_lunas', 'lunas']).default('belum_lunas'),
  tanggalDaftar: z
    .string()
    .trim()
    .regex(REGEX_TANGGAL, 'Format tanggal YYYY-MM-DD'),
  catatan: teksOpsional(300),
})

export const SkemaCatatDistribusiKurban = z.object({
  periodeId: z.number().int().positive(),
  kelompokPenerima: z
    .string()
    .trim()
    .min(2, 'Nama kelompok penerima minimal 2 karakter')
    .max(120),
  jumlahPaket: z.number().int().min(1).max(100_000),
  estimasiGramPerPaket: z.number().int().min(100).max(100_000).default(1000),
  status: z.enum(['terjadwal', 'terkirim']).default('terjadwal'),
  catatan: teksOpsional(300),
})
