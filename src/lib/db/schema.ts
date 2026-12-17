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
    ramadanSelisihHari: integer('ramadan_selisih_hari').notNull().default(0),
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
    tampilkanPetugasHarianTv: boolean('tampilkan_petugas_harian_tv')
      .notNull()
      .default(false),
    tampilkanWakafPublik: boolean('tampilkan_wakaf_publik')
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
    audioTarhimUrl: text('audio_tarhim_url'),
    audioTarhimMenitSebelum: integer('audio_tarhim_menit_sebelum')
      .notNull()
      .default(10),
    audioTarhimWaktu: jsonb('audio_tarhim_waktu')
      .$type<string[]>()
      .notNull()
      .default(['subuh', 'maghrib']),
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
      sql`${t.jenis} in ('putar_jeda', 'berikutnya', 'sebelumnya', 'lompat_surat', 'bisu', 'atur_volume', 'segarkan_snapshot', 'muat_ulang', 'cek_update', 'ganti_tema')`,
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

export const zakatPeriode = pgTable(
  'zakat_periode',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    tahunHijriah: text('tahun_hijriah').notNull(),
    standarBerasGram: integer('standar_beras_gram').notNull().default(2500),
    standarUangRp: bigint('standar_uang_rp', { mode: 'number' })
      .notNull()
      .default(45000),
    aktif: boolean('aktif').notNull().default(true),
    tampilDiTv: boolean('tampil_di_tv').notNull().default(false),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('zakat_periode_masjid_idx').on(t.masjidId, t.aktif),
    check('zakat_periode_beras_check', sql`${t.standarBerasGram} >= 1000`),
    check('zakat_periode_uang_check', sql`${t.standarUangRp} >= 0`),
  ],
)

export type ZakatPeriode = typeof zakatPeriode.$inferSelect

export const zakatTerima = pgTable(
  'zakat_terima',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    periodeId: integer('periode_id')
      .notNull()
      .references(() => zakatPeriode.id, { onDelete: 'cascade' }),
    jenis: text('jenis').notNull().default('fitrah'),
    bentuk: text('bentuk').notNull().default('beras'),
    namaMuzakki: text('nama_muzakki').notNull(),
    jumlahJiwa: integer('jumlah_jiwa').notNull().default(1),
    beratBerasGram: integer('berat_beras_gram').notNull().default(0),
    nominalRp: bigint('nominal_rp', { mode: 'number' }).notNull().default(0),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    catatan: text('catatan'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    dibatalkanPada: timestamp('dibatalkan_pada', { withTimezone: true }),
    dibatalkanOleh: text('dibatalkan_oleh'),
    alasanBatal: text('alasan_batal'),
  },
  (t) => [
    index('zakat_terima_periode_idx').on(t.masjidId, t.periodeId),
    check(
      'zakat_terima_jenis_check',
      sql`${t.jenis} in ('fitrah', 'mal', 'fidyah', 'infak_ramadan')`,
    ),
    check('zakat_terima_bentuk_check', sql`${t.bentuk} in ('beras', 'uang')`),
    check('zakat_terima_jiwa_check', sql`${t.jumlahJiwa} >= 1`),
    check('zakat_terima_beras_check', sql`${t.beratBerasGram} >= 0`),
    check('zakat_terima_nominal_check', sql`${t.nominalRp} >= 0`),
  ],
)

export type ZakatTerima = typeof zakatTerima.$inferSelect

export const zakatSalur = pgTable(
  'zakat_salur',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    periodeId: integer('periode_id')
      .notNull()
      .references(() => zakatPeriode.id, { onDelete: 'cascade' }),
    namaMustahik: text('nama_mustahik').notNull(),
    asnaf: text('asnaf').notNull().default('fakir'),
    beratBerasGram: integer('berat_beras_gram').notNull().default(0),
    nominalRp: bigint('nominal_rp', { mode: 'number' }).notNull().default(0),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    status: text('status').notNull().default('tersalurkan'),
    catatan: text('catatan'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    dibatalkanPada: timestamp('dibatalkan_pada', { withTimezone: true }),
    alasanBatal: text('alasan_batal'),
  },
  (t) => [
    index('zakat_salur_periode_idx').on(t.masjidId, t.periodeId),
    check(
      'zakat_salur_asnaf_check',
      sql`${t.asnaf} in ('fakir', 'miskin', 'amil', 'muallaf', 'riqab', 'gharimin', 'fisabilillah', 'ibnu_sabil')`,
    ),
    check(
      'zakat_salur_status_check',
      sql`${t.status} in ('terjadwal', 'tersalurkan', 'batal')`,
    ),
    check('zakat_salur_beras_check', sql`${t.beratBerasGram} >= 0`),
    check('zakat_salur_nominal_check', sql`${t.nominalRp} >= 0`),
  ],
)

