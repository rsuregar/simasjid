import { z } from 'zod'
import { KODE_QARI_VALID } from '#/lib/equran/ayat-doa'
import { ekstrakIdYoutube } from '#/lib/siaran/youtube'

const REGEX_TANGGAL = /^\d{4}-\d{2}-\d{2}$/
const MAKS_DURASI_SIARAN_MS = 12 * 3600_000

function tanggalValid(s: string): boolean {
  if (!REGEX_TANGGAL.test(s)) return false
  const d = new Date(`${s}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

const teksOpsional = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))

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

export const SkemaSiaran = z
  .object({
    id: z.number().int().positive().optional(),
    jenis: z.enum(['youtube', 'murottal'], {
      error: 'Jenis siaran tidak valid',
    }),
    judul: z
      .string({ error: 'Judul siaran wajib diisi' })
      .trim()
      .min(1, 'Judul siaran wajib diisi')
      .max(140, 'Judul siaran maksimal 140 karakter'),
    pemateri: teksOpsional(120, 'Nama pemateri'),
    url: teksOpsional(500, 'Tautan video'),
    videoId: teksOpsional(64, 'ID video YouTube'),
    isSiaranLangsung: z.boolean().default(false),
    qari: z
      .preprocess(
        (v) => (v === '' || v === undefined ? null : v),
        z.enum(KODE_QARI_VALID, { error: 'Pilihan qari tidak valid' }).nullable(),
      )
      .default(null),
    qariNama: teksOpsional(100, 'Nama qari'),
    suratNomor: z
      .preprocess(
        (v) => (v === '' || v === undefined || v === null ? null : v),
        z
          .number({ error: 'Nomor surat harus berupa angka' })
          .int('Nomor surat harus bilangan bulat')
          .min(1, 'Nomor surat harus antara 1 sampai 114')
          .max(114, 'Nomor surat harus antara 1 sampai 114')
          .nullable(),
      )
      .default(null),
    suratNama: teksOpsional(100, 'Nama surat'),
    mulai: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : v),
      z.coerce.date({ error: 'Waktu mulai siaran wajib diisi dan valid' }),
    ),
    selesai: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : v),
      z.coerce.date({ error: 'Waktu selesai siaran wajib diisi dan valid' }),
    ),
    berulang: z
      .enum(['tidak', 'harian', 'mingguan'], {
        error: 'Pilihan perulangan tidak valid',
      })
      .default('tidak'),
    berulangSampai: tanggalOpsional('Batas perulangan'),
    aktif: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    const durasiMs = val.selesai.getTime() - val.mulai.getTime()
    if (durasiMs <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['selesai'],
        message: 'Waktu selesai harus lebih akhir dari waktu mulai',
      })
    } else if (durasiMs > MAKS_DURASI_SIARAN_MS) {
      ctx.addIssue({
        code: 'custom',
        path: ['selesai'],
        message: 'Durasi satu sesi siaran maksimal 12 jam',
      })
    }

    if (val.jenis === 'youtube') {
      const id = ekstrakIdYoutube(val.videoId || val.url || '')
      if (id === null) {
        ctx.addIssue({
          code: 'custom',
          path: ['url'],
          message: 'Tautan atau ID video YouTube tidak valid',
        })
      }
    }

    if (val.jenis === 'murottal' && (!val.qari || val.suratNomor === null)) {
      ctx.addIssue({
        code: 'custom',
        path: [!val.qari ? 'qari' : 'suratNomor'],
        message: 'Pilih qari dan surat untuk murottal',
      })
    }

    if (val.berulang !== 'tidak' && val.berulangSampai) {
      const mulaiDate = val.mulai.toISOString().slice(0, 10)
      if (val.berulangSampai < mulaiDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['berulangSampai'],
          message: 'Batas perulangan tidak boleh sebelum tanggal mulai',
        })
      }
    }
  })

export type InputSiaran = z.input<typeof SkemaSiaran>
