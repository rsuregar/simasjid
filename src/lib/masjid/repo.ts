import { eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { masjid } from '#/lib/db/schema'
import type { Masjid } from '#/lib/db/schema'

export async function bacaMasjid(db: Db): Promise<Masjid | null> {
  const baris = await db.select().from(masjid).where(eq(masjid.id, 1))
  return baris.at(0) ?? null
}

/** Buat baris tunggal (id=1) atau perbarui kolom yang diberikan. */
export async function simpanMasjid(
  db: Db,
  patch: Partial<Masjid>,
): Promise<Masjid> {
  const ubah = { ...patch }
  delete ubah.id
  // Insert dulu akan gagal di kolom NOT NULL walau baris sudah ada, jadi
  // perbarui dahulu dan buat baru hanya bila belum ada.
  const ada = await bacaMasjid(db)
  if (ada) {
    if (Object.keys(ubah).length === 0) return ada
    const [baris] = await db
      .update(masjid)
      .set(ubah)
      .where(eq(masjid.id, 1))
      .returning()
    return baris
  }
  const [baris] = await db
    .insert(masjid)
    .values({ ...ubah, id: 1 } as typeof masjid.$inferInsert)
    .returning()
  return baris
}
