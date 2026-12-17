-- Selisih awal Ramadan (hari) bila hasil sidang isbat berbeda dari perkiraan eQuran.
ALTER TABLE "masjid" ADD COLUMN "ramadan_selisih_hari" integer DEFAULT 0 NOT NULL;
