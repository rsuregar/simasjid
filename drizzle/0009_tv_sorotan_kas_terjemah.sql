ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "tampilkan_kas_sorotan" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "tampilkan_terjemahan_murottal" boolean DEFAULT false NOT NULL;
