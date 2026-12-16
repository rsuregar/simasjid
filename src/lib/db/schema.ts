import { sql } from 'drizzle-orm'
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth-schema'
import type { ItemPlaylist } from '#/lib/siaran/playlist'
import type { IqamahMenit, KoreksiMenit } from '#/lib/jadwal/types'
import type { InfoPerangkatTv, StatusTerakhirTv } from '#/lib/remote/types'

export const masjid = pgTable(
  'masjid',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique().default('masjid-utama'),
    ownerId: text('owner_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    nama: text('nama').notNull(),
    alamat: text('alamat').notNull(),
    provinsi: text('provinsi'),
    kabkota: text('kabkota'),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    zonaWaktu: text('zona_waktu').notNull(),
    koreksiHijriah: integer('koreksi_hijriah').notNull().default(0),
    koreksiMenit: jsonb('koreksi_menit')
      .$type<KoreksiMenit>()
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
    tampilkanKasSorotan: boolean('tampilkan_kas_sorotan')
      .notNull()
      .default(false),
    tampilkanTerjemahanMurottal: boolean('tampilkan_terjemahan_murottal')
      .notNull()
      .default(false),
    murottalPutarKarousel: boolean('murottal_putar_karousel')
      .notNull()
      .default(true),
    tema: text('tema').notNull().default('zaitun'),
    fotoLatarUrl: text('foto_latar_url'),
    qrisUrl: text('qris_url'),
    qrisPenerima: text('qris_penerima'),
    qrisAjakan: text('qris_ajakan'),
    qrisTampil: boolean('qris_tampil').notNull().default(false),
    qrisDiperbaruiPada: timestamp('qris_diperbarui_pada', {
      withTimezone: true,
    }),
    qrisDiperbaruiOleh: text('qris_diperbarui_oleh'),
    temaThumbnails: jsonb('tema_thumbnails')
      .$type<Partial<Record<string, string>>>()
      .notNull()
      .default({}),
    sinkronBerhasilPada: timestamp('sinkron_berhasil_pada', {
      withTimezone: true,
    }),
    sinkronGagalSejak: timestamp('sinkron_gagal_sejak', { withTimezone: true }),
    bunyiPengingat: text('bunyi_pengingat').notNull().default('mati'),
    suaraPengumuman: boolean('suara_pengumuman').notNull().default(false),
    kecepatanTicker: text('kecepatan_ticker').notNull().default('sedang'),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('masjid_owner_id_idx').on(t.ownerId),
    check(
      'masjid_bunyi_pengingat_check',
      sql`${t.bunyiPengingat} in ('mati', 'bip', 'nada')`,
    ),
    check(
      'masjid_kecepatan_ticker_check',
      sql`${t.kecepatanTicker} in ('lambat', 'sedang', 'cepat')`,
    ),
  ],
)

export type Masjid = typeof masjid.$inferSelect

export const penggunaMasjid = pgTable(
  'pengguna_masjid',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    masjidId: integer('masjid_id')
      .notNull()
      .references(() => masjid.id, { onDelete: 'cascade' }),
    peran: text('peran').array().notNull().default([]),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('pengguna_masjid_unik').on(t.userId, t.masjidId),
    index('pengguna_masjid_masjid_idx').on(t.masjidId),
  ],
)

export type PenggunaMasjid = typeof penggunaMasjid.$inferSelect

export const jadwalSalat = pgTable(
  'jadwal_salat',
  {
    masjidId: integer('masjid_id').notNull().default(1),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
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
    primaryKey({ name: 'jadwal_salat_pkey', columns: [t.masjidId, t.tanggal] }),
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

export const petugasJumat = pgTable(
  'petugas_jumat',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    khatib: text('khatib').notNull(),
    imam: text('imam').notNull(),
    muadzin: text('muadzin'),
    tema: text('tema'),
    diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('petugas_jumat_masjid_tanggal_unik').on(t.masjidId, t.tanggal),
  ],
)

export type PetugasJumat = typeof petugasJumat.$inferSelect

export const agenda = pgTable(
  'agenda',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    judul: text('judul').notNull(),
    mulai: timestamp('mulai', { withTimezone: true }).notNull(),
    selesai: timestamp('selesai', { withTimezone: true }),
    pemateri: text('pemateri'),
    tempat: text('tempat'),
    catatan: text('catatan'),
    tayangDiTv: boolean('tayang_di_tv').notNull().default(true),
    berulang: text('berulang').notNull().default('tidak'),
    berulangSampai: date('berulang_sampai', { mode: 'string' }),
    dihapusPada: timestamp('dihapus_pada', { withTimezone: true }),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('agenda_masjid_idx').on(t.masjidId),
    check('agenda_berulang_check', sql`${t.berulang} in ('tidak', 'mingguan')`),
  ],
)

