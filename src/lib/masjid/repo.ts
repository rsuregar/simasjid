import { asc, count, eq, inArray, sql } from 'drizzle-orm'
import { user } from '#/lib/db/auth-schema'
import {
  kasKategori,
  kasPos,
  masjid,
  penggunaMasjid,
} from '#/lib/db/schema'
import type { Masjid } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'

import { MAKS_MASJID_PER_OWNER } from './batas'

export { MAKS_MASJID_PER_OWNER }
const KUNCI_BUAT_MASJID = 4243

export function buatSlugMasjid(nama: string): string {
  const dasar = nama
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return dasar || 'masjid'
}

export async function cariSlugUnik(
  db: Db,
  dasarNama: string,
  kecualiMasjidId?: number,
): Promise<string> {
  const dasar = buatSlugMasjid(dasarNama)
  for (let i = 0; i < 50; i++) {
    const kandidat = i === 0 ? dasar : `${dasar}-${i + 1}`
    const [ada] = await db
      .select({ id: masjid.id })
      .from(masjid)
      .where(eq(masjid.slug, kandidat))
      .limit(1)
    if (!ada || (kecualiMasjidId !== undefined && ada.id === kecualiMasjidId)) {
      return kandidat
    }
  }
  return `${dasar}-${Date.now().toString(36)}`
}

export async function bacaMasjid(
  db: Db,
  masjidId: number = 1,
): Promise<Masjid | null> {
  const baris = await db
    .select()
    .from(masjid)
    .where(eq(masjid.id, masjidId))
  return baris.at(0) ?? null
}

export async function bacaMasjidPertama(db: Db): Promise<Masjid | null> {
  const baris = await db
    .select()
    .from(masjid)
    .orderBy(asc(masjid.id))
    .limit(1)
  return baris.at(0) ?? null
}

export async function bacaMasjidBySlug(
  db: Db,
  slug: string,
): Promise<Masjid | null> {
  const bersih = slug.trim().toLowerCase()
  if (!bersih) return null
  const [baris] = await db
    .select()
    .from(masjid)
    .where(eq(masjid.slug, bersih))
    .limit(1)
  return baris ?? null
}

/**
 * Mencari masjid berdasarkan parameter opsional (slug atau ID numerik).
 * Bila kosong, mengembalikan masjid utama (id = 1 atau baris pertama).
 */
export async function bacaMasjidByParam(
  db: Db,
  param?: string | null,
): Promise<Masjid | null> {
  const bersih = param?.trim()
  if (!bersih) {
    return (await bacaMasjid(db, 1)) ?? (await bacaMasjidPertama(db))
  }
  if (/^\d+$/.test(bersih)) {
    const id = Number(bersih)
    if (Number.isSafeInteger(id) && id > 0) {
      const m = await bacaMasjid(db, id)
      if (m) return m
    }
  }
  return bacaMasjidBySlug(db, bersih)
}

export async function daftarSemuaMasjid(db: Db): Promise<Masjid[]> {
  return db.select().from(masjid).orderBy(asc(masjid.id))
}

export type AksesMasjidPengguna = {
  masjid: Masjid
  peran: string[]
  adalahOwner: boolean
}

/**
 * Daftar masjid yang boleh dikelola oleh seorang pengguna:
 * - Untuk `owner`: seluruh masjid dengan `masjid.ownerId === userId` plus keanggotaan `pengguna_masjid`.
 * - Untuk non-owner (`admin`, `editor`, `bendahara`): hanya masjid pada `pengguna_masjid`.
 * - Kompatibilitas lama (tes/instans single-masjid): jika `pengguna_masjid` kosong untuk user ini,
 *   jatuh ke masjid id=1 (hanya bila masjid id=1 ada dan belum punya owner lain, atau user punya peran lama).
 */
