import { z } from 'zod'
import { JUMLAH_MAKS } from './format'

export { JUMLAH_MAKS }

// Dipakai bersama oleh domain (aksi.ts) dan form agar teksnya tidak menyimpang.
export const PESAN_ID_TRANSAKSI_BENTROK =
  'ID transaksi sudah dipakai dengan isian yang berbeda'
export const PESAN_TANGGAL_MASA_DEPAN =
  'Tanggal transaksi tidak boleh di masa depan'

/** Batas bawah tanggal transaksi dan saldo awal; menangkap salah ketik tahun (mis. 0202). */
const TANGGAL_MINIMAL = '2000-01-01'

const REGEX_TANGGAL = /^\d{4}-\d{2}-\d{2}$/

function tanggalValid(s: string): boolean {
  if (!REGEX_TANGGAL.test(s)) return false
  const d = new Date(`${s}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

/** Tanggal yang formatnya salah dilaporkan oleh pemeriksaan format, bukan di sini. */
function tidakTerlaluLama(s: string): boolean {
  return !tanggalValid(s) || s >= TANGGAL_MINIMAL
}

const teksOpsional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))

const tanggalWajib = (label: string) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .refine(tanggalValid, `${label} harus berformat YYYY-MM-DD yang valid`)
    .refine(tidakTerlaluLama, `${label} tidak boleh sebelum tahun 2000`)

const tanggalOpsional = (label: string) =>
  z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine(
      (v) => v === null || tanggalValid(v),
      `${label} harus berformat YYYY-MM-DD yang valid`,
    )
    .refine(
      (v) => v === null || tidakTerlaluLama(v),
      `${label} tidak boleh sebelum tahun 2000`,
    )

const idPositif = (label: string) =>
  z
    .number({ error: `${label} wajib diisi` })
    .int(`${label} tidak valid`)
    .positive(`${label} tidak valid`)

const idOpsional = (label: string) =>
  z
    .number({ error: `${label} tidak valid` })
    .int(`${label} tidak valid`)
    .positive(`${label} tidak valid`)
    .nullable()
    .optional()
    .transform((v) => v ?? null)

const idSimpan = z
  .number({ error: 'ID tidak valid' })
  .int('ID tidak valid')
  .positive('ID tidak valid')
  .optional()

const nama = (label: string) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(60, `${label} maksimal 60 karakter`)

export const SkemaCatatTransaksi = z
  .object({
    id: z.string({ error: 'ID transaksi wajib diisi' }).uuid('ID tidak valid'),
    tanggal: tanggalWajib('Tanggal'),
    jenis: z.enum(['masuk', 'keluar', 'pindah'], {
      error: 'Jenis transaksi tidak valid',
    }),
    jumlah: z
      .number({ error: 'Jumlah wajib diisi' })
      .int('Jumlah harus bilangan bulat')
      .min(1, 'Jumlah harus lebih dari 0')
      .max(JUMLAH_MAKS, 'Jumlah terlalu besar'),
    posId: idPositif('Pos'),
    posTujuanId: idOpsional('Pos tujuan'),
    kategoriId: idOpsional('Kategori'),
    keterangan: teksOpsional(200, 'Keterangan'),
  })
  .superRefine((v, ctx) => {
    if (v.jenis === 'pindah') {
      if (v.posTujuanId === null || v.posTujuanId === v.posId) {
        ctx.addIssue({
          code: 'custom',
          path: ['posTujuanId'],
          message: 'Pos tujuan wajib diisi dan berbeda dari pos asal',
        })
      }
      if (v.kategoriId !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['kategoriId'],
          message: 'Pindah antar-pos tidak memakai kategori',
        })
      }
    } else {
      if (v.kategoriId === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['kategoriId'],
          message: 'Kategori wajib diisi',
        })
      }
      if (v.posTujuanId !== null) {
        ctx.addIssue({
          code: 'custom',
          path: ['posTujuanId'],
          message: 'Pos tujuan hanya untuk pindah antar-pos',
        })
      }
    }
  })

export const SkemaBatalkanTransaksi = z.object({
  id: z.string({ error: 'ID transaksi wajib diisi' }).uuid('ID tidak valid'),
  alasan: z
    .string({ error: 'Alasan wajib diisi (minimal 3 karakter)' })
    .trim()
    .min(3, 'Alasan wajib diisi (minimal 3 karakter)')
    .max(200, 'Alasan maksimal 200 karakter'),
})

export const SkemaPosKas = z.object({
  id: idSimpan,
  nama: nama('Nama pos'),
  saldoAwal: z
    .number({ error: 'Saldo awal wajib diisi' })
    .int('Saldo awal harus bilangan bulat')
    .min(0, 'Saldo awal tidak boleh negatif')
    .max(JUMLAH_MAKS, 'Saldo awal terlalu besar'),
  saldoAwalTanggal: tanggalOpsional('Tanggal saldo awal'),
  aktif: z.boolean({ error: 'Status aktif tidak valid' }),
})

export const SkemaKategoriKas = z.object({
  id: idSimpan,
  nama: nama('Nama kategori'),
  jenis: z.enum(['masuk', 'keluar'], { error: 'Jenis kategori tidak valid' }),
  aktif: z.boolean({ error: 'Status aktif tidak valid' }),
})

export type InputCatatTransaksi = z.input<typeof SkemaCatatTransaksi>
export type InputBatalkanTransaksi = z.input<typeof SkemaBatalkanTransaksi>
export type InputPosKas = z.input<typeof SkemaPosKas>
export type InputKategoriKas = z.input<typeof SkemaKategoriKas>