export type Agenda = typeof agenda.$inferSelect

export const tayangan = pgTable(
  'tayangan',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    jenis: text('jenis').notNull(),
    judul: text('judul').notNull(),
    isi: text('isi'),
    gambarUrl: text('gambar_url'),
    lebar: integer('lebar'),
    tinggi: integer('tinggi'),
    sorot: boolean('sorot').notNull().default(false),
    teksArab: text('teks_arab'),
    terjemahan: text('terjemahan'),
    rujukan: text('rujukan'),
    mulaiTanggal: date('mulai_tanggal', { mode: 'string' }).notNull(),
    selesaiTanggal: date('selesai_tanggal', { mode: 'string' }),
    urutan: integer('urutan').notNull().default(0),
    aktif: boolean('aktif').notNull().default(true),
    dihapusPada: timestamp('dihapus_pada', { withTimezone: true }),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('tayangan_masjid_idx').on(t.masjidId),
    check(
      'tayangan_jenis_check',
      sql`${t.jenis} in ('teks', 'poster', 'ayat', 'doa')`,
    ),
  ],
)

export type Tayangan = typeof tayangan.$inferSelect

export const pengumuman = pgTable(
  'pengumuman',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    jenis: text('jenis').notNull(),
    judul: text('judul').notNull(),
    isi: text('isi').notNull(),
    namaAlmarhum: text('nama_almarhum'),
    keteranganDuka: text('keterangan_duka'),
    mulai: timestamp('mulai', { withTimezone: true }).notNull().defaultNow(),
    selesai: timestamp('selesai', { withTimezone: true }).notNull(),
    dibuatOleh: text('dibuat_oleh'),
    dihentikanPada: timestamp('dihentikan_pada', { withTimezone: true }),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('pengumuman_masjid_idx').on(t.masjidId),
    check('pengumuman_jenis_check', sql`${t.jenis} in ('darurat', 'duka')`),
  ],
)

export type Pengumuman = typeof pengumuman.$inferSelect

export const auditQris = pgTable('audit_qris', {
  id: serial('id').primaryKey(),
  masjidId: integer('masjid_id').notNull().default(1),
  qrisUrl: text('qris_url'),
  qrisPenerima: text('qris_penerima'),
  qrisAjakan: text('qris_ajakan'),
  qrisTampil: boolean('qris_tampil').notNull(),
  olehUserId: text('oleh_user_id'),
  olehNama: text('oleh_nama'),
  waktu: timestamp('waktu', { withTimezone: true }).notNull().defaultNow(),
})

export type AuditQris = typeof auditQris.$inferSelect

export const siaran = pgTable(
  'siaran',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    jenis: text('jenis').notNull(),
    judul: text('judul').notNull(),
    pemateri: text('pemateri'),
    videoId: text('video_id'),
    url: text('url'),
    isSiaranLangsung: boolean('is_siaran_langsung').notNull().default(false),
    qari: text('qari'),
    qariNama: text('qari_nama'),
    suratNomor: integer('surat_nomor'),
    suratNama: text('surat_nama'),
    mulai: timestamp('mulai', { withTimezone: true }).notNull(),
    selesai: timestamp('selesai', { withTimezone: true }).notNull(),
    berulang: text('berulang').notNull().default('tidak'),
    berulangSampai: date('berulang_sampai', { mode: 'string' }),
    daftar: jsonb('daftar').$type<ItemPlaylist[]>().notNull().default([]),
    aktif: boolean('aktif').notNull().default(true),
    dihapusPada: timestamp('dihapus_pada', { withTimezone: true }),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('siaran_masjid_idx').on(t.masjidId),
    check('siaran_jenis_check', sql`${t.jenis} in ('youtube', 'murottal')`),
    check(
      'siaran_berulang_check',
      sql`${t.berulang} in ('tidak', 'harian', 'mingguan')`,
    ),
  ],
)

