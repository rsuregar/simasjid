CREATE TABLE IF NOT EXISTS "kajian_arsip" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"judul" text NOT NULL,
	"pemateri" text NOT NULL,
	"kategori" text DEFAULT 'umum' NOT NULL,
	"tanggal" date NOT NULL,
	"ringkasan" text,
	"youtube_url" text,
	"video_id" text,
	"materi_url" text,
	"tampil_publik" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kajian_arsip_kategori_check" CHECK ("kajian_arsip"."kategori" in ('fiqih', 'tafsir', 'sirah', 'akidah', 'akhlak', 'umum'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "acara_daftar" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"slug" text NOT NULL,
	"judul" text NOT NULL,
	"deskripsi" text,
	"tanggal" date NOT NULL,
	"waktu_teks" text NOT NULL,
	"lokasi" text NOT NULL,
	"kuota" integer,
	"status" text DEFAULT 'buka' NOT NULL,
	"tampil_di_tv" boolean DEFAULT false NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "acara_daftar_kuota_check" CHECK ("acara_daftar"."kuota" is null or "acara_daftar"."kuota" >= 1),
	CONSTRAINT "acara_daftar_status_check" CHECK ("acara_daftar"."status" in ('buka', 'tutup', 'arsip'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "acara_peserta" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"acara_id" integer NOT NULL,
	"kode_daftar" text NOT NULL,
	"nama" text NOT NULL,
	"kontak" text,
	"jumlah_orang" integer DEFAULT 1 NOT NULL,
	"catatan" text,
	"status" text DEFAULT 'terdaftar' NOT NULL,
	"didaftar_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "acara_peserta_jumlah_check" CHECK ("acara_peserta"."jumlah_orang" >= 1 and "acara_peserta"."jumlah_orang" <= 10),
	CONSTRAINT "acara_peserta_status_check" CHECK ("acara_peserta"."status" in ('terdaftar', 'hadir', 'batal'))
);
--> statement-breakpoint
ALTER TABLE "kajian_arsip" ADD CONSTRAINT "kajian_arsip_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "acara_daftar" ADD CONSTRAINT "acara_daftar_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "acara_peserta" ADD CONSTRAINT "acara_peserta_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "acara_peserta" ADD CONSTRAINT "acara_peserta_acara_id_fkey" FOREIGN KEY ("acara_id") REFERENCES "public"."acara_daftar"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "kajian_arsip_masjid_tgl_idx" ON "kajian_arsip" USING btree ("masjid_id","tampil_publik","tanggal");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "acara_daftar_masjid_slug_idx" ON "acara_daftar" USING btree ("masjid_id","slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "acara_daftar_masjid_status_idx" ON "acara_daftar" USING btree ("masjid_id","status","tanggal");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "acara_peserta_acara_idx" ON "acara_peserta" USING btree ("masjid_id","acara_id","status");
