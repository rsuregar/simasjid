import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>

const globalUntukDb = globalThis as unknown as {
  __simasjidSql?: ReturnType<typeof postgres>
  __simasjidDb?: DrizzleDb
}

function buatKoneksiDb(): DrizzleDb {
  if (globalUntukDb.__simasjidDb) return globalUntukDb.__simasjidDb

  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL belum diatur')

  const isLokal = /localhost|127\.0\.0\.1/.test(url)
  const isDev = process.env.NODE_ENV !== 'production'
  const poolMaxEnv = Number(process.env.DB_POOL_MAX)
  const max =
    Number.isInteger(poolMaxEnv) && poolMaxEnv > 0
      ? poolMaxEnv
      : isLokal && isDev
        ? 1
        : undefined

  const sql =
    globalUntukDb.__simasjidSql ??
    postgres(url, {
      prepare: false,
      ...(max !== undefined ? { max } : {}),
    })

  const instans = drizzle(sql, { schema })
  if (isLokal || isDev) {
    globalUntukDb.__simasjidSql = sql
  }
  globalUntukDb.__simasjidDb = instans
  return instans
}

/**
 * Inisialisasi lazy agar `next build` di Docker/CI tidak gagal saat
 * `DATABASE_URL` belum diset di tahap build image.
 */
export const db: DrizzleDb = new Proxy({} as DrizzleDb, {
  get(_target, prop, receiver) {
    const instans = buatKoneksiDb()
    const nilai = Reflect.get(instans, prop, receiver)
    return typeof nilai === 'function' ? nilai.bind(instans) : nilai
  },
})
