CREATE TABLE IF NOT EXISTS "inventaris_barang" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "kode" text NOT NULL,
  "nama" text NOT NULL,
  "kategori" text DEFAULT 'lainnya' NOT NULL,
  "jumlah" integer DEFAULT 1 NOT NULL,
  "satuan" text DEFAULT 'unit' NOT NULL,
  "kondisi" text DEFAULT 'baik' NOT NULL,
  "lokasi" text DEFAULT '' NOT NULL,
  "sumber" text DEFAULT 'kas' NOT NULL,
  "tanggal_perolehan" date,
  "nilai_estimasi" bigint,
  "foto_url" text,
  "catatan" text,
  "dibuat_oleh" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  "diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
  "diarsipkan_pada" timestamp with time zone,
  CONSTRAINT "inventaris_barang_jumlah_check" CHECK ("jumlah" >= 1),
  CONSTRAINT "inventaris_barang_kategori_check" CHECK ("kategori" in ('elektronik', 'pendingin', 'karpet_ibadah', 'jenazah', 'mushaf_buku', 'kebersihan', 'perabot', 'lainnya')),
  CONSTRAINT "inventaris_barang_kondisi_check" CHECK ("kondisi" in ('baik', 'perlu_perbaikan', 'rusak', 'hilang')),
  CONSTRAINT "inventaris_barang_sumber_check" CHECK ("sumber" in ('kas', 'wakaf', 'hibah', 'lainnya'))
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "inventaris_barang_masjid_kode_unik" ON "inventaris_barang" USING btree ("masjid_id", "kode");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inventaris_barang_masjid_idx" ON "inventaris_barang" USING btree ("masjid_id", "diarsipkan_pada");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "inventaris_peminjaman" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "barang_id" integer NOT NULL REFERENCES "inventaris_barang"("id") ON DELETE CASCADE,
  "peminjam_nama" text NOT NULL,
  "peminjam_kontak" text,
  "jumlah" integer DEFAULT 1 NOT NULL,
  "tanggal_pinjam" date NOT NULL,
  "jatuh_tempo_kembali" date,
  "keperluan" text,
  "status" text DEFAULT 'dipinjam' NOT NULL,
  "dikembalikan_pada" timestamp with time zone,
  "kondisi_kembali" text,
  "catatan_kembali" text,
  "dicatat_oleh" text NOT NULL,
  "dicatat_oleh_nama" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "inventaris_peminjaman_jumlah_check" CHECK ("jumlah" >= 1),
  CONSTRAINT "inventaris_peminjaman_status_check" CHECK ("status" in ('dipinjam', 'kembali', 'batal')),
  CONSTRAINT "inventaris_peminjaman_kondisi_kembali_check" CHECK ("kondisi_kembali" is null or "kondisi_kembali" in ('baik', 'perlu_perbaikan', 'rusak', 'hilang'))
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inventaris_peminjaman_masjid_status_idx" ON "inventaris_peminjaman" USING btree ("masjid_id", "status", "jatuh_tempo_kembali");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inventaris_peminjaman_barang_idx" ON "inventaris_peminjaman" USING btree ("barang_id", "status");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "inventaris_perawatan" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "barang_id" integer NOT NULL REFERENCES "inventaris_barang"("id") ON DELETE CASCADE,
  "judul" text NOT NULL,
  "tanggal_servis" date NOT NULL,
  "jadwal_berikutnya" date,
  "biaya" bigint,
  "pelaksana" text,
  "catatan" text,
  "dicatat_oleh" text NOT NULL,
  "dicatat_oleh_nama" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "inventaris_perawatan_biaya_check" CHECK ("biaya" is null or "biaya" >= 0)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inventaris_perawatan_masjid_jadwal_idx" ON "inventaris_perawatan" USING btree ("masjid_id", "jadwal_berikutnya");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "inventaris_perawatan_barang_idx" ON "inventaris_perawatan" USING btree ("barang_id", "tanggal_servis");
