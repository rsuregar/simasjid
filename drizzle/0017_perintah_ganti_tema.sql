ALTER TABLE "tv_perintah" DROP CONSTRAINT IF EXISTS "tv_perintah_jenis_check";
--> statement-breakpoint
ALTER TABLE "tv_perintah" ADD CONSTRAINT "tv_perintah_jenis_check" CHECK ("jenis" in ('putar_jeda', 'berikutnya', 'sebelumnya', 'lompat_surat', 'bisu', 'atur_volume', 'segarkan_snapshot', 'muat_ulang', 'cek_update', 'ganti_tema'));