export type ZakatSalur = typeof zakatSalur.$inferSelect

export const kurbanPeriode = pgTable(
  'kurban_periode',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    tahunHijriah: text('tahun_hijriah').notNull(),
    hargaPatunganSapiRp: bigint('harga_patungan_sapi_rp', { mode: 'number' })
      .notNull()
      .default(3000000),
    hargaKambingRp: bigint('harga_kambing_rp', { mode: 'number' })
      .notNull()
      .default(3000000),
    aktif: boolean('aktif').notNull().default(true),
    tampilDiTv: boolean('tampil_di_tv').notNull().default(false),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index('kurban_periode_masjid_idx').on(t.masjidId, t.aktif)],
)

export type KurbanPeriode = typeof kurbanPeriode.$inferSelect

export const kurbanHewan = pgTable(
  'kurban_hewan',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    periodeId: integer('periode_id')
      .notNull()
      .references(() => kurbanPeriode.id, { onDelete: 'cascade' }),
    kode: text('kode').notNull(),
    jenis: text('jenis').notNull().default('sapi'),
    kapasitasPeserta: integer('kapasitas_peserta').notNull().default(7),
    hargaEstimasiRp: bigint('harga_estimasi_rp', { mode: 'number' }),
    status: text('status').notNull().default('terbuka'),
    catatan: text('catatan'),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('kurban_hewan_periode_kode_unik').on(t.periodeId, t.kode),
    index('kurban_hewan_periode_idx').on(t.masjidId, t.periodeId),
    check(
      'kurban_hewan_jenis_check',
      sql`${t.jenis} in ('sapi', 'kerbau', 'kambing', 'domba')`,
    ),
    check(
      'kurban_hewan_kapasitas_check',
      sql`${t.kapasitasPeserta} between 1 and 7`,
    ),
    check(
      'kurban_hewan_status_check',
      sql`${t.status} in ('terbuka', 'penuh', 'disembelih', 'selesai')`,
    ),
  ],
)

export type KurbanHewan = typeof kurbanHewan.$inferSelect

export const kurbanPeserta = pgTable(
  'kurban_peserta',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    periodeId: integer('periode_id')
      .notNull()
      .references(() => kurbanPeriode.id, { onDelete: 'cascade' }),
    hewanId: integer('hewan_id')
      .notNull()
      .references(() => kurbanHewan.id, { onDelete: 'cascade' }),
    namaPeserta: text('nama_peserta').notNull(),
    atasNama: text('atas_nama'),
    kontak: text('kontak'),
    nominalRp: bigint('nominal_rp', { mode: 'number' }).notNull().default(0),
    statusBayar: text('status_bayar').notNull().default('belum_lunas'),
    tanggalDaftar: date('tanggal_daftar', { mode: 'string' }).notNull(),
    lunasPada: timestamp('lunas_pada', { withTimezone: true }),
    catatan: text('catatan'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    dibatalkanPada: timestamp('dibatalkan_pada', { withTimezone: true }),
    alasanBatal: text('alasan_batal'),
  },
  (t) => [
    index('kurban_peserta_hewan_idx').on(t.masjidId, t.hewanId, t.statusBayar),
    check(
      'kurban_peserta_status_check',
      sql`${t.statusBayar} in ('belum_lunas', 'lunas', 'batal')`,
    ),
    check('kurban_peserta_nominal_check', sql`${t.nominalRp} >= 0`),
  ],
)

export type KurbanPeserta = typeof kurbanPeserta.$inferSelect

