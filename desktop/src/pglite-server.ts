import fs from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

export type ServerPgliteAktif = {
  databaseUrl: string
  port: number
  tutup: () => Promise<void>
}

export async function mulaiPgliteLokal(opsi: {
  dirDb: string
  dirMigrasi: string
  port: number
}): Promise<ServerPgliteAktif> {
  fs.mkdirSync(opsi.dirDb, { recursive: true })
  const db = await PGlite.create(opsi.dirDb)

  if (fs.existsSync(opsi.dirMigrasi)) {
    const orm = drizzle(db)
    await migrate(orm, { migrationsFolder: path.resolve(opsi.dirMigrasi) })
  }

  const server = new PGLiteSocketServer({
    db,
    port: opsi.port,
    host: '127.0.0.1',
    maxConnections: 30,
  })
  await server.start()

  let sudahTutup = false
  return {
    databaseUrl: `postgres://postgres:postgres@127.0.0.1:${opsi.port}/postgres`,
    port: opsi.port,
    tutup: async () => {
      if (sudahTutup) return
      sudahTutup = true
      await server.stop().catch(() => {})
      await db.close().catch(() => {})
    },
  }
}
