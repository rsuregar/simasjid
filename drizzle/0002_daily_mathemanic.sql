CREATE TABLE "agenda" (
	"id" serial PRIMARY KEY NOT NULL,
	"judul" text NOT NULL,
	"mulai" timestamp with time zone NOT NULL,
	"selesai" timestamp with time zone,
	"pemateri" text,
	"tempat" text,
	"catatan" text,
	"tayang_di_tv" boolean DEFAULT true NOT NULL,
	"berulang" text DEFAULT 'tidak' NOT NULL,
	"berulang_sampai" date,
	"dihapus_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agenda_berulang_check" CHECK ("agenda"."berulang" in ('tidak', 'mingguan'))
);
--> statement-breakpoint
CREATE TABLE "audit_qris" (
	"id" serial PRIMARY KEY NOT NULL,
	"qris_url" text,
	"qris_penerima" text,
	"qris_ajakan" text,
	"qris_tampil" boolean NOT NULL,
	"oleh_user_id" text,
	"oleh_nama" text,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pengumuman" (
	"id" serial PRIMARY KEY NOT NULL,
	"jenis" text NOT NULL,
	"judul" text NOT NULL,
	"isi" text NOT NULL,
	"nama_almarhum" text,
	"keterangan_duka" text,
	"mulai" timestamp with time zone DEFAULT now() NOT NULL,
	"selesai" timestamp with time zone NOT NULL,
	"dibuat_oleh" text,
	"dihentikan_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pengumuman_jenis_check" CHECK ("pengumuman"."jenis" in ('darurat', 'duka'))
);
--> statement-breakpoint
CREATE TABLE "petugas_jumat" (
	"id" serial PRIMARY KEY NOT NULL,
	"tanggal" date NOT NULL,
	"khatib" text NOT NULL,
	"imam" text NOT NULL,
	"muadzin" text,
	"tema" text,
	"diperbarui_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "petugas_jumat_tanggal_unique" UNIQUE("tanggal")
);
--> statement-breakpoint
CREATE TABLE "tayangan" (
	"id" serial PRIMARY KEY NOT NULL,
	"jenis" text NOT NULL,
	"judul" text NOT NULL,
	"isi" text,
	"gambar_url" text,
	"lebar" integer,
	"tinggi" integer,
	"sorot" boolean DEFAULT false NOT NULL,
	"teks_arab" text,
	"terjemahan" text,
	"rujukan" text,
	"mulai_tanggal" date NOT NULL,
	"selesai_tanggal" date,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"dihapus_pada" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tayangan_jenis_check" CHECK ("tayangan"."jenis" in ('teks', 'poster', 'ayat', 'doa'))
);
--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_url" text;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_penerima" text;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_ajakan" text;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_tampil" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_diperbarui_pada" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "qris_diperbarui_oleh" text;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "tema_thumbnails" jsonb DEFAULT '{}'::jsonb NOT NULL;