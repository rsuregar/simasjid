ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "audio_tarhim_url" text;
--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "audio_tarhim_menit_sebelum" integer DEFAULT 10 NOT NULL;
--> statement-breakpoint
ALTER TABLE "masjid" ADD COLUMN IF NOT EXISTS "audio_tarhim_waktu" jsonb DEFAULT '["subuh","maghrib"]'::jsonb NOT NULL;
