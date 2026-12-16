import path from 'node:path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('[migrate] DATABASE_URL belum diatur')
  process.exit(1)
}

const migrationsFolder = path.resolve(process.cwd(), 'drizzle')
const maksCoba = Number(process.env.MIGRATE_RETRIES ?? 10)
const jedaMs = Number(process.env.MIGRATE_RETRY_DELAY_MS ?? 2000)

async function jalankan() {
  for (let coba = 1; coba <= maksCoba; coba += 1) {
    const sql = postgres(url, { max: 1, prepare: false })
    try {
      const db = drizzle(sql)
      await migrate(db, { migrationsFolder })
      console.log('[migrate] Migrasi database selesai.')
      await sql.end()
      return
    } catch (err) {
      await sql.end({ timeout: 2 }).catch(() => {})
      if (coba === maksCoba) {
        console.error('[migrate] Gagal menjalankan migrasi:', err)
        process.exit(1)
      }
      console.warn(
        `[migrate] Percobaan ${coba}/${maksCoba} gagal, mencoba lagi dalam ${jedaMs} ms...`,
      )
      await new Promise((r) => setTimeout(r, jedaMs))
    }
  }
}

await jalankan()
