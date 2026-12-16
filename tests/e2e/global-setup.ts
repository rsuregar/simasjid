import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite'
import { migrate as migratePglite } from 'drizzle-orm/pglite/migrator'
import { drizzle as drizzlePg } from 'drizzle-orm/postgres-js'
import { migrate as migratePg } from 'drizzle-orm/postgres-js/migrator'
import { eq } from 'drizzle-orm'
import postgres from 'postgres'
import * as schema from '#/lib/db/schema'
import { user } from '#/lib/db/auth-schema'
import { buatPengguna } from '#/lib/auth/auth'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import type { EquranClient } from '#/lib/jadwal/sinkron'
import { selesaikanSetup, sudahSetup } from '#/lib/setup/setup'
import type { InputSetup } from '#/lib/setup/setup'

const DATA_SETUP: InputSetup = {
  nama: 'Admin Uji',
  email: 'admin@simasjid.test',
  kataSandi: 'sandi-panjang-e2e-1',
  namaMasjid: 'Masjid Al Akhyar',
  alamat: 'Jl. Perintis Kemerdekaan, Makassar',
  provinsi: 'Sulawesi Selatan',
  kabkota: 'Kota Makassar',
  lat: -5.147665,
  lng: 119.432732,
  zonaWaktu: 'Asia/Makassar',
}

const DATA_BENDAHARA = {
  nama: 'Bendahara Uji',
  email: 'bendahara@simasjid.test',
  kataSandi: 'sandi-bendahara-e2e-1',
  peran: ['bendahara'] as 'bendahara'[],
}

async function pastikanBendahara(db: Parameters<typeof buatPengguna>[0]) {
  const [ada] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, DATA_BENDAHARA.email))
    .limit(1)
  if (!ada) {
    await buatPengguna(db, DATA_BENDAHARA)
  }
}

const equranMock: EquranClient = {
  ambilJadwalBulan: async (_provinsi, _kabkota, bulan, tahun) => {
    const jumlahHari = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate()
    return Array.from({ length: jumlahHari }, (_, i) => {
      const tanggal = `${tahun}-${String(bulan).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`
      return {
        ...hitungJadwal(
          tanggal,
          DATA_SETUP.lat,
          DATA_SETUP.lng,
          'Asia/Makassar',
        ),
        sumber: 'kemenag' as const,
      }
    })
  },
  ambilImsakiyah: async () => null,
}

export default async function globalSetup() {
  if (process.env.DATABASE_URL) {
    const klien = postgres(process.env.DATABASE_URL)
    const db = drizzlePg(klien, { schema })
    await migratePg(db, { migrationsFolder: './drizzle' })
    if (!(await sudahSetup(db))) {
      await selesaikanSetup(db, DATA_SETUP, equranMock)
    }
    await pastikanBendahara(db)
    return async () => {
      await klien.end()
    }
  }

  const pglite = new PGlite()
  const server = new PGLiteSocketServer({
    db: pglite,
    port: 5433,
    host: '127.0.0.1',
    maxConnections: 20,
  })
  await server.start()

  const db = drizzlePglite(pglite, { schema })
  await migratePglite(db, { migrationsFolder: './drizzle' })
  await selesaikanSetup(db, DATA_SETUP, equranMock)
  await pastikanBendahara(db)

  return async () => {
    await server.stop()
    await pglite.close()
  }
}
