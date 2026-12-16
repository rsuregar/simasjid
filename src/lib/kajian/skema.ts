import { z } from 'zod'

export const KATEGORI_KAJIAN = [
  'fiqih',
  'tafsir',
  'sirah',
  'akidah',
  'akhlak',
  'umum',
] as const

export type KategoriKajian = (typeof KATEGORI_KAJIAN)[number]

export const LABEL_KATEGORI_KAJIAN: Record<KategoriKajian, string> = {
  fiqih: 'Fiqih & Ibadah',
  tafsir: 'Tafsir & Al-Qur’an',
  sirah: 'Sirah & Tarikh',
  akidah: 'Akidah & Tauhid',
  akhlak: 'Akhlak & Tazkiyah',
  umum: 'Kajian Umum',
}

export const STATUS_ACARA = ['buka', 'tutup', 'arsip'] as const
export type StatusAcara = (typeof STATUS_ACARA)[number]

export const LABEL_STATUS_ACARA: Record<StatusAcara, string> = {
  buka: 'Pendaftaran Dibuka',
  tutup: 'Ditutup',
  arsip: 'Diarsipkan',
}

export const STATUS_PESERTA_ACARA = ['terdaftar', 'hadir', 'batal'] as const
export type StatusPesertaAcara = (typeof STATUS_PESERTA_ACARA)[number]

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

const opsionalUrlAman = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine(
    (v) => v === null || /^https?:\/\/.+/i.test(v),
    'Tautan harus diawali http:// atau https://',
  )

/** Ekstrak YouTube videoId (11 karakter) dari URL watch, youtu.be, live, atau shorts. */
export function ekstrakYoutubeVideoId(url: string | null | undefined): string | null {
  if (!url) return null
  const bersih = url.trim()
  if (/^[A-Za-z0-9_-]{11}$/.test(bersih)) return bersih
  try {
    const u = new URL(bersih)
    const host = u.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') {
      const seg = u.pathname.split('/').filter(Boolean)[0]
      return seg && /^[A-Za-z0-9_-]{11}$/.test(seg) ? seg : null
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = u.searchParams.get('v')
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v
      const parts = u.pathname.split('/').filter(Boolean)
      if (
        (parts[0] === 'live' || parts[0] === 'shorts' || parts[0] === 'embed') &&
        parts[1] &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1]
      }
    }
  } catch {
    return null
  }
  return null
}

export function buatSlugAcara(judul: string): string {
  const dasar = judul
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return dasar || 'acara-masjid'
}

export function buatKodeDaftarAcara(): string {
  const alfabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  let kode = 'REG-'
  for (const b of bytes) {
    kode += alfabet[b % alfabet.length]
  }
  return kode
}

export const SkemaSimpanKajianArsip = z.object({
  id: z.number().int().positive().optional(),
  judul: z.string().trim().min(3, 'Judul kajian minimal 3 karakter').max(180),
  pemateri: z.string().trim().min(2, 'Nama pemateri wajib diisi').max(120),
  kategori: z.enum(KATEGORI_KAJIAN).default('umum'),
  tanggal: tanggalIso,
  ringkasan: opsionalTeks(1000),
  youtubeUrl: opsionalUrlAman,
  materiUrl: opsionalUrlAman,
  tampilPublik: z.boolean().default(true),
})

export const SkemaSimpanAcaraDaftar = z.object({
  id: z.number().int().positive().optional(),
  judul: z.string().trim().min(3, 'Judul acara minimal 3 karakter').max(160),
  deskripsi: opsionalTeks(600),
  tanggal: tanggalIso,
  waktuTeks: z.string().trim().min(2, 'Waktu pelaksanaan wajib diisi').max(80),
  lokasi: z.string().trim().min(2, 'Lokasi acara wajib diisi').max(140),
  kuota: z.number().int().min(1).max(10000).nullable().optional(),
  status: z.enum(STATUS_ACARA).default('buka'),
  tampilDiTv: z.boolean().default(false),
})

export const SkemaDaftarPesertaAcara = z.object({
  acaraId: z.number().int().positive(),
  nama: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(120),
  kontak: opsionalTeks(40),
  jumlahOrang: z.number().int().min(1).max(10).default(1),
  catatan: opsionalTeks(240),
})