export const kurbanDistribusi = pgTable(
  'kurban_distribusi',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    periodeId: integer('periode_id')
      .notNull()
      .references(() => kurbanPeriode.id, { onDelete: 'cascade' }),
    kelompokPenerima: text('kelompok_penerima').notNull(),
    jumlahPaket: integer('jumlah_paket').notNull().default(1),
    estimasiGramPerPaket: integer('estimasi_gram_per_paket')
      .notNull()
      .default(1000),
    status: text('status').notNull().default('terjadwal'),
    catatan: text('catatan'),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('kurban_distribusi_periode_idx').on(t.masjidId, t.periodeId),
    check('kurban_distribusi_paket_check', sql`${t.jumlahPaket} >= 1`),
    check(
      'kurban_distribusi_status_check',
      sql`${t.status} in ('terjadwal', 'terkirim')`,
    ),
  ],
)

export type KurbanDistribusi = typeof kurbanDistribusi.$inferSelect

export const petugasHarianPola = pgTable(
  'petugas_harian_pola',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    hari: integer('hari').notNull(),
    waktu: text('waktu').notNull(),
    imam: text('imam'),
    muadzin: text('muadzin'),
    diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('petugas_harian_pola_masjid_hari_waktu_idx').on(
      t.masjidId,
      t.hari,
      t.waktu,
    ),
    check(
      'petugas_harian_pola_hari_check',
      sql`${t.hari} >= 0 and ${t.hari} <= 6`,
    ),
    check(
      'petugas_harian_pola_waktu_check',
      sql`${t.waktu} in ('subuh', 'dzuhur', 'ashar', 'maghrib', 'isya')`,
    ),
  ],
)

export type PetugasHarianPola = typeof petugasHarianPola.$inferSelect

export const petugasHarianKhusus = pgTable(
  'petugas_harian_khusus',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    waktu: text('waktu').notNull(),
    imam: text('imam'),
    muadzin: text('muadzin'),
    catatan: text('catatan'),
    diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('petugas_harian_khusus_masjid_tgl_waktu_idx').on(
      t.masjidId,
      t.tanggal,
      t.waktu,
    ),
    check(
      'petugas_harian_khusus_waktu_check',
      sql`${t.waktu} in ('subuh', 'dzuhur', 'ashar', 'maghrib', 'isya')`,
    ),
  ],
)

export type PetugasHarianKhusus = typeof petugasHarianKhusus.$inferSelect

export const piketMarbot = pgTable(
  'piket_marbot',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    namaPetugas: text('nama_petugas').notNull(),
    hari: integer('hari'),
    shift: text('shift').notNull().default('Harian'),
    area: text('area').notNull(),
    catatan: text('catatan'),
    aktif: boolean('aktif').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('piket_marbot_masjid_idx').on(t.masjidId, t.aktif),
    check(
      'piket_marbot_hari_check',
      sql`${t.hari} is null or (${t.hari} >= 0 and ${t.hari} <= 6)`,
    ),
  ],
)

export type PiketMarbot = typeof piketMarbot.$inferSelect

export const piketLog = pgTable(
  'piket_log',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    piketId: integer('piket_id')
      .notNull()
      .references(() => piketMarbot.id, { onDelete: 'cascade' }),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    selesai: boolean('selesai').notNull().default(true),
    catatan: text('catatan'),
    dicatatOleh: text('dicatat_oleh').notNull(),
    dicatatOlehNama: text('dicatat_oleh_nama').notNull(),
    dicatatPada: timestamp('dicatat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('piket_log_masjid_piket_tgl_idx').on(
      t.masjidId,
      t.piketId,
      t.tanggal,
    ),
  ],
)

export type PiketLog = typeof piketLog.$inferSelect

export const pengurusDkm = pgTable(
  'pengurus_dkm',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    jabatan: text('jabatan').notNull(),
    bidang: text('bidang'),
    periode: text('periode'),
    fotoUrl: text('foto_url'),
    urutan: integer('urutan').notNull().default(0),
    tampilPublik: boolean('tampil_publik').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('pengurus_dkm_masjid_urutan_idx').on(
      t.masjidId,
      t.tampilPublik,
      t.urutan,
    ),
  ],
)

export type PengurusDkm = typeof pengurusDkm.$inferSelect

