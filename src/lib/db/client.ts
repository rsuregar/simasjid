import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL belum diatur')

const globalUntukDb = globalThis as unknown as {
  __simasjidSql?: ReturnType<typeof postgres>
}

const isLokal = /localhost|127\.0\.0\.1/.test(url)
const sql =
  globalUntukDb.__simasjidSql ??
  postgres(url, {
    prepare: false,
    ...(isLokal ? { max: 1 } : {}),
  })
if (isLokal || process.env.NODE_ENV !== 'production') {
  globalUntukDb.__simasjidSql = sql
}

export const db = drizzle(sql, { schema })