export type Siaran = typeof siaran.$inferSelect

export const kasPos = pgTable(
  'kas_pos',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    nama: text('nama').notNull(),
    saldoAwal: bigint('saldo_awal', { mode: 'number' }).notNull().default(0),
    saldoAwalTanggal: date('saldo_awal_tanggal', { mode: 'string' }),
    urutan: integer('urutan').notNull().default(0),
    aktif: boolean('aktif').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('kas_pos_masjid_idx').on(t.masjidId)],
)

export type KasPos = typeof kasPos.$inferSelect

export const kasKategori = pgTable(
  'kas_kategori',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    nama: text('nama').notNull(),
    jenis: text('jenis').notNull(),
    kode: text('kode'),
    aktif: boolean('aktif').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check('kas_kategori_jenis_check', sql`${t.jenis} in ('masuk', 'keluar')`),
    uniqueIndex('kas_kategori_masjid_nama_jenis_unik').on(
      t.masjidId,
      t.nama,
      t.jenis,
    ),
    uniqueIndex('kas_kategori_masjid_kode_unik').on(t.masjidId, t.kode),
  ],
)

export type KasKategori = typeof kasKategori.$inferSelect

export const kasTransaksi = pgTable(
  'kas_transaksi',
  {
    id: uuid('id').primaryKey(),
    masjidId: integer('masjid_id').notNull().default(1),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    jenis: text('jenis').notNull(),
    jumlah: bigint('jumlah', { mode: 'number' }).notNull(),
    posId: integer('pos_id')
      .notNull()
      .references(() => kasPos.id),
    posTujuanId: integer('pos_tujuan_id').references(() => kasPos.id),
    kategoriId: integer('kategori_id').references(() => kasKategori.id),
    keterangan: text('keterangan'),
    dibuatOleh: text('dibuat_oleh').notNull(),
    dibuatOlehNama: text('dibuat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    dibatalkanPada: timestamp('dibatalkan_pada', { withTimezone: true }),
    dibatalkanOleh: text('dibatalkan_oleh'),
    dibatalkanOlehNama: text('dibatalkan_oleh_nama'),
    alasanBatal: text('alasan_batal'),
  },
  (t) => [
    index('kas_transaksi_masjid_tanggal_idx').on(t.masjidId, t.tanggal),
    check(
      'kas_transaksi_jenis_check',
      sql`${t.jenis} in ('masuk', 'keluar', 'pindah')`,
    ),
    check('kas_transaksi_jumlah_check', sql`${t.jumlah} > 0`),
    check(
      'kas_transaksi_bentuk_check',
      sql`(${t.jenis} = 'pindah' and ${t.posTujuanId} is not null and ${t.posTujuanId} <> ${t.posId} and ${t.kategoriId} is null) or (${t.jenis} in ('masuk', 'keluar') and ${t.kategoriId} is not null and ${t.posTujuanId} is null)`,
    ),
    check(
      'kas_transaksi_batal_check',
      sql`(${t.dibatalkanPada} is null and ${t.dibatalkanOleh} is null and ${t.dibatalkanOlehNama} is null and ${t.alasanBatal} is null) or (${t.dibatalkanPada} is not null and ${t.dibatalkanOleh} is not null and ${t.dibatalkanOlehNama} is not null and ${t.alasanBatal} is not null)`,
    ),
  ],
)

export type KasTransaksi = typeof kasTransaksi.$inferSelect

export const auditKasPos = pgTable('audit_kas_pos', {
  id: serial('id').primaryKey(),
  masjidId: integer('masjid_id').notNull().default(1),
  posId: integer('pos_id').notNull(),
  saldoAwalLama: bigint('saldo_awal_lama', { mode: 'number' }),
  saldoAwalBaru: bigint('saldo_awal_baru', { mode: 'number' }).notNull(),
  tanggalLama: date('tanggal_lama', { mode: 'string' }),
  tanggalBaru: date('tanggal_baru', { mode: 'string' }),
  olehUserId: text('oleh_user_id'),
  olehNama: text('oleh_nama'),
  waktu: timestamp('waktu', { withTimezone: true }).notNull().defaultNow(),
})

export const tvPerangkat = pgTable(
  'tv_perangkat',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    masjidId: integer('masjid_id').notNull().default(1),
    nama: text('nama').notNull(),
    tokenHash: text('token_hash').notNull().unique(),
    lanSecretEnc: text('lan_secret_enc'),
    versiPerintah: bigint('versi_perintah', { mode: 'number' })
      .notNull()
      .default(0),
    sesiAktifSampai: timestamp('sesi_aktif_sampai', { withTimezone: true }),
    versiApp: text('versi_app'),
    statusTerakhir: jsonb('status_terakhir')
      .$type<StatusTerakhirTv>()
      .notNull()
      .default({}),
    terakhirTerlihat: timestamp('terakhir_terlihat', { withTimezone: true }),
    dibuatOleh: text('dibuat_oleh').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    dicabutPada: timestamp('dicabut_pada', { withTimezone: true }),
  },
  (t) => [index('tv_perangkat_masjid_idx').on(t.masjidId)],
)

