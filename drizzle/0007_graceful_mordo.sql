CREATE TABLE "tv_pairing" (
	"kode" text PRIMARY KEY NOT NULL,
	"secret_polling_hash" text NOT NULL,
	"info_perangkat" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"kadaluwarsa_pada" timestamp with time zone NOT NULL,
	"dikonfirmasi_oleh" text,
	"perangkat_id" uuid,
	"token_siap_ambil_enc" text,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tv_perangkat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nama" text NOT NULL,
	"token_hash" text NOT NULL,
	"lan_secret_enc" text,
	"versi_perintah" bigint DEFAULT 0 NOT NULL,
	"sesi_aktif_sampai" timestamp with time zone,
	"versi_app" text,
	"status_terakhir" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"terakhir_terlihat" timestamp with time zone,
	"dibuat_oleh" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"dicabut_pada" timestamp with time zone,
	CONSTRAINT "tv_perangkat_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "tv_perintah" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"perangkat_id" uuid NOT NULL,
	"jenis" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"dibuat_oleh" text NOT NULL,
	"dibuat_oleh_nama" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"kadaluwarsa_pada" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'menunggu' NOT NULL,
	"dieksekusi_pada" timestamp with time zone,
	"catatan" text,
	CONSTRAINT "tv_perintah_jenis_check" CHECK ("tv_perintah"."jenis" in ('putar_jeda', 'berikutnya', 'sebelumnya', 'lompat_surat', 'bisu', 'atur_volume', 'segarkan_snapshot', 'muat_ulang', 'cek_update')),
	CONSTRAINT "tv_perintah_status_check" CHECK ("tv_perintah"."status" in ('menunggu', 'dieksekusi', 'ditolak_salat', 'kedaluwarsa', 'gagal'))
);
--> statement-breakpoint
ALTER TABLE "tv_pairing" ADD CONSTRAINT "tv_pairing_perangkat_id_tv_perangkat_id_fk" FOREIGN KEY ("perangkat_id") REFERENCES "public"."tv_perangkat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tv_perintah" ADD CONSTRAINT "tv_perintah_perangkat_id_tv_perangkat_id_fk" FOREIGN KEY ("perangkat_id") REFERENCES "public"."tv_perangkat"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tv_perintah_perangkat_id_idx" ON "tv_perintah" USING btree ("perangkat_id","id");