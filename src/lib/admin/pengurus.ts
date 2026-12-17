import { and, asc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { aturKataSandi, buatPengguna } from '#/lib/auth/auth'
import { KATA_SANDI_MINIMAL, punyaPeran } from '#/lib/auth/peran'
import { user } from '#/lib/db/auth-schema'
import { penggunaMasjid } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { pastikanPeran } from './aksi'
import type { PenggunaSesi } from './aksi'

const PERAN_PENGURUS = ['admin', 'editor', 'bendahara'] as const
export type PeranPengurusMasjid = (typeof PERAN_PENGURUS)[number]

export const SkemaTambahPengurus = z.object({
  nama: z.string().trim().min(2, 'Nama minimal 2 karakter').max(80),
  email: z.string().trim().toLowerCase().email('Email tidak valid'),
  kataSandi: z
    .string()
    .min(
      KATA_SANDI_MINIMAL,
      `Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`,
    ),
  peran: z
    .array(z.enum(PERAN_PENGURUS))
    .min(1, 'Pilih minimal satu peran pengurus'),
})

export const SkemaUbahPeranPengurus = z.object({
  userId: z.string().min(1),
  peran: z
    .array(z.enum(PERAN_PENGURUS))
    .min(1, 'Pilih minimal satu peran pengurus'),
})

export const SkemaResetSandiPengurus = z.object({
  userId: z.string().min(1),
  kataSandi: z
    .string()
    .min(
      KATA_SANDI_MINIMAL,
      `Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`,
    ),
})

export type ItemPengurusMasjid = {
  userId: string
  nama: string
  email: string
  peran: string[]
  adalahOwner: boolean
  nonaktif: boolean
  /** Aktor yang melihat daftar ini boleh mengatur ulang sandi pengurus ini. */
  bolehResetSandi: boolean
}

/**
 * Satu-satunya sumber aturan "siapa boleh mereset sandi siapa". Mengembalikan
 * pesan galat bila ditolak, atau `null` bila boleh. Dipakai oleh
 * `resetSandiPengurusMasjid` dan oleh `daftarPengurusMasjid` (`bolehResetSandi`).
 */
export function alasanTolakResetSandi(k: {
  aktorId: string | undefined
  aktorOwnerGlobal: boolean
  targetId: string
  targetOwnerGlobal: boolean
  ownerIdMasjid: string | null | undefined
  jumlahMasjidTarget: number
}): string | null {
  if (k.aktorId === k.targetId) {
    return 'Gunakan menu Ubah kata sandi saya untuk sandi Anda sendiri'
  }
  if (k.ownerIdMasjid === k.targetId || k.targetOwnerGlobal) {
    return 'Sandi Owner tidak dapat diatur ulang di sini'
  }
  if (!k.aktorOwnerGlobal && k.jumlahMasjidTarget > 1) {
    return 'Pengurus ini juga terdaftar di masjid lain; hanya Owner yang dapat mengatur ulang sandinya'
  }
  return null
}

/** Jumlah masjid tempat tiap pengguna menjadi anggota. */
async function hitungKeanggotaan(
  db: Db,
  userIds: string[],
): Promise<Map<string, number>> {
  const peta = new Map<string, number>()
  if (userIds.length === 0) return peta
  const baris = await db
    .select({ userId: penggunaMasjid.userId })
    .from(penggunaMasjid)
    .where(inArray(penggunaMasjid.userId, userIds))
  for (const b of baris) peta.set(b.userId, (peta.get(b.userId) ?? 0) + 1)
  return peta
}

export async function daftarPengurusMasjid(
  db: Db,
  masjidId: number = 1,
  aktor?: PenggunaSesi | null,
): Promise<ItemPengurusMasjid[]> {
  const m = await bacaMasjid(db, masjidId)
  const baris = await db
    .select({
      userId: penggunaMasjid.userId,
      peran: penggunaMasjid.peran,
      nama: user.name,
      email: user.email,
      nonaktifPada: user.nonaktifPada,
      peranGlobal: user.peran,
    })
    .from(penggunaMasjid)
    .innerJoin(user, eq(user.id, penggunaMasjid.userId))
    .where(eq(penggunaMasjid.masjidId, masjidId))
    .orderBy(asc(penggunaMasjid.id))

  const bolehKelola = aktor != null && punyaPeran(aktor, 'admin')
  const jumlah = bolehKelola
    ? await hitungKeanggotaan(db, baris.map((b) => b.userId))
    : new Map<string, number>()

  return baris.map((b) => ({
    userId: b.userId,
    nama: b.nama,
    email: b.email,
    peran: b.peran,
    adalahOwner: m?.ownerId === b.userId || b.peran.includes('owner'),
    nonaktif: b.nonaktifPada !== null,
    bolehResetSandi:
      bolehKelola &&
      alasanTolakResetSandi({
        aktorId: aktor?.id,
        aktorOwnerGlobal: Boolean(aktor?.peran.includes('owner')),
        targetId: b.userId,
        targetOwnerGlobal: b.peranGlobal.includes('owner'),
        ownerIdMasjid: m?.ownerId,
        jumlahMasjidTarget: jumlah.get(b.userId) ?? 1,
      }) === null,
  }))
}

async function sinkronPeranGlobal(db: Db, userId: string): Promise<void> {
  const [u] = await db
    .select({ peran: user.peran })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  if (!u) return
  const keanggotaan = await db
    .select({ peran: penggunaMasjid.peran })
    .from(penggunaMasjid)
    .where(eq(penggunaMasjid.userId, userId))
  const gabungan = new Set<string>()
  if (u.peran.includes('owner')) gabungan.add('owner')
  for (const k of keanggotaan) {
    for (const p of k.peran) gabungan.add(p)
  }
  await db
    .update(user)
    .set({ peran: Array.from(gabungan) })
    .where(eq(user.id, userId))
}

/**
 * Menambah akun pengurus baru (atau menugaskan akun lama) khusus untuk `masjidId`.
 * Hanya `owner` atau `admin` masjid tersebut yang dapat menambah pengurus.
 */
export async function tambahPengurusMasjid(
  db: Db,
  aktor: PenggunaSesi | null,
  input: unknown,
): Promise<{ ok: true; userId: string; akunBaru: boolean }> {
  pastikanPeran(aktor, 'admin')
  const masjidId = aktor?.masjidId ?? 1
  const data = SkemaTambahPengurus.parse(input)

  const [sudahAda] = await db
    .select({
      id: user.id,
      nonaktifPada: user.nonaktifPada,
    })
    .from(user)
    .where(eq(user.email, data.email))
    .limit(1)

  if (sudahAda) {
    const [anggota] = await db
      .select({ id: penggunaMasjid.id })
      .from(penggunaMasjid)
      .where(
        and(
          eq(penggunaMasjid.userId, sudahAda.id),
          eq(penggunaMasjid.masjidId, masjidId),
        ),
      )
      .limit(1)
    if (anggota) {
      throw new Error('Email ini sudah terdaftar sebagai pengurus masjid ini')
    }
    await db.insert(penggunaMasjid).values({
      userId: sudahAda.id,
      masjidId,
      peran: data.peran,
    })
    if (sudahAda.nonaktifPada) {
      await db
        .update(user)
        .set({ nonaktifPada: null })
        .where(eq(user.id, sudahAda.id))
    }
    await sinkronPeranGlobal(db, sudahAda.id)
    return { ok: true, userId: sudahAda.id, akunBaru: false }
  }

  const userIdBaru = await buatPengguna(db, {
    nama: data.nama,
    email: data.email,
    kataSandi: data.kataSandi,
    peran: data.peran,
  })
  await db
    .insert(penggunaMasjid)
    .values({
      userId: userIdBaru,
      masjidId,
      peran: data.peran,
    })
    .onConflictDoNothing()

  return { ok: true, userId: userIdBaru, akunBaru: true }
}

export async function ubahPeranPengurusMasjid(
  db: Db,
  aktor: PenggunaSesi | null,
  input: unknown,
): Promise<{ ok: true }> {
  pastikanPeran(aktor, 'admin')
  const masjidId = aktor?.masjidId ?? 1
  const data = SkemaUbahPeranPengurus.parse(input)
  const m = await bacaMasjid(db, masjidId)

  if (m?.ownerId === data.userId) {
    throw new Error('Peran Owner masjid tidak dapat diubah di sini')
  }

  const [baris] = await db
    .update(penggunaMasjid)
    .set({ peran: data.peran })
    .where(
      and(
        eq(penggunaMasjid.userId, data.userId),
        eq(penggunaMasjid.masjidId, masjidId),
      ),
    )
    .returning({ id: penggunaMasjid.id })

  if (!baris) throw new Error('Pengurus tidak ditemukan pada masjid ini')
  await sinkronPeranGlobal(db, data.userId)
  return { ok: true }
}

export async function hapusAksesPengurusMasjid(
  db: Db,
  aktor: PenggunaSesi | null,
  userId: string,
): Promise<{ ok: true }> {
  pastikanPeran(aktor, 'admin')
  const masjidId = aktor?.masjidId ?? 1
  const m = await bacaMasjid(db, masjidId)

  if (m?.ownerId === userId) {
    throw new Error('Owner masjid tidak dapat dihapus dari masjid miliknya')
  }
  if (aktor?.id === userId) {
    throw new Error('Anda tidak dapat menghapus akses diri sendiri')
  }

  const [dihapus] = await db
    .delete(penggunaMasjid)
    .where(
      and(
        eq(penggunaMasjid.userId, userId),
        eq(penggunaMasjid.masjidId, masjidId),
      ),
    )
    .returning({ id: penggunaMasjid.id })

  if (!dihapus) throw new Error('Pengurus tidak ditemukan pada masjid ini')
  await sinkronPeranGlobal(db, userId)
  return { ok: true }
}

/**
 * Mengatur ulang kata sandi pengurus oleh admin/owner masjid. Aturan otorisasi
 * ada di `alasanTolakResetSandi`. Sesi lama target dicabut oleh `aturSandi`.
 * Kata sandi tidak pernah dicatat ke log.
 */
export async function resetSandiPengurusMasjid(
  db: Db,
  aktor: PenggunaSesi | null,
  input: unknown,
  aturSandi: (userId: string, kataSandi: string) => Promise<void> = aturKataSandi,
): Promise<{ ok: true }> {
  pastikanPeran(aktor, 'admin')
  const masjidId = aktor?.masjidId ?? 1
  const data = SkemaResetSandiPengurus.parse(input)

  const [anggota] = await db
    .select({ id: penggunaMasjid.id })
    .from(penggunaMasjid)
    .where(
      and(
        eq(penggunaMasjid.userId, data.userId),
        eq(penggunaMasjid.masjidId, masjidId),
      ),
    )
    .limit(1)
  if (!anggota) throw new Error('Pengurus tidak ditemukan pada masjid ini')

  const [target] = await db
    .select({ peran: user.peran })
    .from(user)
    .where(eq(user.id, data.userId))
    .limit(1)
  if (!target) throw new Error('Pengurus tidak ditemukan pada masjid ini')

  const m = await bacaMasjid(db, masjidId)
  const jumlah = await hitungKeanggotaan(db, [data.userId])
  const alasan = alasanTolakResetSandi({
    aktorId: aktor?.id,
    aktorOwnerGlobal: Boolean(aktor?.peran.includes('owner')),
    targetId: data.userId,
    targetOwnerGlobal: target.peran.includes('owner'),
    ownerIdMasjid: m?.ownerId,
    jumlahMasjidTarget: jumlah.get(data.userId) ?? 1,
  })
  if (alasan) throw new Error(alasan)

  await aturSandi(data.userId, data.kataSandi)
  console.warn('[pengurus] kata sandi pengurus diatur ulang', {
    aktor: aktor?.id,
    target: data.userId,
    masjidId,
  })
  return { ok: true }
}
