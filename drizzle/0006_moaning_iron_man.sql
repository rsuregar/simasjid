CREATE TABLE "audit_kas_pos" (
	"id" serial PRIMARY KEY NOT NULL,
	"pos_id" integer NOT NULL,
	"saldo_awal_lama" bigint,
	"saldo_awal_baru" bigint NOT NULL,
	"tanggal_lama" date,
	"tanggal_baru" date,
	"oleh_user_id" text,
	"oleh_nama" text,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kas_kategori" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"jenis" text NOT NULL,
	"kode" text,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kas_kategori_kode_unique" UNIQUE("kode"),
	CONSTRAINT "kas_kategori_jenis_check" CHECK ("kas_kategori"."jenis" in ('masuk', 'keluar'))
);
--> statement-breakpoint
CREATE TABLE "kas_pos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nama" text NOT NULL,
	"saldo_awal" bigint DEFAULT 0 NOT NULL,
	"saldo_awal_tanggal" date,
	"urutan" integer DEFAULT 0 NOT NULL,
	"aktif" boolean DEFAULT true NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "kas_transaksi" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tanggal" date NOT NULL,
	"jenis" text NOT NULL,
	"jumlah" bigint NOT NULL,
	"pos_id" integer NOT NULL,
	"pos_tujuan_id" integer,
	"kategori_id" integer,
	"keterangan" text,
	"dibuat_oleh" text NOT NULL,
	"dibuat_oleh_nama" text NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL,
	"dibatalkan_pada" timestamp with time zone,
	"dibatalkan_oleh" text,
	"dibatalkan_oleh_nama" text,
	"alasan_batal" text,
	CONSTRAINT "kas_transaksi_jenis_check" CHECK ("kas_transaksi"."jenis" in ('masuk', 'keluar', 'pindah')),
	CONSTRAINT "kas_transaksi_jumlah_check" CHECK ("kas_transaksi"."jumlah" > 0),
	CONSTRAINT "kas_transaksi_bentuk_check" CHECK (("kas_transaksi"."jenis" = 'pindah' and "kas_transaksi"."pos_tujuan_id" is not null and "kas_transaksi"."pos_tujuan_id" <> "kas_transaksi"."pos_id" and "kas_transaksi"."kategori_id" is null) or ("kas_transaksi"."jenis" in ('masuk', 'keluar') and "kas_transaksi"."kategori_id" is not null and "kas_transaksi"."pos_tujuan_id" is null)),
	CONSTRAINT "kas_transaksi_batal_check" CHECK (("kas_transaksi"."dibatalkan_pada" is null and "kas_transaksi"."dibatalkan_oleh" is null and "kas_transaksi"."dibatalkan_oleh_nama" is null and "kas_transaksi"."alasan_batal" is null) or ("kas_transaksi"."dibatalkan_pada" is not null and "kas_transaksi"."dibatalkan_oleh" is not null and "kas_transaksi"."dibatalkan_oleh_nama" is not null and "kas_transaksi"."alasan_batal" is not null))
);
--> statement-breakpoint
ALTER TABLE "kas_transaksi" ADD CONSTRAINT "kas_transaksi_pos_id_kas_pos_id_fk" FOREIGN KEY ("pos_id") REFERENCES "public"."kas_pos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kas_transaksi" ADD CONSTRAINT "kas_transaksi_pos_tujuan_id_kas_pos_id_fk" FOREIGN KEY ("pos_tujuan_id") REFERENCES "public"."kas_pos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kas_transaksi" ADD CONSTRAINT "kas_transaksi_kategori_id_kas_kategori_id_fk" FOREIGN KEY ("kategori_id") REFERENCES "public"."kas_kategori"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "kas_kategori_nama_jenis_unik" ON "kas_kategori" USING btree ("nama","jenis");--> statement-breakpoint
CREATE INDEX "kas_transaksi_tanggal_idx" ON "kas_transaksi" USING btree ("tanggal");
--> statement-breakpoint
INSERT INTO "kas_pos" ("nama","saldo_awal","saldo_awal_tanggal","urutan","aktif") VALUES ('Kas umum',0,NULL,0,true);
--> statement-breakpoint
INSERT INTO "kas_kategori" ("nama","jenis","kode") VALUES ('Infaq Jumat','masuk','infaq-jumat'),('Kotak amal','masuk',NULL),('Donatur','masuk',NULL),('Lain-lain','masuk',NULL),('Listrik & air','keluar',NULL),('Kebersihan','keluar',NULL),('Honor petugas','keluar',NULL),('Kegiatan','keluar',NULL),('Lain-lain','keluar',NULL);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION kas_transaksi_tak_berubah() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Transaksi kas tidak boleh dihapus';
  END IF;
  IF (NEW.id, NEW.tanggal, NEW.jenis, NEW.jumlah, NEW.pos_id, NEW.pos_tujuan_id, NEW.kategori_id, NEW.keterangan, NEW.dibuat_oleh, NEW.dibuat_oleh_nama, NEW.dibuat_pada)
     IS DISTINCT FROM
     (OLD.id, OLD.tanggal, OLD.jenis, OLD.jumlah, OLD.pos_id, OLD.pos_tujuan_id, OLD.kategori_id, OLD.keterangan, OLD.dibuat_oleh, OLD.dibuat_oleh_nama, OLD.dibuat_pada) THEN
    RAISE EXCEPTION 'Transaksi kas tidak boleh diubah; batalkan lalu catat ulang';
  END IF;
  IF OLD.dibatalkan_pada IS NOT NULL THEN
    RAISE EXCEPTION 'Transaksi kas sudah dibatalkan';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER kas_transaksi_tak_berubah BEFORE UPDATE OR DELETE ON kas_transaksi
  FOR EACH ROW EXECUTE FUNCTION kas_transaksi_tak_berubah();
