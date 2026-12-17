import { z } from 'zod'
import { DAFTAR_JENIS_PERINTAH_TV, TEMA_TV_CEPAT } from './types'

const teksOpsional = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))

export const SkemaInfoPerangkat = z
  .object({
    model: teksOpsional(100),
    osVersi: teksOpsional(60),
    versiApp: teksOpsional(40),
    platform: z
      .enum(['android-tv', 'android', 'web'])
      .nullable()
      .optional()
      .transform((v) => v ?? null),
  })
  .optional()
  .default({ model: null, osVersi: null, versiApp: null, platform: null })

export const SkemaMulaiPairing = z.object({
  infoPerangkat: SkemaInfoPerangkat,
})

export const SkemaPasangkanPerangkat = z.object({
  kode: z
    .string({ error: 'Kode pairing wajib diisi' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, 'Kode pairing harus 6 karakter huruf/angka'),
  nama: z
    .string({ error: 'Nama perangkat TV wajib diisi' })
    .trim()
    .min(1, 'Nama perangkat TV wajib diisi')
    .max(60, 'Nama perangkat TV maksimal 60 karakter'),
})

export const SkemaUbahPerangkat = z.object({
  nama: z
    .string({ error: 'Nama perangkat TV wajib diisi' })
    .trim()
    .min(1, 'Nama perangkat TV wajib diisi')
    .max(60, 'Nama perangkat TV maksimal 60 karakter'),
})

export const SkemaUuidPerangkat = z.uuid('ID perangkat TV tidak valid')

export const SkemaSesiRemote = z.object({
  perangkatId: SkemaUuidPerangkat,
})

export const SkemaKirimPerintah = z
  .object({
    perangkatId: SkemaUuidPerangkat,
    jenis: z.enum(DAFTAR_JENIS_PERINTAH_TV, {
      error: 'Jenis perintah TV tidak dikenali',
    }),
    payload: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .superRefine((val, ctx) => {
    if (val.jenis === 'lompat_surat') {
      const indeks = val.payload.indeks
      if (
        typeof indeks !== 'number' ||
        !Number.isInteger(indeks) ||
        indeks < 0 ||
        indeks > 29
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['payload', 'indeks'],
          message: 'Indeks surat harus bilangan bulat antara 0 hingga 29',
        })
      }
    }
    if (val.jenis === 'atur_volume') {
      const volume = val.payload.volume
      if (
        typeof volume !== 'number' ||
        !Number.isInteger(volume) ||
        volume < 0 ||
        volume > 100
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['payload', 'volume'],
          message: 'Volume TV harus bilangan bulat antara 0 hingga 100',
        })
      }
    }
    if (
      val.jenis === 'bisu' &&
      val.payload.bisu !== undefined &&
      typeof val.payload.bisu !== 'boolean'
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['payload', 'bisu'],
        message: 'Parameter bisu harus bernilai boolean',
      })
    }
    if (val.jenis === 'ganti_tema') {
      const tema = val.payload.tema
      if (
        typeof tema !== 'string' ||
        !(TEMA_TV_CEPAT as readonly string[]).includes(tema)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['payload', 'tema'],
          message:
            'Tema TV harus salah satu dari zaitun, kobalt, pualam, bata, atau arang',
        })
      }
    }
  })

export const SkemaStatusTerakhirTv = z
  .object({
    modeLayar: teksOpsional(40),
    statusMurottal: z
      .enum(['memutar', 'jeda', 'terblokir', 'mati'])
      .nullable()
      .optional(),
    suratNomor: z.number().int().min(1).max(114).nullable().optional(),
    suratNama: teksOpsional(80),
    qariNama: teksOpsional(100),
    indeksPlaylist: z.number().int().min(0).max(29).nullable().optional(),
    jumlahPlaylist: z.number().int().min(0).max(30).nullable().optional(),
    posisiDetik: z.number().min(0).max(86400).nullable().optional(),
    durasiDetik: z.number().min(0).max(86400).nullable().optional(),
    volume: z.number().int().min(0).max(100).nullable().optional(),
    bisu: z.boolean().nullable().optional(),
    backendPenyimpanan: z
      .enum(['sqlite-android', 'indexeddb'])
      .nullable()
      .optional(),
    audioOfflineJumlah: z.number().int().min(0).max(500).nullable().optional(),
    audioOfflineMb: z.number().min(0).max(10000).nullable().optional(),
    bebasDiskMb: z.number().min(0).max(1000000).nullable().optional(),
    sumberJadwal: z.enum(['kemenag', 'hitung']).nullable().optional(),
  })
  .optional()

export const SkemaAckTv = z.object({
  perintahId: z.number().int().positive().optional(),
  status: z.enum(['dieksekusi', 'ditolak_salat', 'gagal']).optional(),
  catatan: teksOpsional(200),
  versiApp: teksOpsional(40),
  statusTerakhir: SkemaStatusTerakhirTv,
})
