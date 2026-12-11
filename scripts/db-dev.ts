// Dev database: PGlite served over the Postgres wire protocol on :5432,
// so DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres works.
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

const db = await PGlite.create('./.pglite')
const server = new PGLiteSocketServer({
  db,
  port: 5432,
  host: '127.0.0.1',
  maxConnections: 20,
})
await server.start()
console.log(
  'PGlite listening on postgres://postgres:postgres@localhost:5432/postgres',
)

const stop = async () => {
  await server.stop()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
