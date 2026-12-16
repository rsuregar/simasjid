CREATE TABLE "pengguna_masjid" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"masjid_id" integer NOT NULL,
	"peran" text[] DEFAULT '{}' NOT NULL,
	"dibuat_pada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "kas_kategori" DROP CONSTRAINT IF EXISTS "kas_kategori_kode_unique";--> statement-breakpoint
ALTER TABLE "petugas_jumat" DROP CONSTRAINT IF EXISTS "petugas_jumat_tanggal_unique";--> statement-breakpoint
ALTER TABLE "masjid" DROP CONSTRAINT IF EXISTS "masjid_satu_baris";--> statement-breakpoint
DROP INDEX IF EXISTS "kas_kategori_nama_jenis_unik";--> statement-breakpoint
DROP INDEX IF EXISTS "kas_transaksi_tanggal_idx";--> statement-breakpoint
CREATE SEQUENCE IF NOT EXISTS "masjid_id_seq";--> statement-breakpoint
ALTER TABLE "masjid" ALTER COLUMN "id" SET DEFAULT nextval('masjid_id_seq');--> statement-breakpoint
ALTER SEQUENCE "masjid_id_seq" OWNED BY "masjid"."id";--> statement-breakpoint
SELECT setval('masjid_id_seq', COALESCE((SELECT MAX("id") FROM "masjid"), 0) + 1, false);--> statement-breakpoint
ALTER TABLE "agenda" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "audit_kas_pos" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "audit_qris" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "jadwal_salat" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "kas_kategori" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "kas_pos" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "kas_transaksi" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "slug" text DEFAULT 'masjid-utama' NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN "owner_id" text;--> statement-breakpoint
ALTER TABLE "pengumuman" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "petugas_jumat" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "siaran" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "tayangan" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "tv_pairing" ADD COLUMN "masjid_id" integer;--> statement-breakpoint
ALTER TABLE "tv_perangkat" ADD COLUMN "masjid_id" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "jadwal_salat" DROP CONSTRAINT "jadwal_salat_pkey";--> statement-breakpoint
ALTER TABLE "jadwal_salat" ADD CONSTRAINT "jadwal_salat_pkey" PRIMARY KEY("masjid_id","tanggal");--> statement-breakpoint
ALTER TABLE "pengguna_masjid" ADD CONSTRAINT "pengguna_masjid_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pengguna_masjid" ADD CONSTRAINT "pengguna_masjid_masjid_id_masjid_id_fk" FOREIGN KEY ("masjid_id") REFERENCES "public"."masjid"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "pengguna_masjid_unik" ON "pengguna_masjid" USING btree ("user_id","masjid_id");--> statement-breakpoint
CREATE INDEX "pengguna_masjid_masjid_idx" ON "pengguna_masjid" USING btree ("masjid_id");--> statement-breakpoint
ALTER TABLE "masjid" ADD CONSTRAINT "masjid_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agenda_masjid_idx" ON "agenda" USING btree ("masjid_id");--> statement-breakpoint
CREATE UNIQUE INDEX "kas_kategori_masjid_nama_jenis_unik" ON "kas_kategori" USING btree ("masjid_id","nama","jenis");--> statement-breakpoint
CREATE UNIQUE INDEX "kas_kategori_masjid_kode_unik" ON "kas_kategori" USING btree ("masjid_id","kode");--> statement-breakpoint
CREATE INDEX "kas_pos_masjid_idx" ON "kas_pos" USING btree ("masjid_id");--> statement-breakpoint
CREATE INDEX "kas_transaksi_masjid_tanggal_idx" ON "kas_transaksi" USING btree ("masjid_id","tanggal");--> statement-breakpoint
CREATE INDEX "masjid_owner_id_idx" ON "masjid" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "pengumuman_masjid_idx" ON "pengumuman" USING btree ("masjid_id");--> statement-breakpoint
CREATE UNIQUE INDEX "petugas_jumat_masjid_tanggal_unik" ON "petugas_jumat" USING btree ("masjid_id","tanggal");--> statement-breakpoint
CREATE INDEX "siaran_masjid_idx" ON "siaran" USING btree ("masjid_id");--> statement-breakpoint
CREATE INDEX "tayangan_masjid_idx" ON "tayangan" USING btree ("masjid_id");--> statement-breakpoint
CREATE INDEX "tv_perangkat_masjid_idx" ON "tv_perangkat" USING btree ("masjid_id");--> statement-breakpoint
ALTER TABLE "masjid" ADD CONSTRAINT "masjid_slug_unique" UNIQUE("slug");--> statement-breakpoint
CREATE OR REPLACE FUNCTION kas_transaksi_tak_berubah() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Transaksi kas tidak boleh dihapus';
  END IF;
  IF (NEW.id, NEW.masjid_id, NEW.tanggal, NEW.jenis, NEW.jumlah, NEW.pos_id, NEW.pos_tujuan_id, NEW.kategori_id, NEW.keterangan, NEW.dibuat_oleh, NEW.dibuat_oleh_nama, NEW.dibuat_pada)
     IS DISTINCT FROM
     (OLD.id, OLD.masjid_id, OLD.tanggal, OLD.jenis, OLD.jumlah, OLD.pos_id, OLD.pos_tujuan_id, OLD.kategori_id, OLD.keterangan, OLD.dibuat_oleh, OLD.dibuat_oleh_nama, OLD.dibuat_pada) THEN
    RAISE EXCEPTION 'Transaksi kas tidak boleh diubah; batalkan lalu catat ulang';
  END IF;
  IF OLD.dibatalkan_pada IS NOT NULL THEN
    RAISE EXCEPTION 'Transaksi kas sudah dibatalkan';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint
DO $$
DECLARE
  v_owner_id text;
  v_masjid_id integer;
BEGIN
  SELECT "id" INTO v_masjid_id FROM "masjid" ORDER BY "id" ASC LIMIT 1;
  IF v_masjid_id IS NOT NULL THEN
    SELECT "id" INTO v_owner_id
    FROM "user"
    WHERE 'admin' = ANY("peran") AND "nonaktif_pada" IS NULL
    ORDER BY "created_at" ASC
    LIMIT 1;

    IF v_owner_id IS NOT NULL THEN
      UPDATE "user"
      SET "peran" = array_append("peran", 'owner')
      WHERE "id" = v_owner_id AND NOT ('owner' = ANY("peran"));

      UPDATE "masjid"
      SET "owner_id" = v_owner_id
      WHERE "id" = v_masjid_id AND "owner_id" IS NULL;
    END IF;

    INSERT INTO "pengguna_masjid" ("user_id", "masjid_id", "peran")
    SELECT u."id", v_masjid_id, u."peran"
    FROM "user" u
    ON CONFLICT ("user_id", "masjid_id") DO NOTHING;
  END IF;
END $$;
