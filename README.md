# SiMasjid

Aplikasi manajemen masjid open-source (TanStack Start + Nitro di Vercel, Drizzle + PostgreSQL, Better Auth).

## Pengembangan

Prasyarat: Node 22+ dan pnpm.

```sh
pnpm install
cp .env.example .env
pnpm db:dev        # terminal 1: PostgreSQL dev (PGlite) di port 5432
pnpm db:migrate    # terminal 2
pnpm dev           # http://localhost:3000
```

Skrip lain: `pnpm test`, `pnpm test:e2e`, `pnpm lint`, `pnpm typecheck`, `pnpm build`.

Lisensi: MIT.
