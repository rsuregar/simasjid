import { z } from 'zod'
import { NAMA_TEMA } from '#/lib/tv/snapshot'

const REGEX_TANGGAL = /^\d{4}-\d{2}-\d{2}$/

function tanggalValid(s: string): boolean {
  if (!REGEX_TANGGAL.test(s)) return false
  const d = new Date(`${s}T12:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

export function apakahTanggalJumat(tanggal: string): boolean {
  if (!tanggalValid(tanggal)) return false
  return new Date(`${tanggal}T12:00:00Z`).getUTCDay() === 5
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

export const SkemaPetugasJumat = z.object({
  tanggal: tanggalWajib('Tanggal petugas').refine(
    apakahTanggalJumat,
    'Tanggal petugas harus hari Jumat',
  ),
  khatib: z
    .string({ error: 'Nama khatib wajib diisi' })
    .trim()
    .min(1, 'Nama khatib wajib diisi')
    .max(120, 'Nama khatib maksimal 120 karakter'),
  imam: z
    .string({ error: 'Nama imam wajib diisi' })
    .trim()
    .min(1, 'Nama imam wajib diisi')
    .max(120, 'Nama imam maksimal 120 karakter'),
  muadzin: teksOpsional(120, 'Nama muadzin'),
  tema: teksOpsional(160, 'Tema khutbah'),
})

export type InputPetugasJumat = z.input<typeof SkemaPetugasJumat>

export const SkemaAgenda = z
  .object({
    id: z.number().int().positive().optional(),
    judul: z
      .string({ error: 'Judul agenda wajib diisi' })
      .trim()
      .min(1, 'Judul agenda wajib diisi')
      .max(120, 'Judul agenda maksimal 120 karakter'),
    mulai: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? undefined : v),
      z.coerce.date({ error: 'Waktu mulai agenda wajib diisi dan valid' }),
    ),
    selesai: z.preprocess(
      (v) => (v === '' || v === null || v === undefined ? null : v),
      z.coerce
        .date({ error: 'Waktu selesai agenda tidak valid' })
        .nullable(),
    ),
    pemateri: teksOpsional(120, 'Nama pemateri'),
    tempat: teksOpsional(120, 'Tempat'),
    catatan: teksOpsional(400, 'Catatan'),
    tayangDiTv: z.boolean().default(true),
    berulang: z.enum(['tidak', 'mingguan']).default('tidak'),
    berulangSampai: tanggalOpsional('Batas perulangan'),
  })
  .superRefine((val, ctx) => {
    if (val.selesai && val.selesai.getTime() < val.mulai.getTime()) {
      ctx.addIssue({
        code: 'custom',
        path: ['selesai'],
        message: 'Waktu selesai tidak boleh lebih awal dari waktu mulai',
      })
    }
    if (val.berulang === 'mingguan' && val.berulangSampai) {
      const tanggalMulai = val.mulai.toISOString().slice(0, 10)
      if (val.berulangSampai < tanggalMulai) {
        ctx.addIssue({
          code: 'custom',
          path: ['berulangSampai'],
          message: 'Batas perulangan tidak boleh sebelum tanggal mulai',
        })
      }
    }
  })

export type InputAgenda = z.input<typeof SkemaAgenda>

export const SkemaTayangan = z
  .object({
    id: z.number().int().positive().optional(),
    jenis: z.enum(['teks', 'poster', 'ayat', 'doa'], {
      error: 'Jenis tayangan tidak valid',
    }),
    judul: z
      .string({ error: 'Judul tayangan wajib diisi' })
      .trim()
      .min(1, 'Judul tayangan wajib diisi')
      .max(120, 'Judul tayangan maksimal 120 karakter'),
    isi: teksOpsional(1000, 'Isi tayangan'),
    gambarUrl: teksOpsional(500, 'URL poster'),
    lebar: z
      .number()
      .int()
      .positive()
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    tinggi: z
      .number()
      .int()
      .positive()
      .nullable()
      .optional()
      .transform((v) => v ?? null),
    sorot: z.boolean().default(false),
    teksArab: teksOpsional(2000, 'Teks Arab'),
    terjemahan: teksOpsional(2000, 'Terjemahan'),
    rujukan: teksOpsional(120, 'Rujukan'),
    mulaiTanggal: tanggalWajib('Tanggal mulai tayang'),
    selesaiTanggal: tanggalOpsional('Tanggal selesai tayang'),
    aktif: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.jenis === 'teks' && !val.isi) {
      ctx.addIssue({
        code: 'custom',
        path: ['isi'],
        message: 'Isi pengumuman teks wajib diisi',
      })
    }
    if (val.jenis === 'poster' && !val.gambarUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['gambarUrl'],
        message: 'Gambar poster wajib diunggah',
      })
    }
    if ((val.jenis === 'ayat' || val.jenis === 'doa') && !val.teksArab) {
      ctx.addIssue({
        code: 'custom',
        path: ['teksArab'],
        message: 'Teks Arab wajib diisi',
      })
    }
    if ((val.jenis === 'ayat' || val.jenis === 'doa') && !val.terjemahan) {
      ctx.addIssue({
        code: 'custom',
        path: ['terjemahan'],
        message: 'Terjemahan wajib diisi',
      })
    }
    if (val.selesaiTanggal && val.selesaiTanggal < val.mulaiTanggal) {
      ctx.addIssue({
        code: 'custom',
        path: ['selesaiTanggal'],
        message: 'Tanggal selesai tidak boleh sebelum tanggal mulai',
      })
    }
  })

export type InputTayangan = z.input<typeof SkemaTayangan>

export const SkemaUrutanTayangan = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1, 'Daftar urutan tayangan minimal berisi 1 item'),
})

export const SkemaRunningText = z.object({
  runningText: z
    .string({ error: 'Teks berjalan wajib berupa teks' })
    .trim()
    .max(300, 'Teks berjalan maksimal 300 karakter'),
})

export const SkemaQris = z
  .object({
    qrisUrl: teksOpsional(500, 'URL gambar QRIS'),
    qrisPenerima: teksOpsional(120, 'Nama penerima QRIS'),
    qrisAjakan: teksOpsional(160, 'Teks ajakan QRIS'),
    qrisTampil: z.boolean(),
  })
  .superRefine((val, ctx) => {
    if (val.qrisTampil && !val.qrisUrl) {
      ctx.addIssue({
        code: 'custom',
        path: ['qrisUrl'],
        message: 'Unggah gambar QRIS terlebih dahulu sebelum menampilkannya',
      })
    }
    if (val.qrisTampil && !val.qrisPenerima) {
      ctx.addIssue({
        code: 'custom',
        path: ['qrisPenerima'],
        message: 'Nama penerima QRIS wajib diisi sebelum menampilkannya',
      })
    }
  })

export type InputQris = z.input<typeof SkemaQris>

export const SkemaPengumumanDarurat = z.object({
  judul: z
    .string({ error: 'Judul pengumuman darurat wajib diisi' })
    .trim()
    .min(1, 'Judul pengumuman darurat wajib diisi')
    .max(80, 'Judul pengumuman darurat maksimal 80 karakter'),
  isi: z
    .string({ error: 'Isi pengumuman darurat wajib diisi' })
    .trim()
    .min(1, 'Isi pengumuman darurat wajib diisi')
    .max(200, 'Isi pengumuman darurat maksimal 200 karakter'),
  durasiMenit: z.union(
    [z.literal(15), z.literal(60), z.literal(180), z.literal(720)],
    { error: 'Durasi darurat harus 15, 60, 180, atau 720 menit' },
  ),
  gantiAktif: z.boolean().default(false),
})

export type InputPengumumanDarurat = z.input<typeof SkemaPengumumanDarurat>

export const SkemaPengumumanDuka = z.object({
  namaAlmarhum: z
    .string({ error: 'Nama almarhum/almarhumah wajib diisi' })
    .trim()
    .min(1, 'Nama almarhum/almarhumah wajib diisi')
    .max(120, 'Nama almarhum/almarhumah maksimal 120 karakter'),
  keteranganDuka: teksOpsional(120, 'Keterangan duka'),
  isi: z
    .string({ error: 'Isi kabar duka wajib diisi' })
    .trim()
    .min(1, 'Isi kabar duka wajib diisi')
    .max(300, 'Isi kabar duka maksimal 300 karakter'),
  durasiMenit: z
    .number()
    .int('Durasi harus bilangan bulat')
    .min(60, 'Durasi minimal 60 menit')
    .max(4320, 'Durasi maksimal 4320 menit')
    .default(1440),
})

export type InputPengumumanDuka = z.input<typeof SkemaPengumumanDuka>

export const SkemaFotoLatar = z.object({
  fotoLatarUrl: z
    .string()
    .trim()
    .min(1, 'URL foto latar tidak boleh kosong')
    .nullable(),
})

export const SkemaTemaThumbnail = z.object({
  tema: z.enum(NAMA_TEMA, { error: 'Tema tidak valid' }),
  url: z
    .string()
    .trim()
    .min(1, 'URL thumbnail tidak boleh kosong')
    .nullable(),
})