export const programDonasi = pgTable(
  'program_donasi',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    judul: text('judul').notNull(),
    deskripsi: text('deskripsi'),
    targetRp: bigint('target_rp', { mode: 'number' }).notNull(),
    danaAwalRp: bigint('dana_awal_rp', { mode: 'number' }).notNull().default(0),
    kasPosId: integer('kas_pos_id').references(() => kasPos.id, {
      onDelete: 'set null',
    }),
    modeHitung: text('mode_hitung').notNull().default('total_masuk'),
    qrisUrl: text('qris_url'),
    qrisPenerima: text('qris_penerima'),
    qrisAjakan: text('qris_ajakan'),
    mulaiTanggal: date('mulai_tanggal', { mode: 'string' }).notNull(),
    targetTanggal: date('target_tanggal', { mode: 'string' }),
    status: text('status').notNull().default('aktif'),
    tampilDiTv: boolean('tampil_di_tv').notNull().default(true),
    sorotTv: boolean('sorot_tv').notNull().default(false),
    urutan: integer('urutan').notNull().default(0),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    diperbaruiPada: timestamp('diperbarui_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('program_donasi_masjid_slug_idx').on(t.masjidId, t.slug),
    index('program_donasi_masjid_status_idx').on(
      t.masjidId,
      t.status,
      t.urutan,
    ),
    check('program_donasi_target_check', sql`${t.targetRp} > 0`),
    check('program_donasi_dana_awal_check', sql`${t.danaAwalRp} >= 0`),
    check(
      'program_donasi_mode_check',
      sql`${t.modeHitung} in ('total_masuk', 'saldo_pos')`,
    ),
    check(
      'program_donasi_status_check',
      sql`${t.status} in ('aktif', 'tercapai', 'arsip')`,
    ),
  ],
)

export type ProgramDonasi = typeof programDonasi.$inferSelect

export const kajianArsip = pgTable(
  'kajian_arsip',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    judul: text('judul').notNull(),
    pemateri: text('pemateri').notNull(),
    kategori: text('kategori').notNull().default('umum'),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    ringkasan: text('ringkasan'),
    youtubeUrl: text('youtube_url'),
    videoId: text('video_id'),
    materiUrl: text('materi_url'),
    tampilPublik: boolean('tampil_publik').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('kajian_arsip_masjid_tgl_idx').on(
      t.masjidId,
      t.tampilPublik,
      t.tanggal,
    ),
    check(
      'kajian_arsip_kategori_check',
      sql`${t.kategori} in ('fiqih', 'tafsir', 'sirah', 'akidah', 'akhlak', 'umum')`,
    ),
  ],
)

export type KajianArsip = typeof kajianArsip.$inferSelect

export const acaraDaftar = pgTable(
  'acara_daftar',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    judul: text('judul').notNull(),
    deskripsi: text('deskripsi'),
    tanggal: date('tanggal', { mode: 'string' }).notNull(),
    waktuTeks: text('waktu_teks').notNull(),
    lokasi: text('lokasi').notNull(),
    kuota: integer('kuota'),
    status: text('status').notNull().default('buka'),
    tampilDiTv: boolean('tampil_di_tv').notNull().default(false),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex('acara_daftar_masjid_slug_idx').on(t.masjidId, t.slug),
    index('acara_daftar_masjid_status_idx').on(t.masjidId, t.status, t.tanggal),
    check(
      'acara_daftar_kuota_check',
      sql`${t.kuota} is null or ${t.kuota} >= 1`,
    ),
    check(
      'acara_daftar_status_check',
      sql`${t.status} in ('buka', 'tutup', 'arsip')`,
    ),
  ],
)

export type AcaraDaftar = typeof acaraDaftar.$inferSelect

export const acaraPeserta = pgTable(
  'acara_peserta',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    acaraId: integer('acara_id')
      .notNull()
      .references(() => acaraDaftar.id, { onDelete: 'cascade' }),
    kodeDaftar: text('kode_daftar').notNull(),
    nama: text('nama').notNull(),
    kontak: text('kontak'),
    jumlahOrang: integer('jumlah_orang').notNull().default(1),
    catatan: text('catatan'),
    status: text('status').notNull().default('terdaftar'),
    didaftarPada: timestamp('didaftar_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('acara_peserta_acara_idx').on(t.masjidId, t.acaraId, t.status),
    check(
      'acara_peserta_jumlah_check',
      sql`${t.jumlahOrang} >= 1 and ${t.jumlahOrang} <= 10`,
    ),
    check(
      'acara_peserta_status_check',
      sql`${t.status} in ('terdaftar', 'hadir', 'batal')`,
    ),
  ],
)

