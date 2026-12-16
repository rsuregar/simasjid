import { count, sql } from 'drizzle-orm'
import { buatPengguna } from '#/lib/auth/auth'
import { user } from '#/lib/db/auth-schema'
import { penggunaMasjid } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { sinkronJadwal } from '#/lib/jadwal/sinkron'
import type { EquranClient } from '#/lib/jadwal/sinkron'
import {
  benihKasBawaanMasjid,
  cariSlugUnik,
  simpanMasjid,
} from '#/lib/masjid/repo'
import { segarkanTv } from '#/lib/tv/segarkan'
import { SkemaSetup } from './skema'
import type { InputSetup } from './skema'

export { SkemaSetup }
export type { InputSetup }

/** Kunci advisory yang menserialkan setup di antara koneksi/instans. */
export const KUNCI_SETUP = 4242

export type HasilSetup = { ok: true } | { ok: false; alasan: 'sudah-setup' }

export async function sudahSetup(db: Db): Promise<boolean> {
  const [{ n }] = await db.select({ n: count() }).from(user)
  return n > 0
}

/**
 * Owner pertama + baris masjid utama dalam satu transaksi. Lock advisory di awal
 * menserialkan setup bersamaan; yang kedua melihat user dari yang pertama dan
 * berhenti. Galat validasi dilempar sebelum menyentuh DB.
 */
export async function selesaikanSetup(
  db: Db,
  mentah: InputSetup,
  client?: EquranClient,
  nowMs: number = Date.now(),
): Promise<HasilSetup> {
  const data = SkemaSetup.parse(mentah)

  const hasil = await db.transaction(async (tx): Promise<HasilSetup> => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${sql.raw(String(KUNCI_SETUP))})`,
    )
    if (await sudahSetup(tx)) return { ok: false, alasan: 'sudah-setup' }
    const ownerId = await buatPengguna(tx, {
      nama: data.nama,
      email: data.email,
      kataSandi: data.kataSandi,
      peran: ['owner', 'admin'],
    })
    const slug = await cariSlugUnik(tx, data.namaMasjid)
    const masjidPertama = await simpanMasjid(
      tx,
      {
        slug,
        ownerId,
        nama: data.namaMasjid,
        alamat: data.alamat,
        provinsi: data.provinsi,
        kabkota: data.kabkota,
        lat: data.lat,
        lng: data.lng,
        zonaWaktu: data.zonaWaktu,
      },
      1,
    )
    await tx
      .insert(penggunaMasjid)
      .values({
        userId: ownerId,
        masjidId: masjidPertama.id,
        peran: ['owner', 'admin'],
      })
      .onConflictDoNothing()
    await benihKasBawaanMasjid(tx, masjidPertama.id)
    return { ok: true }
  })

  if (hasil.ok) {
    try {
      await sinkronJadwal(db, nowMs, client, 1)
    } catch (err) {
      console.error('[setup] sinkron jadwal gagal; setup tetap selesai', err)
    }
    await segarkanTv(1)
  }
  return hasil
}
