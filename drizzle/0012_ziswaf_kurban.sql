CREATE TABLE IF NOT EXISTS "zakat_periode" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "nama" text NOT NULL,
  "tahun_hijriah" text NOT NULL,
  "standar_beras_gram" integer DEFAULT 2500 NOT NULL,
  "standar_uang_rp" bigint DEFAULT 45000 NOT NULL,
  "aktif" boolean DEFAULT true NOT NULL,
  "tampil_di_tv" boolean DEFAULT false NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "zakat_periode_beras_check" CHECK ("standar_beras_gram" >= 1000),
  CONSTRAINT "zakat_periode_uang_check" CHECK ("standar_uang_rp" >= 0)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "zakat_periode_masjid_idx" ON "zakat_periode" USING btree ("masjid_id", "aktif");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "zakat_terima" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "periode_id" integer NOT NULL REFERENCES "zakat_periode"("id") ON DELETE CASCADE,
  "jenis" text DEFAULT 'fitrah' NOT NULL,
  "bentuk" text DEFAULT 'beras' NOT NULL,
  "nama_muzakki" text NOT NULL,
  "jumlah_jiwa" integer DEFAULT 1 NOT NULL,
  "berat_beras_gram" integer DEFAULT 0 NOT NULL,
  "nominal_rp" bigint DEFAULT 0 NOT NULL,
  "tanggal" date NOT NULL,
  "catatan" text,
  "dicatat_oleh" text NOT NULL,
  "dicatat_oleh_nama" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  "dibatalkan_pada" timestamp with time zone,
  "dibatalkan_oleh" text,
  "alasan_batal" text,
  CONSTRAINT "zakat_terima_jenis_check" CHECK ("jenis" in ('fitrah', 'mal', 'fidyah', 'infak_ramadan')),
  CONSTRAINT "zakat_terima_bentuk_check" CHECK ("bentuk" in ('beras', 'uang')),
  CONSTRAINT "zakat_terima_jiwa_check" CHECK ("jumlah_jiwa" >= 1),
  CONSTRAINT "zakat_terima_beras_check" CHECK ("berat_beras_gram" >= 0),
  CONSTRAINT "zakat_terima_nominal_check" CHECK ("nominal_rp" >= 0)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "zakat_terima_periode_idx" ON "zakat_terima" USING btree ("masjid_id", "periode_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "zakat_salur" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "periode_id" integer NOT NULL REFERENCES "zakat_periode"("id") ON DELETE CASCADE,
  "nama_mustahik" text NOT NULL,
  "asnaf" text DEFAULT 'fakir' NOT NULL,
  "berat_beras_gram" integer DEFAULT 0 NOT NULL,
  "nominal_rp" bigint DEFAULT 0 NOT NULL,
  "tanggal" date NOT NULL,
  "status" text DEFAULT 'tersalurkan' NOT NULL,
  "catatan" text,
  "dicatat_oleh" text NOT NULL,
  "dicatat_oleh_nama" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  "dibatalkan_pada" timestamp with time zone,
  "alasan_batal" text,
  CONSTRAINT "zakat_salur_asnaf_check" CHECK ("asnaf" in ('fakir', 'miskin', 'amil', 'muallaf', 'riqab', 'gharimin', 'fisabilillah', 'ibnu_sabil')),
  CONSTRAINT "zakat_salur_status_check" CHECK ("status" in ('terjadwal', 'tersalurkan', 'batal')),
  CONSTRAINT "zakat_salur_beras_check" CHECK ("berat_beras_gram" >= 0),
  CONSTRAINT "zakat_salur_nominal_check" CHECK ("nominal_rp" >= 0)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "zakat_salur_periode_idx" ON "zakat_salur" USING btree ("masjid_id", "periode_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "kurban_periode" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "nama" text NOT NULL,
  "tahun_hijriah" text NOT NULL,
  "harga_patungan_sapi_rp" bigint DEFAULT 3000000 NOT NULL,
  "harga_kambing_rp" bigint DEFAULT 3000000 NOT NULL,
  "aktif" boolean DEFAULT true NOT NULL,
  "tampil_di_tv" boolean DEFAULT false NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kurban_periode_masjid_idx" ON "kurban_periode" USING btree ("masjid_id", "aktif");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "kurban_hewan" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "periode_id" integer NOT NULL REFERENCES "kurban_periode"("id") ON DELETE CASCADE,
  "kode" text NOT NULL,
  "jenis" text DEFAULT 'sapi' NOT NULL,
  "kapasitas_peserta" integer DEFAULT 7 NOT NULL,
  "harga_estimasi_rp" bigint,
  "status" text DEFAULT 'terbuka' NOT NULL,
  "catatan" text,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "kurban_hewan_jenis_check" CHECK ("jenis" in ('sapi', 'kerbau', 'kambing', 'domba')),
  CONSTRAINT "kurban_hewan_kapasitas_check" CHECK ("kapasitas_peserta" between 1 and 7),
  CONSTRAINT "kurban_hewan_status_check" CHECK ("status" in ('terbuka', 'penuh', 'disembelih', 'selesai'))
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "kurban_hewan_periode_kode_unik" ON "kurban_hewan" USING btree ("periode_id", "kode");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kurban_hewan_periode_idx" ON "kurban_hewan" USING btree ("masjid_id", "periode_id");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "kurban_peserta" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "periode_id" integer NOT NULL REFERENCES "kurban_periode"("id") ON DELETE CASCADE,
  "hewan_id" integer NOT NULL REFERENCES "kurban_hewan"("id") ON DELETE CASCADE,
  "nama_peserta" text NOT NULL,
  "atas_nama" text,
  "kontak" text,
  "nominal_rp" bigint DEFAULT 0 NOT NULL,
  "status_bayar" text DEFAULT 'belum_lunas' NOT NULL,
  "tanggal_daftar" date NOT NULL,
  "lunas_pada" timestamp with time zone,
  "catatan" text,
  "dicatat_oleh" text NOT NULL,
  "dicatat_oleh_nama" text NOT NULL,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  "dibatalkan_pada" timestamp with time zone,
  "alasan_batal" text,
  CONSTRAINT "kurban_peserta_status_check" CHECK ("status_bayar" in ('belum_lunas', 'lunas', 'batal')),
  CONSTRAINT "kurban_peserta_nominal_check" CHECK ("nominal_rp" >= 0)
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kurban_peserta_hewan_idx" ON "kurban_peserta" USING btree ("masjid_id", "hewan_id", "status_bayar");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "kurban_distribusi" (
  "id" serial PRIMARY KEY NOT NULL,
  "masjid_id" integer DEFAULT 1 NOT NULL REFERENCES "masjid"("id") ON DELETE CASCADE,
  "periode_id" integer NOT NULL REFERENCES "kurban_periode"("id") ON DELETE CASCADE,
  "kelompok_penerima" text NOT NULL,
  "jumlah_paket" integer DEFAULT 1 NOT NULL,
  "estimasi_gram_per_paket" integer DEFAULT 1000 NOT NULL,
  "status" text DEFAULT 'terjadwal' NOT NULL,
  "catatan" text,
  "dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "kurban_distribusi_paket_check" CHECK ("jumlah_paket" >= 1),
  CONSTRAINT "kurban_distribusi_status_check" CHECK ("status" in ('terjadwal', 'terkirim'))
);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kurban_distribusi_periode_idx" ON "kurban_distribusi" USING btree ("masjid_id", "periode_id");
