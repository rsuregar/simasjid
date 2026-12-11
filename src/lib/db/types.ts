import type { PgQueryResultHKT, PgDatabase } from 'drizzle-orm/pg-core'
import type * as schema from '#/lib/db/schema'

/** Tipe umum untuk drizzle postgres.js (produksi) maupun PGlite (tes). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>