export type TvPerangkat = typeof tvPerangkat.$inferSelect

export const tvPairing = pgTable('tv_pairing', {
  kode: text('kode').primaryKey(),
  masjidId: integer('masjid_id'),
  secretPollingHash: text('secret_polling_hash').notNull(),
  infoPerangkat: jsonb('info_perangkat')
    .$type<InfoPerangkatTv>()
    .notNull()
    .default({}),
  kadaluwarsaPada: timestamp('kadaluwarsa_pada', {
    withTimezone: true,
  }).notNull(),
  dikonfirmasiOleh: text('dikonfirmasi_oleh'),
  perangkatId: uuid('perangkat_id').references(() => tvPerangkat.id),
  tokenSiapAmbilEnc: text('token_siap_ambil_enc'),
  dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export type TvPairing = typeof tvPairing.$inferSelect

export const tvPerintah = pgTable(
  'tv_perintah',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    perangkatId: uuid('perangkat_id')
      .notNull()
      .references(() => tvPerangkat.id),
    jenis: text('jenis').notNull(),
    payload: jsonb('payload')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    dibuatOleh: text('dibuat_oleh').notNull(),
    dibuatOlehNama: text('dibuat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    kadaluwarsaPada: timestamp('kadaluwarsa_pada', {
      withTimezone: true,
    }).notNull(),
    status: text('status').notNull().default('menunggu'),
    dieksekusiPada: timestamp('dieksekusi_pada', { withTimezone: true }),
    catatan: text('catatan'),
  },
  (t) => [
    index('tv_perintah_perangkat_id_idx').on(t.perangkatId, t.id),
    check(
      'tv_perintah_jenis_check',
      sql`${t.jenis} in ('putar_jeda', 'berikutnya', 'sebelumnya', 'lompat_surat', 'bisu', 'atur_volume', 'segarkan_snapshot', 'muat_ulang', 'cek_update')`,
    ),
    check(
      'tv_perintah_status_check',
      sql`${t.status} in ('menunggu', 'dieksekusi', 'ditolak_salat', 'kedaluwarsa', 'gagal')`,
    ),
  ],
)

export type TvPerintah = typeof tvPerintah.$inferSelect

