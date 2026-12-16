ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "tampilkan_petugas_harian_tv" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "petugas_harian_pola" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"hari" integer NOT NULL,
	"waktu" text NOT NULL,
	"imam" text,
	"muadzin" text,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "petugas_harian_pola_hari_check" CHECK ("petugas_harian_pola"."hari" >= 0 and "petugas_harian_pola"."hari" <= 6),
	CONSTRAINT "petugas_harian_pola_waktu_check" CHECK ("petugas_harian_pola"."waktu" in ('subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "petugas_harian_khusus" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"tanggal" date NOT NULL,
	"waktu" text NOT NULL,
	"imam" text,
	"muadzin" text,
	"catatan" text,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "petugas_harian_khusus_waktu_check" CHECK ("petugas_harian_khusus"."waktu" in ('subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "piket_marbot" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"nama_petugas" text NOT NULL,
	"hari" integer,
	"shift" text DEFAULT 'Harian' NOT NULL,
	"area" text NOT NULL,
	"catatan" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "piket_marbot_hari_check" CHECK ("piket_marbot"."hari" is null or ("piket_marbot"."hari" >= 0 and "piket_marbot"."hari" <= 6))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "piket_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"piket_id" integer NOT NULL,
	"tanggal" date NOT NULL,
	"selesai" boolean DEFAULT true NOT NULL,
	"catatan" text,
	"dicatat_oleh" text NOT NULL,
	"dicatat_oleh_nama" text NOT NULL,
	"dicatat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pengurus_dkm" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"jabatan" text NOT NULL,
	"bidang" text,
	"periode" text,
	"foto_url" text,
	"urutan" integer DEFAULT 0 NOT NULL,
	"tampil_publik" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "petugas_harian_pola" ADD CONSTRAINT "petugas_harian_pola_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "petugas_harian_khusus" ADD CONSTRAINT "petugas_harian_khusus_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "piket_marbot" ADD CONSTRAINT "piket_marbot_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "piket_log" ADD CONSTRAINT "piket_log_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "piket_log" ADD CONSTRAINT "piket_log_piket_id_fkey" FOREIGN KEY ("piket_id") REFERENCES "public"."piket_marbot"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "pengurus_dkm" ADD CONSTRAINT "pengurus_dkm_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "petugas_harian_pola_masjid_hari_waktu_idx" ON "petugas_harian_pola" USING btree ("masjid_id","hari","waktu");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "petugas_harian_khusus_masjid_tgl_waktu_idx" ON "petugas_harian_khusus" USING btree ("masjid_id","tanggal","waktu");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "piket_marbot_masjid_idx" ON "piket_marbot" USING btree ("masjid_id","aktif");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "piket_log_masjid_piket_tgl_idx" ON "piket_log" USING btree ("masjid_id","piket_id","tanggal");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pengurus_dkm_masjid_urutan_idx" ON "pengurus_dkm" USING btree ("masjid_id","tampil_publik","urutan");
