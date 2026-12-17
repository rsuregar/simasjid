import { asc, gte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { ramadan } from '#/lib/db/schema'
import { tambahHari } from '#/lib/waktu/zona'
import { geserPeriodeRamadan } from './ramadan'

/**
 * Baris `ramadan` terdekat/berjalan: yang `selesai`-nya (setelah digeser
 * `selisihHari`) masih >= `hariIni`, paling awal. Tanggal pada hasil sudah
 * tergeser; `mulaiAsli`/`selesaiAsli` adalah nilai dari eQuran.
 */
export async function bacaRamadanTerdekat(
  db: Db,
  hariIni: string,
  selisihHari: number,
) {
  const [baris] = await db
    .select()
    .from(ramadan)
    .where(gte(ramadan.selesai, tambahHari(hariIni, -selisihHari)))
    .orderBy(asc(ramadan.mulai))
    .limit(1)
  if (!baris) return null
  return {
    ...geserPeriodeRamadan(baris, selisihHari),
    mulaiAsli: baris.mulai,
    selesaiAsli: baris.selesai,
  }
}
