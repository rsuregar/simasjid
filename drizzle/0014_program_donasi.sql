CREATE TABLE IF NOT EXISTS "program_donasi" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"slug" text NOT NULL,
	"judul" text NOT NULL,
	"deskripsi" text,
	"target_rp" bigint NOT NULL,
	"dana_awal_rp" bigint DEFAULT 0 NOT NULL,
	"kas_pos_id" integer,
	"mode_hitung" text DEFAULT 'total_masuk' NOT NULL,
	"qris_url" text,
	"qris_penerima" text,
	"qris_ajakan" text,
	"mulai_tanggal" date NOT NULL,
	"target_tanggal" date,
	"status" text DEFAULT 'aktif' NOT NULL,
	"tampil_di_tv" boolean DEFAULT true NOT NULL,
	"sorot_tv" boolean DEFAULT false NOT NULL,
	"urutan" integer DEFAULT 0 NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "program_donasi_target_check" CHECK ("program_donasi"."target_rp" > 0),
	CONSTRAINT "program_donasi_dana_awal_check" CHECK ("program_donasi"."dana_awal_rp" >= 0),
	CONSTRAINT "program_donasi_mode_check" CHECK ("program_donasi"."mode_hitung" in ('total_masuk', 'saldo_pos')),
	CONSTRAINT "program_donasi_status_check" CHECK ("program_donasi"."status" in ('aktif', 'tercapai', 'arsip'))
);
--> statement-breakpoint
ALTER TABLE "program_donasi" ADD CONSTRAINT "program_donasi_masjid_id_fkey" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "program_donasi" ADD CONSTRAINT "program_donasi_kas_pos_id_fkey" FOREIGN KEY ("kas_pos_id") REFERENCES "public"."kas_pos"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "program_donasi_masjid_slug_idx" ON "program_donasi" USING btree ("masjid_id","slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "program_donasi_masjid_status_idx" ON "program_donasi" USING btree ("masjid_id","status","urutan");
