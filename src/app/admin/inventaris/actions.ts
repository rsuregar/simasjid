'use server'

import { eq } from 'drizzle-orm'
import { revalidatePath, revalidateTag } from 'next/cache'
import { pesanGalat, sesiPeranAtauError } from '#/app/admin/sesi-aksi'
import { db } from '#/lib/db/client'
import { masjid } from '#/lib/db/schema'
import {
  jalankanArsipkanBarangInventaris,
  jalankanBatalPeminjaman,
  jalankanCatatPeminjaman,
  jalankanCatatPerawatan,
  jalankanKembalikanPeminjaman,
  jalankanSimpanBarangInventaris,
} from '#/lib/inventaris/aksi'

function segarkanInventaris() {
  revalidatePath('/admin/inventaris')
  revalidatePath('/admin')
  revalidateTag('tv', 'max')
}

export async function aturWakafPublikAction(
  tampil: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const masjidId = auth.pengguna.masjidId ?? 1
    await db
      .update(masjid)
      .set({ tampilkanWakafPublik: Boolean(tampil) })
      .where(eq(masjid.id, masjidId))
    segarkanInventaris()
    revalidatePath('/')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal memperbarui pengaturan tampilan wakaf publik'),
    }
  }
}

export async function simpanBarangInventarisAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanBarangInventaris(db, auth.pengguna, input)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan barang inventaris'),
    }
  }
}

export async function arsipkanBarangInventarisAction(
  id: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanArsipkanBarangInventaris(db, auth.pengguna, id)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mengarsipkan barang inventaris'),
    }
  }
}

export async function catatPeminjamanAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanCatatPeminjaman(db, auth.pengguna, input)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mencatat peminjaman barang'),
    }
  }
}

export async function kembalikanPeminjamanAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanKembalikanPeminjaman(db, auth.pengguna, input)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mencatat pengembalian barang'),
    }
  }
}

export async function batalPeminjamanAction(
  id: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanBatalPeminjaman(db, auth.pengguna, id)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal membatalkan peminjaman barang'),
    }
  }
}

export async function catatPerawatanAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanCatatPerawatan(db, auth.pengguna, input)
    segarkanInventaris()
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mencatat perawatan barang'),
    }
  }
}
