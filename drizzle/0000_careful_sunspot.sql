CREATE TABLE "jadwal_salat" (
	"tanggal" date PRIMARY KEY NOT NULL,
	"imsak" text NOT NULL,
	"subuh" text NOT NULL,
	"terbit" text NOT NULL,
	"dhuha" text NOT NULL,
	"dzuhur" text NOT NULL,
	"ashar" text NOT NULL,
	"maghrib" text NOT NULL,
	"isya" text NOT NULL,
	"sumber" text NOT NULL,
	"diambil_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jadwal_salat_sumber" CHECK ("jadwal_salat"."sumber" in ('kemenag', 'hitung'))
);
--> statement-breakpoint
CREATE TABLE "masjid" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"nama" text NOT NULL,
	"alamat" text NOT NULL,
	"provinsi" text,
	"kabkota" text,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"zona_waktu" text NOT NULL,
	"koreksi_hijriah" integer DEFAULT 0 NOT NULL,
	"koreksi_menit" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"iqamah_menit" jsonb DEFAULT '{"subuh":10,"dzuhur":10,"ashar":10,"maghrib":7,"isya":10}'::jsonb NOT NULL,
	"durasi_salat_menit" integer DEFAULT 10 NOT NULL,
	"durasi_jumat_menit" integer DEFAULT 45 NOT NULL,
	"running_text" text DEFAULT '' NOT NULL,
	"tampilkan_kas_publik" boolean DEFAULT true NOT NULL,
	"tema" text DEFAULT 'zaitun' NOT NULL,
	"foto_latar_url" text,
	"sinkron_berhasil_pada" timestamp with time zone,
	"sinkron_gagal_sejak" timestamp with time zone,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "masjid_satu_baris" CHECK ("masjid"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "ramadan" (
	"tahun_hijriah" integer PRIMARY KEY NOT NULL,
	"mulai" date NOT NULL,
	"selesai" date NOT NULL,
	"perkiraan" boolean NOT NULL,
	"diambil_pada" timestamp with time zone DEFAULT now() NOT NULL
);
