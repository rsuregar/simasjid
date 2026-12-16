import { randomUUID } from 'node:crypto'
import { expect } from 'vitest'
import { buatDbUji } from '../db/helper'
import { kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import type { KasTransaksi } from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import type { Db } from '#/lib/db/types'

/** Jumat, 2026-12-11 13:00 WITA. */
export const NOW = Date.parse('2026-12-11T05:00:00Z')
export const HARI_INI = '2026-12-11'
export const BULAN_INI = '2026-12'
/** Waktu dibuat pos seed; sengaja lampau agar tidak mengganggu "terakhir diubah". */
export const WAKTU_SEED = new Date('2026-01-01T00:00:00Z')

export const ADMIN = {
  id: 'u-admin',
  nama: 'Admin Masjid',
  peran: ['admin'],
  nonaktifPada: null,
}
export const EDITOR = {
  id: 'u-editor',
  nama: 'Editor Konten',
  peran: ['editor'],
  nonaktifPada: null,
}
export const BENDAHARA = {
  id: 'u-bendahara',
  nama: 'Bendahara Masjid',
  peran: ['bendahara'],
  nonaktifPada: null,
}

export const PROFIL_MASJID = {
  nama: 'Masjid Al Akhyar',
  alamat: 'Jl. Perintis Kemerdekaan',
  provinsi: 'Sulawesi Selatan',
  kabkota: 'Kota Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar' as const,
}

export type DbKas = Awaited<ReturnType<typeof buatDbKas>>

/** DB uji dengan masjid (Asia/Makassar) dan data seed kas; pos seed diberi waktu dibuat tetap. */
export async function buatDbKas() {
  const uji = await buatDbUji()
  await simpanMasjid(uji.db, PROFIL_MASJID)
  await uji.db.update(kasPos).set({ dibuatPada: WAKTU_SEED })
  const [umum] = await uji.db.select().from(kasPos)
  return { ...uji, umumId: umum.id }
}

export async function idKategori(
  db: Db,
  nama: string,
  jenis: 'masuk' | 'keluar',
): Promise<number> {
  const baris = await db.select().from(kasKategori)
  const k = baris.find((b) => b.nama === nama && b.jenis === jenis)
  if (!k) throw new Error(`Kategori seed ${nama}/${jenis} tidak ada`)
  return k.id
}

export async function buatPos(
  db: Db,
  nilai: Partial<typeof kasPos.$inferInsert> = {},
): Promise<number> {
  const [p] = await db
    .insert(kasPos)
    .values({ nama: 'Pos uji', dibuatPada: WAKTU_SEED, ...nilai })
    .returning()
  return p.id
}

/** Sisip baris transaksi langsung (lewati aksi); `kategoriId` wajib diisi untuk masuk/keluar. */
export async function sisipTransaksi(
  db: Db,
  nilai: Partial<typeof kasTransaksi.$inferInsert> &
    Pick<KasTransaksi, 'tanggal' | 'jenis' | 'jumlah' | 'posId'>,
): Promise<string> {
  const id = nilai.id ?? randomUUID()
  await db.insert(kasTransaksi).values({
    dibuatOleh: 'u-admin',
    dibuatOlehNama: 'Admin Masjid',
    dibuatPada: new Date(NOW),
    ...nilai,
    id,
  })
  return id
}

export async function harapkan403(aksi: () => Promise<unknown>) {
  try {
    await aksi()
    expect.unreachable('Seharusnya melempar 403')
  } catch (err) {
    expect(err).toBeInstanceOf(Response)
    expect((err as Response).status).toBe(403)
  }
}

/** Pesan galat Postgres yang dibungkus Drizzle ada di `cause`. */
export async function galatDb(janji: PromiseLike<unknown>): Promise<string> {
  try {
    await janji
  } catch (e) {
    const err = e as { message?: string; cause?: { message?: string } }
    return `${err.message ?? ''} | ${err.cause?.message ?? ''}`
  }
  throw new Error('Query seharusnya gagal tetapi berhasil')
}
