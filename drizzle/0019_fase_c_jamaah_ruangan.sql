CREATE TABLE IF NOT EXISTS "mustahik_direktori" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"asnaf" text DEFAULT 'fakir' NOT NULL,
	"alamat" text,
	"kontak" text,
	"jumlah_tanggungan" integer DEFAULT 1 NOT NULL,
	"catatan" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mustahik_direktori_asnaf_check" CHECK ("asnaf" in ('fakir', 'miskin', 'amil', 'muallaf', 'riqab', 'gharim', 'fisabilillah', 'ibnu_sabil')),
	CONSTRAINT "mustahik_direktori_tanggungan_check" CHECK ("jumlah_tanggungan" >= 1 and "jumlah_tanggungan" <= 30)
);
--> statement-breakpoint
ALTER TABLE "mustahik_direktori" ADD CONSTRAINT "mustahik_direktori_masjid_id_masjid_id_fk" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "mustahik_direktori_masjid_idx" ON "mustahik_direktori" USING btree ("masjid_id","aktif","asnaf");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "donatur_tetap" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"kontak" text,
	"nominal_bulanan_rp" bigint DEFAULT 0 NOT NULL,
	"pos_tujuan" text,
	"tanggal_jatuh_tempo" integer DEFAULT 5 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"catatan" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "donatur_tetap_nominal_check" CHECK ("nominal_bulanan_rp" >= 0),
	CONSTRAINT "donatur_tetap_tgl_check" CHECK ("tanggal_jatuh_tempo" >= 1 and "tanggal_jatuh_tempo" <= 28)
);
--> statement-breakpoint
ALTER TABLE "donatur_tetap" ADD CONSTRAINT "donatur_tetap_masjid_id_masjid_id_fk" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "donatur_tetap_masjid_idx" ON "donatur_tetap" USING btree ("masjid_id","aktif");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ruangan_masjid" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"kapasitas" integer DEFAULT 50 NOT NULL,
	"fasilitas" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ruangan_masjid_kapasitas_check" CHECK ("kapasitas" >= 1)
);
--> statement-breakpoint
ALTER TABLE "ruangan_masjid" ADD CONSTRAINT "ruangan_masjid_masjid_id_masjid_id_fk" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ruangan_masjid_masjid_idx" ON "ruangan_masjid" USING btree ("masjid_id","aktif");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ruangan_booking" (
	"id" serial PRIMARY KEY NOT NULL,
	"masjid_id" integer DEFAULT 1 NOT NULL,
	"ruangan_id" integer NOT NULL,
	"judul_acara" text NOT NULL,
	"penanggung_jawab" text NOT NULL,
	"kontak" text,
	"mulai" timestamp with time zone NOT NULL,
	"selesai" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'diajukan' NOT NULL,
	"catatan" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ruangan_booking_waktu_check" CHECK ("selesai" > "mulai"),
	CONSTRAINT "ruangan_booking_status_check" CHECK ("status" in ('diajukan', 'disetujui', 'ditolak', 'batal'))
);
--> statement-breakpoint
ALTER TABLE "ruangan_booking" ADD CONSTRAINT "ruangan_booking_masjid_id_masjid_id_fk" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "ruangan_booking" ADD CONSTRAINT "ruangan_booking_ruangan_id_ruangan_masjid_id_fk" FOREIGN KEY ("ruangan_id") REFERENCES "public"."ruangan_masjid"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ruangan_booking_jadwal_idx" ON "ruangan_booking" USING btree ("masjid_id","ruangan_id","mulai","selesai");
