import { z } from 'zod'
import { NAMA_TEMA } from '#/lib/tv/tema'
import type { NamaTema } from '#/lib/tv/snapshot'

export const DAFTAR_TEMA: readonly NamaTema[] = NAMA_TEMA

export const ZONA_WAKTU = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
] as const

const koreksiAngka = z
  .number({ error: 'Koreksi menit harus berupa angka' })
  .int('Koreksi menit harus bilangan bulat')
  .min(-10, 'Koreksi menit harus antara -10 sampai +10')
  .max(10, 'Koreksi menit harus antara -10 sampai +10')

const iqamahAngka = z
  .number({ error: 'Durasi iqamah harus berupa angka' })
  .int('Durasi iqamah harus bilangan bulat')
  .min(0, 'Durasi iqamah harus antara 0 sampai 60 menit')
  .max(60, 'Durasi iqamah harus antara 0 sampai 60 menit')

export const SkemaJadwalPengaturan = z.object({
  koreksiMenit: z.object({
    imsak: koreksiAngka.optional(),
    subuh: koreksiAngka.optional(),
    terbit: koreksiAngka.optional(),
    dhuha: koreksiAngka.optional(),
    dzuhur: koreksiAngka.optional(),
    ashar: koreksiAngka.optional(),
    maghrib: koreksiAngka.optional(),
    isya: koreksiAngka.optional(),
  }),
  iqamahMenit: z.object({
    subuh: iqamahAngka,
    dzuhur: iqamahAngka,
    ashar: iqamahAngka,
    maghrib: iqamahAngka,
    isya: iqamahAngka,
  }),
  durasiSalatMenit: z
    .number({ error: 'Durasi salat harus berupa angka' })
    .int('Durasi salat harus bilangan bulat')
    .min(5, 'Durasi salat harus antara 5 sampai 30 menit')
    .max(30, 'Durasi salat harus antara 5 sampai 30 menit'),
  durasiJumatMenit: z
    .number({ error: 'Durasi salat Jumat harus berupa angka' })
    .int('Durasi salat Jumat harus bilangan bulat')
    .min(20, 'Durasi salat Jumat harus antara 20 sampai 90 menit')
    .max(90, 'Durasi salat Jumat harus antara 20 sampai 90 menit'),
  koreksiHijriah: z
    .number({ error: 'Koreksi Hijriah harus berupa angka' })
    .int('Koreksi Hijriah harus bilangan bulat')
    .min(-2, 'Koreksi Hijriah harus antara -2 sampai +2 hari')
    .max(2, 'Koreksi Hijriah harus antara -2 sampai +2 hari'),
  ramadanSelisihHari: z
    .number({ error: 'Selisih awal Ramadan harus berupa angka' })
    .int('Selisih awal Ramadan harus bilangan bulat')
    .min(-3, 'Selisih awal Ramadan harus antara -3 sampai +3 hari')
    .max(3, 'Selisih awal Ramadan harus antara -3 sampai +3 hari'),
})

export type InputJadwalPengaturan = z.infer<typeof SkemaJadwalPengaturan>

export const SkemaProfilMasjid = z.object({
  nama: z.string().trim().min(1, 'Nama masjid wajib diisi'),
  alamat: z.string().trim().min(1, 'Alamat masjid wajib diisi'),
  provinsi: z
    .string()
    .nullable()
    .transform((s) => s?.trim() || null),
  kabkota: z
    .string()
    .nullable()
    .transform((s) => s?.trim() || null),
  lat: z
    .number({ error: 'Lintang harus berupa angka' })
    .finite('Lintang tidak valid')
    .min(-90, 'Lintang harus antara -90 sampai 90')
    .max(90, 'Lintang harus antara -90 sampai 90'),
  lng: z
    .number({ error: 'Bujur harus berupa angka' })
    .finite('Bujur tidak valid')
    .min(-180, 'Bujur harus antara -180 sampai 180')
    .max(180, 'Bujur harus antara -180 sampai 180'),
  zonaWaktu: z.enum(ZONA_WAKTU, { error: 'Zona waktu tidak valid' }),
})

export type InputProfilMasjid = z.input<typeof SkemaProfilMasjid>

export const SkemaTema = z.object({
  tema: z.enum(NAMA_TEMA, {
    error: 'Tema tidak valid',
  }),
})

export const BUNYI_PENGINGAT = ['mati', 'bip', 'nada'] as const

export const WAKTU_TARHIM_OPSI = [
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
] as const

export const SkemaPengaturanSuara = z.object({
  bunyiPengingat: z.enum(BUNYI_PENGINGAT, {
    error: 'Pilihan bunyi pengingat tidak valid',
  }),
  suaraPengumuman: z.boolean(),
  tampilkanTerjemahanMurottal: z.boolean().optional(),
  murottalPutarKarousel: z.boolean().optional(),
  audioTarhimUrl: z.string().trim().max(500).nullable().optional(),
  audioTarhimMenitSebelum: z
    .number()
    .int('Menit sebelum adzan harus bilangan bulat')
    .min(1, 'Menit sebelum adzan minimal 1 menit')
    .max(30, 'Menit sebelum adzan maksimal 30 menit')
    .optional(),
  audioTarhimWaktu: z.array(z.enum(WAKTU_TARHIM_OPSI)).optional(),
})

export type InputPengaturanSuara = z.infer<typeof SkemaPengaturanSuara>

export const KECEPATAN_TICKER = ['lambat', 'sedang', 'cepat'] as const
export type KecepatanTicker = (typeof KECEPATAN_TICKER)[number]

export const SkemaKecepatanTicker = z.object({
  kecepatanTicker: z.enum(KECEPATAN_TICKER, {
    error: 'Pilihan kecepatan teks berjalan tidak valid',
  }),
})

export type InputKecepatanTicker = z.infer<typeof SkemaKecepatanTicker>

export const SkemaTampilkanKas = z.object({
  tampilkan: z.boolean({
    error: 'Status tampilkan kas publik tidak valid',
  }),
  sorotTv: z.boolean().optional(),
})

export type InputTampilkanKas = z.infer<typeof SkemaTampilkanKas>
