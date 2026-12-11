import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export type IqamahMenit = Record<
  'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya',
  number
>

export const masjid = pgTable(
  'masjid',
  {
    id: integer('id').primaryKey().default(1),
    nama: text('nama').notNull(),
    alamat: text('alamat').notNull(),
    provinsi: text('provinsi'),
    kabkota: text('kabkota'),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    zonaWaktu: text('zona_waktu').notNull(),
    koreksiHijriah: integer('koreksi_hijriah').notNull().default(0),
    koreksiMenit: jsonb('koreksi_menit')
      .$type<Partial<IqamahMenit>>()
      .notNull()
      .default({}),
    iqamahMenit: jsonb('iqamah_menit')
      .$type<IqamahMenit>()
      .notNull()
      .default({ subuh: 10, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 }),
    durasiSalatMenit: integer('durasi_salat_menit').notNull().default(10),
    durasiJumatMenit: integer('durasi_jumat_menit').notNull().default(45),
    runningText: text('running_text').notNull().default(''),
    tampilkanKasPublik: boolean('tampilkan_kas_publik').notNull().default(true),
    tema: text('tema').notNull().default('zaitun'),
    fotoLatarUrl: text('foto_latar_url'),
    sinkronBerhasilPada: timestamp('sinkron_berhasil_pada', {
      withTimezone: true,
    }),
    sinkronGagalSejak: timestamp('sinkron_gagal_sejak', { withTimezone: true }),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check('masjid_satu_baris', sql`${t.id} = 1`)],
)

export type Masjid = typeof masjid.$inferSelect

export const jadwalSalat = pgTable(
  'jadwal_salat',
  {
    tanggal: date('tanggal', { mode: 'string' }).primaryKey(),
    imsak: text('imsak').notNull(),
    subuh: text('subuh').notNull(),
    terbit: text('terbit').notNull(),
    dhuha: text('dhuha').notNull(),
    dzuhur: text('dzuhur').notNull(),
    ashar: text('ashar').notNull(),
    maghrib: text('maghrib').notNull(),
    isya: text('isya').notNull(),
    sumber: text('sumber').notNull(),
    diambilPada: timestamp('diambil_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check('jadwal_salat_sumber', sql`${t.sumber} in ('kemenag', 'hitung')`),
  ],
)

export const ramadan = pgTable('ramadan', {
  tahunHijriah: integer('tahun_hijriah').primaryKey(),
  mulai: date('mulai', { mode: 'string' }).notNull(),
  selesai: date('selesai', { mode: 'string' }).notNull(),
  perkiraan: boolean('perkiraan').notNull(),
  diambilPada: timestamp('diambil_pada', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
