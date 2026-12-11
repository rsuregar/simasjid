# SiMasjid

Aplikasi jadwal salat dan manajemen masjid _open source_ (lisensi MIT), dibangun dengan **Next.js (App Router)** di **Vercel Hobby**, **Drizzle ORM + PostgreSQL / Neon**, dan **Better Auth**. Cache `/api/tv` diinvalidasi otomatis lewat `revalidateTag` setelah mutasi data masjid atau sinkronisasi jadwal.

## Deploy ke Vercel

[![Deploy to Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=%3Crepo%3E&env=BETTER_AUTH_SECRET,CRON_SECRET&integration-ids=%3Cneon%3E)

Template URL:

```text
https://vercel.com/new/clone?repository-url=<repo>&env=BETTER_AUTH_SECRET,CRON_SECRET&integration-ids=<neon>
```

> Bila memakai tautan kustom, ganti `<repo>` dengan URL repository GitHub masjid dan `<neon>` dengan ID integrasi **Neon** dari Vercel Marketplace.

### Langkah Deploy

1. Klik **"Deploy to Vercel"** untuk menyalin (_clone_) repository ke akun GitHub masjid.
2. Tambahkan integrasi **Neon** dari Vercel Marketplace agar `DATABASE_URL` terisi otomatis. Catatan: `BLOB_READ_WRITE_TOKEN` baru dipakai mulai M2 (tidak perlu diisi saat ini).
3. Isi `BETTER_AUTH_SECRET` dan `CRON_SECRET` dengan nilai acak berbeda yang dibuat lewat perintah:

   ```sh
   openssl rand -base64 32
   ```

   Biarkan `PEMULIHAN_TOKEN` kosong saat deploy normal.

4. Build di Vercel otomatis menjalankan `pnpm db:migrate && pnpm build` (sesuai [`vercel.json`](vercel.json)), dan cron harian `0 18 * * *` (UTC, yaitu pukul `01.00 WIB`) memanggil `/api/cron/harian`.
5. Buka domain yang sudah terdeploy lalu selesaikan wizard `/setup` untuk membuat akun admin pertama serta mengisi data dan lokasi masjid.
6. Buka `https://<domain>/tv` pada perangkat TV masjid. Panduan pemasangan TV dan uji offline tersedia di [`docs/pasang-tv.md`](docs/pasang-tv.md).
7. Untuk memperbarui ke versi terbaru, gunakan **"Sync fork"** pada repository GitHub hasil clone sehingga Vercel otomatis melakukan deploy ulang.

## Pemulihan Admin (`PEMULIHAN_TOKEN`)

Jika admin kehilangan kata sandi, gunakan alur pemulihan sementara melalui `/pemulihan`:

1. Di Dashboard Vercel (**Project → Settings → Environment Variables**), tambahkan `PEMULIHAN_TOKEN` berisi token acak **minimal 32 karakter**, misalnya dari perintah:

   ```sh
   openssl rand -base64 32
   ```

2. Lakukan **redeploy** agar variabel lingkungan baru aktif.
3. Buka `https://<domain>/pemulihan`, masukkan token pemulihan, ID pengguna admin (`user.id` di database), dan kata sandi baru (minimal 10 karakter).
4. Setelah berhasil, **hapus kembali** `PEMULIHAN_TOKEN` dari Dashboard Vercel lalu **redeploy** agar `/pemulihan` nonaktif kembali (mengembalikan 404).

> **Catatan keamanan:** Pembatas percobaan login (`/masuk`) dan _lockout_ pemulihan (`/pemulihan`) bersifat _best-effort_ di memori instans _serverless_, sehingga hitungannya kembali ke awal (_reset_) saat instans restart atau berpindah instans.

## Memantau Kuota Neon dan Vercel

- **Neon:** Buka **Dashboard Neon → Project → Monitoring / Usage**, lalu pantau pemakaian _Compute hours_ terhadap batas **100 CU-jam/bulan** serta pemakaian _Storage_.
- **Vercel Hobby:** Buka **Dashboard Vercel → Usage** untuk memantau kuota **Functions** (invokasi dan durasi) serta eksekusi **Cron**.

## Pengembangan Lokal

Prasyarat: **Node `>= 22`** dan **`pnpm`**.

```sh
pnpm install
cp .env.example .env
# Isi BETTER_AUTH_SECRET dan CRON_SECRET di .env (mis. dengan `openssl rand -base64 32`)
pnpm db:dev        # terminal 1: PostgreSQL dev (PGlite) di port 5432
pnpm db:migrate    # terminal 2: jalankan migrasi Drizzle
pnpm dev           # http://localhost:3000 (atau `pnpm dev --port 3001`)
```

Perintah lain:

- `pnpm test` — unit & integration test (Vitest)
- `pnpm test:e2e` — end-to-end test (Playwright)
- `pnpm lint` — linting (ESLint)
- `pnpm typecheck` — pemeriksaan tipe TypeScript
- `pnpm build` — build produksi (`next build`)
- `pnpm start` — jalankan hasil build produksi (`next start`)

Lisensi: MIT.