export const inventarisBarang = pgTable(
  'inventaris_barang',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    kode: text('kode').notNull(),
    nama: text('nama').notNull(),
    kategori: text('kategori').notNull().default('lainnya'),
    jumlah: integer('jumlah').notNull().default(1),
    satuan: text('satuan').notNull().default('unit'),
    kondisi: text('kondisi').notNull().default('baik'),
    lokasi: text('lokasi').notNull().default(''),
    sumber: text('sumber').notNull().default('kas'),
    tanggalPerolehan: date('tanggal_perolehan', { mode: 'string' }),
    nilaiEstimasi: bigint('nilai_estimasi', { mode: 'number' }),
    fotoUrl: text('foto_url'),
    catatan: text('catatan'),
    dibuatOleh: text('dibuat_oleh').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    diarsipkanPada: timestamp('diarsipkan_pada', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('inventaris_barang_masjid_kode_unik').on(t.masjidId, t.kode),
    index('inventaris_barang_masjid_idx').on(t.masjidId, t.diarsipkanPada),
    check('inventaris_barang_jumlah_check', sql`${t.jumlah} >= 1`),
    check(
      'inventaris_barang_kategori_check',
      sql`${t.kategori} in ('elektronik', 'pendingin', 'karpet_ibadah', 'jenazah', 'mushaf_buku', 'kebersihan', 'perabot', 'lainnya')`,
    ),
    check(
      'inventaris_barang_kondisi_check',
      sql`${t.kondisi} in ('baik', 'perlu_perbaikan', 'rusak', 'hilang')`,
    ),
    check(
      'inventaris_barang_sumber_check',
      sql`${t.sumber} in ('kas', 'wakaf', 'hibah', 'lainnya')`,
    ),
  ],
)

export type InventarisBarang = typeof inventarisBarang.$inferSelect

export const inventarisPeminjaman = pgTable(
  'inventaris_peminjaman',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    barangId: integer('barang_id')
      .notNull()
      .references(() => inventarisBarang.id, { onDelete: 'cascade' }),
    peminjamNama: text('peminjam_nama').notNull(),
    peminjamKontak: text('peminjam_kontak'),
    jumlah: integer('jumlah').notNull().default(1),
    tanggalPinjam: date('tanggal_pinjam', { mode: 'string' }).notNull(),
    jatuhTempoKembali: date('jatuh_tempo_kembali', { mode: 'string' }),
    keperluan: text('keperluan'),
    status: text('status').notNull().default('dipinjam'),
    dikembalikanPada: timestamp('dikembalikan_pada', { withTimezone: true }),
    kondisiKembali: text('kondisi_kembali'),
    catatanKembali: text('catatan_kembali'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('inventaris_peminjaman_masjid_status_idx').on(
      t.masjidId,
      t.status,
      t.jatuhTempoKembali,
    ),
    index('inventaris_peminjaman_barang_idx').on(t.barangId, t.status),
    check('inventaris_peminjaman_jumlah_check', sql`${t.jumlah} >= 1`),
    check(
      'inventaris_peminjaman_status_check',
      sql`${t.status} in ('dipinjam', 'kembali', 'batal')`,
    ),
    check(
      'inventaris_peminjaman_kondisi_kembali_check',
      sql`${t.kondisiKembali} is null or ${t.kondisiKembali} in ('baik', 'perlu_perbaikan', 'rusak', 'hilang')`,
    ),
  ],
)

export type InventarisPeminjaman = typeof inventarisPeminjaman.$inferSelect

export const inventarisPerawatan = pgTable(
  'inventaris_perawatan',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    barangId: integer('barang_id')
      .notNull()
      .references(() => inventarisBarang.id, { onDelete: 'cascade' }),
    judul: text('judul').notNull(),
    tanggalServis: date('tanggal_servis', { mode: 'string' }).notNull(),
    jadwalBerikutnya: date('jadwal_berikutnya', { mode: 'string' }),
    biaya: bigint('biaya', { mode: 'number' }),
    pelaksana: text('pelaksana'),
    catatan: text('catatan'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('inventaris_perawatan_masjid_jadwal_idx').on(
      t.masjidId,
      t.jadwalBerikutnya,
    ),
    index('inventaris_perawatan_barang_idx').on(t.barangId, t.tanggalServis),
    check(
      'inventaris_perawatan_biaya_check',
      sql`${t.biaya} is null or ${t.biaya} >= 0`,
    ),
  ],
)

export type InventarisPerawatan = typeof inventarisPerawatan.$inferSelect

export * from './auth-schema'
