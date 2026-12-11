import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import * as schema from '#/lib/db/schema'

/** DB in-memory dengan semua migrasi `drizzle/` terpasang. Tidak butuh server. */
export async function buatDbUji() {
  const klien = new PGlite()
  const db = drizzle(klien, { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
  return { db, tutup: () => klien.close() }
}
