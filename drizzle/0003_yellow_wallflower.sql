CREATE TABLE "siaran" (
	"id" serial PRIMARY KEY NOT NULL,
	"jenis" text NOT NULL,
	"judul" text NOT NULL,
	"pemateri" text,
	"video_id" text,
	"url" text,
	"is_siaran_langsung" boolean DEFAULT false NOT NULL,
	"qari" text,
	"qari_nama" text,
	"surat_nomor" integer,
	"surat_nama" text,
	"mulai" timestamp with time zone NOT NULL,
	"selesai" timestamp with time zone NOT NULL,
	"berulang" text DEFAULT 'tidak' NOT NULL,
	"berulang_sampai" date,
	"aktif" boolean DEFAULT true NOT NULL,
	"dihapus_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "siaran_jenis_check" CHECK ("siaran"."jenis" in ('youtube', 'murottal')),
	CONSTRAINT "siaran_berulang_check" CHECK ("siaran"."berulang" in ('tidak', 'harian', 'mingguan'))
);
--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "bunyi_pengingat" text DEFAULT 'mati' NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "suara_pengumuman" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD CONSTRAINT "masjid_bunyi_pengingat_check" CHECK ("masjid"."bunyi_pengingat" in ('mati', 'bip', 'nada'));