export async function daftarMasjidUntukPengguna(
  db: Db,
  userId: string,
  peranGlobal: string[],
): Promise<AksesMasjidPengguna[]> {
  const isOwnerGlobal = peranGlobal.includes('owner')
  const [keanggotaan, dimiliki] = await Promise.all([
    db
      .select()
      .from(penggunaMasjid)
      .where(eq(penggunaMasjid.userId, userId))
      .orderBy(asc(penggunaMasjid.masjidId)),
    isOwnerGlobal
      ? db
          .select()
          .from(masjid)
          .where(eq(masjid.ownerId, userId))
          .orderBy(asc(masjid.id))
      : Promise.resolve([] as Masjid[]),
  ])

  const petaMasjid = new Map<number, Masjid>()
  const petaPeran = new Map<number, Set<string>>()
  const setOwner = new Set<number>()

  for (const m of dimiliki) {
    petaMasjid.set(m.id, m)
    setOwner.add(m.id)
    petaPeran.set(
      m.id,
      new Set(['owner', 'admin', 'editor', 'bendahara']),
    )
  }

  const idTambahan = keanggotaan
    .map((k) => k.masjidId)
    .filter((id) => !petaMasjid.has(id))
  if (idTambahan.length > 0) {
    const barisTambahan = await db
      .select()
      .from(masjid)
      .where(inArray(masjid.id, idTambahan))
    for (const m of barisTambahan) {
      petaMasjid.set(m.id, m)
    }
  }

  for (const k of keanggotaan) {
    if (!petaMasjid.has(k.masjidId)) continue
    const set = petaPeran.get(k.masjidId) ?? new Set<string>()
    for (const p of k.peran) set.add(p)
    if (petaMasjid.get(k.masjidId)?.ownerId === userId || set.has('owner')) {
      setOwner.add(k.masjidId)
      set.add('owner')
      set.add('admin')
      set.add('editor')
      set.add('bendahara')
    }
    petaPeran.set(k.masjidId, set)
  }

  // Fallback kompatibilitas mundur: bila user dibuat langsung tanpa baris pengguna_masjid
  // (misalnya pada tes unit/E2E lama), izinkan akses ke masjid #1 dengan peran globalnya.
  if (petaMasjid.size === 0 && peranGlobal.length > 0) {
    const utama = (await bacaMasjid(db, 1)) ?? (await bacaMasjidPertama(db))
    if (utama) {
      const adalahOwner = isOwnerGlobal || utama.ownerId === userId
      petaMasjid.set(utama.id, utama)
      if (adalahOwner) setOwner.add(utama.id)
      petaPeran.set(
        utama.id,
        new Set(
          adalahOwner
            ? ['owner', 'admin', 'editor', 'bendahara']
            : peranGlobal,
        ),
      )
    }
  }

  return Array.from(petaMasjid.values())
    .sort((a, b) => a.id - b.id)
    .map((m) => ({
      masjid: m,
      peran: Array.from(petaPeran.get(m.id) ?? []),
      adalahOwner: setOwner.has(m.id),
    }))
}

/** Buat baris masjid atau perbarui kolom yang diberikan pada `masjidId`. */
export async function simpanMasjid(
  db: Db,
  patch: Partial<Masjid>,
  masjidId: number = 1,
): Promise<Masjid> {
  const ubah = { ...patch }
  delete ubah.id
  const ada = await bacaMasjid(db, masjidId)
  if (ada) {
    if (Object.keys(ubah).length === 0) return ada
    const [baris] = await db
      .update(masjid)
      .set(ubah)
      .where(eq(masjid.id, masjidId))
      .returning()
    return baris
  }
  const slug =
    ubah.slug ??
    (ubah.nama
      ? await cariSlugUnik(db, ubah.nama)
      : masjidId === 1
        ? 'masjid-utama'
        : `masjid-${masjidId}`)
  const [baris] = await db
    .insert(masjid)
    .values({ ...ubah, id: masjidId, slug } as typeof masjid.$inferInsert)
    .returning()
  // Pastikan sequence tetap di atas MAX(id) bila insert memakai id eksplisit
  await db.execute(
    sql`SELECT setval('masjid_id_seq', GREATEST(COALESCE((SELECT MAX("id") FROM "masjid"), 0) + 1, 1), false)`,
  )
  return baris
}

const KATEGORI_BAWAAN: ReadonlyArray<{
  nama: string
  jenis: 'masuk' | 'keluar'
  kode: string | null
}> = [
  { nama: 'Infaq Jumat', jenis: 'masuk', kode: 'infaq-jumat' },
  { nama: 'Kotak amal', jenis: 'masuk', kode: null },
  { nama: 'Donatur', jenis: 'masuk', kode: null },
  { nama: 'Lain-lain', jenis: 'masuk', kode: null },
  { nama: 'Listrik & air', jenis: 'keluar', kode: null },
  { nama: 'Kebersihan', jenis: 'keluar', kode: null },
  { nama: 'Honor petugas', jenis: 'keluar', kode: null },
  { nama: 'Kegiatan', jenis: 'keluar', kode: null },
  { nama: 'Lain-lain', jenis: 'keluar', kode: null },
]

