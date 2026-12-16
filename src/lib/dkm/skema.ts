import { z } from 'zod'

export const WAKTU_HARIAN = [
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
] as const

export type WaktuHarian = (typeof WAKTU_HARIAN)[number]

export const LABEL_WAKTU_HARIAN: Record<WaktuHarian, string> = {
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
}

export const NAMA_HARI = [
  'Ahad',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const

const tanggalIso = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')

const opsionalTeks = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))

export const SkemaSimpanPolaHarian = z.object({
  hari: z.number().int().min(0).max(6),
  waktu: z.enum(WAKTU_HARIAN),
  imam: opsionalTeks(120),
  muadzin: opsionalTeks(120),
})

export const SkemaSimpanPolaBatch = z.object({
  hari: z.number().int().min(0).max(6),
  slots: z.array(
    z.object({
      waktu: z.enum(WAKTU_HARIAN),
      imam: opsionalTeks(120),
      muadzin: opsionalTeks(120),
    }),
  ),
})

export const SkemaSimpanKhususHarian = z
  .object({
    tanggal: tanggalIso,
    waktu: z.enum(WAKTU_HARIAN),
    imam: opsionalTeks(120),
    muadzin: opsionalTeks(120),
    catatan: opsionalTeks(240),
  })
  .refine((d) => Boolean(d.imam || d.muadzin), {
    message: 'Isi minimal nama imam atau muadzin',
  })

export const SkemaSimpanPiketMarbot = z.object({
  id: z.number().int().positive().optional(),
  namaPetugas: z.string().trim().min(2, 'Nama petugas minimal 2 karakter').max(120),
  hari: z.number().int().min(0).max(6).nullable().optional(),
  shift: z.string().trim().min(1).max(60).default('Harian'),
  area: z.string().trim().min(2, 'Area tugas wajib diisi').max(200),
  catatan: opsionalTeks(300),
  aktif: z.boolean().default(true),
})

export const SkemaCatatLogPiket = z.object({
  piketId: z.number().int().positive(),
  tanggal: tanggalIso,
  selesai: z.boolean(),
  catatan: opsionalTeks(240),
})

export const SkemaSimpanPengurusDkm = z.object({
  id: z.number().int().positive().optional(),
  nama: z.string().trim().min(2, 'Nama pengurus minimal 2 karakter').max(120),
  jabatan: z.string().trim().min(2, 'Jabatan wajib diisi').max(120),
  bidang: opsionalTeks(120),
  periode: opsionalTeks(60),
  fotoUrl: opsionalTeks(500),
  urutan: z.number().int().min(0).max(999).default(0),
  tampilPublik: z.boolean().default(true),
})
