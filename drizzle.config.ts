import { defineConfig } from 'drizzle-kit'

// `db:generate` works offline; only `db:migrate` needs DATABASE_URL.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
})
