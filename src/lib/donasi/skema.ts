import { z } from 'zod'

export const MODE_HITUNG_DONASI = ['total_masuk', 'saldo_pos'] as const
export type ModeHitungDonasi = (typeof MODE_HITUNG_DONASI)[number]

export const LABEL_MODE_HITUNG_DONASI: Record<ModeHitungDonasi, string> = {
  total_masuk: 'Total Pemasukan Pos (sejak tanggal mulai)',
  saldo_pos: 'Saldo Akhir Pos Kas',
}

export const STATUS_DONASI = ['aktif', 'tercapai', 'arsip'] as const
export type StatusDonasi = (typeof STATUS_DONASI)[number]

export const LABEL_STATUS_DONASI: Record<StatusDonasi, string> = {
  aktif: 'Aktif',
  tercapai: 'Tercapai',
  arsip: 'Diarsipkan',
}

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

export function buatSlugDonasi(judul: string): string {
  const dasar = judul
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return dasar || 'program-donasi'
}

export function hitungPersenDonasi(
  terkumpulRp: number,
  targetRp: number,
): { persenAktual: number; persenBar: number } {
  if (targetRp <= 0) return { persenAktual: 0, persenBar: 0 }
  const mentah = (Math.max(0, terkumpulRp) / targetRp) * 100
  const persenAktual = Math.round(mentah)
  const persenBar = Math.min(100, Math.max(0, Math.round(mentah)))
  return { persenAktual, persenBar }
}

export const SkemaSimpanProgramDonasi = z.object({
  id: z.number().int().positive().optional(),
  judul: z.string().trim().min(3, 'Judul program minimal 3 karakter').max(140),
  slug: opsionalTeks(80),
  deskripsi: opsionalTeks(400),
  targetRp: z.number().int().min(1000, 'Target minimal Rp 1.000'),
  danaAwalRp: z.number().int().min(0).default(0),
  kasPosId: z.number().int().positive().nullable().optional(),
  modeHitung: z.enum(MODE_HITUNG_DONASI).default('total_masuk'),
  qrisUrl: opsionalTeks(500),
  qrisPenerima: opsionalTeks(140),
  qrisAjakan: opsionalTeks(240),
  mulaiTanggal: tanggalIso,
  targetTanggal: tanggalIso.nullable().optional(),
  status: z.enum(STATUS_DONASI).default('aktif'),
  tampilDiTv: z.boolean().default(true),
  sorotTv: z.boolean().default(false),
  urutan: z.number().int().min(0).max(999).default(0),
})

export const SkemaAturTampilDonasi = z.object({
  id: z.number().int().positive(),
  tampilDiTv: z.boolean().optional(),
  sorotTv: z.boolean().optional(),
  urutan: z.number().int().min(0).max(999).optional(),
})