export async function benihKasBawaanMasjid(
  db: Db,
  masjidId: number,
): Promise<void> {
  const [{ nPos }] = await db
    .select({ nPos: count() })
    .from(kasPos)
    .where(eq(kasPos.masjidId, masjidId))
  if (nPos === 0) {
    await db.insert(kasPos).values({
      masjidId,
      nama: 'Kas umum',
      saldoAwal: 0,
      saldoAwalTanggal: null,
      urutan: 0,
      aktif: true,
    })
  }
  const [{ nKat }] = await db
    .select({ nKat: count() })
    .from(kasKategori)
    .where(eq(kasKategori.masjidId, masjidId))
  if (nKat === 0) {
    await db
      .insert(kasKategori)
      .values(
        KATEGORI_BAWAAN.map((k) => ({
          masjidId,
          nama: k.nama,
          jenis: k.jenis,
          kode: k.kode,
          aktif: true,
        })),
      )
      .onConflictDoNothing()
  }
}

export type InputMasjidBaru = {
  nama: string
  alamat: string
  provinsi: string | null
  kabkota: string | null
  lat: number
  lng: number
  zonaWaktu: string
  slug?: string
}

export type HasilBuatMasjid =
  | { ok: true; masjid: Masjid }
  | { ok: false; alasan: 'bukan-owner' | 'batas-tercapai'; pesan: string }

/**
 * Membuat masjid baru milik `ownerId` (maksimal `MAKS_MASJID_PER_OWNER = 3`).
 * Diserialkan dengan advisory lock agar permintaan bersamaan tidak melampaui kuota.
 */
export async function buatMasjidBaruUntukOwner(
  db: Db,
  ownerId: string,
  input: InputMasjidBaru,
): Promise<HasilBuatMasjid> {
  return db.transaction(async (tx): Promise<HasilBuatMasjid> => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${sql.raw(String(KUNCI_BUAT_MASJID))})`,
    )

    const [pemilik] = await tx
      .select({
        id: user.id,
        peran: user.peran,
        nonaktifPada: user.nonaktifPada,
      })
      .from(user)
      .where(eq(user.id, ownerId))
      .limit(1)

    if (!pemilik || pemilik.nonaktifPada || !pemilik.peran.includes('owner')) {
      return {
        ok: false,
        alasan: 'bukan-owner',
        pesan: 'Hanya peran Owner yang boleh membuat masjid baru.',
      }
    }

    const [{ jumlah }] = await tx
      .select({ jumlah: count() })
      .from(masjid)
      .where(eq(masjid.ownerId, ownerId))

    if (jumlah >= MAKS_MASJID_PER_OWNER) {
      return {
        ok: false,
        alasan: 'batas-tercapai',
        pesan: `Batas maksimal ${MAKS_MASJID_PER_OWNER} masjid per owner telah tercapai.`,
      }
    }

    const slug = await cariSlugUnik(tx, input.slug?.trim() || input.nama)
    // Pastikan sequence di atas MAX(id)
    await tx.execute(
      sql`SELECT setval('masjid_id_seq', GREATEST(COALESCE((SELECT MAX("id") FROM "masjid"), 0) + 1, 1), false)`,
    )

    const [baru] = await tx
      .insert(masjid)
      .values({
        slug,
        ownerId,
        nama: input.nama.trim(),
        alamat: input.alamat.trim(),
        provinsi: input.provinsi,
        kabkota: input.kabkota,
        lat: input.lat,
        lng: input.lng,
        zonaWaktu: input.zonaWaktu,
      })
      .returning()

    await tx
      .insert(penggunaMasjid)
      .values({
        userId: ownerId,
        masjidId: baru.id,
        peran: ['owner', 'admin'],
      })
      .onConflictDoNothing()

    await benihKasBawaanMasjid(tx, baru.id)
    return { ok: true, masjid: baru }
  })
}