export type AcaraPeserta = typeof acaraPeserta.$inferSelect

export const mustahikDirektori = pgTable(
  'mustahik_direktori',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    asnaf: text('asnaf').notNull().default('fakir'),
    alamat: text('alamat'),
    kontak: text('kontak'),
    jumlahTanggungan: integer('jumlah_tanggungan').notNull().default(1),
    catatan: text('catatan'),
    aktif: boolean('aktif').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('mustahik_direktori_masjid_idx').on(t.masjidId, t.aktif, t.asnaf),
    check(
      'mustahik_direktori_asnaf_check',
      sql`${t.asnaf} in ('fakir', 'miskin', 'amil', 'muallaf', 'riqab', 'gharim', 'fisabilillah', 'ibnu_sabil')`,
    ),
    check(
      'mustahik_direktori_tanggungan_check',
      sql`${t.jumlahTanggungan} >= 1 and ${t.jumlahTanggungan} <= 30`,
    ),
  ],
)

export type MustahikDirektori = typeof mustahikDirektori.$inferSelect

export const donaturTetap = pgTable(
  'donatur_tetap',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    kontak: text('kontak'),
    nominalBulananRp: bigint('nominal_bulanan_rp', { mode: 'number' })
      .notNull()
      .default(0),
    posTujuan: text('pos_tujuan'),
    tanggalJatuhTempo: integer('tanggal_jatuh_tempo').notNull().default(5),
    aktif: boolean('aktif').notNull().default(true),
    catatan: text('catatan'),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('donatur_tetap_masjid_idx').on(t.masjidId, t.aktif),
    check('donatur_tetap_nominal_check', sql`${t.nominalBulananRp} >= 0`),
    check(
      'donatur_tetap_tgl_check',
      sql`${t.tanggalJatuhTempo} >= 1 and ${t.tanggalJatuhTempo} <= 28`,
    ),
  ],
)

export type DonaturTetap = typeof donaturTetap.$inferSelect

export const ruanganMasjid = pgTable(
  'ruangan_masjid',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    kapasitas: integer('kapasitas').notNull().default(50),
    fasilitas: text('fasilitas'),
    aktif: boolean('aktif').notNull().default(true),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('ruangan_masjid_masjid_idx').on(t.masjidId, t.aktif),
    check('ruangan_masjid_kapasitas_check', sql`${t.kapasitas} >= 1`),
  ],
)

export type RuanganMasjid = typeof ruanganMasjid.$inferSelect

export const ruanganBooking = pgTable(
  'ruangan_booking',
  {
    id: serial('id').primaryKey(),
    masjidId: integer('masjid_id')
      .notNull()
      .default(1)
      .references(() => masjid.id, { onDelete: 'cascade' }),
    ruanganId: integer('ruangan_id')
      .notNull()
      .references(() => ruanganMasjid.id, { onDelete: 'cascade' }),
    judulAcara: text('judul_acara').notNull(),
    penanggungJawab: text('penanggung_jawab').notNull(),
    kontak: text('kontak'),
    mulai: timestamp('mulai', { withTimezone: true }).notNull(),
    selesai: timestamp('selesai', { withTimezone: true }).notNull(),
    status: text('status').notNull().default('diajukan'),
    catatan: text('catatan'),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index('ruangan_booking_jadwal_idx').on(
      t.masjidId,
      t.ruanganId,
      t.mulai,
      t.selesai,
    ),
    check('ruangan_booking_waktu_check', sql`${t.selesai} > ${t.mulai}`),
    check(
      'ruangan_booking_status_check',
      sql`${t.status} in ('diajukan', 'disetujui', 'ditolak', 'batal')`,
    ),
  ],
)

export type RuanganBooking = typeof ruanganBooking.$inferSelect

export * from './auth-schema'
