'use server'

import { revalidatePath } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanHapusDonaturTetap,
  jalankanHapusMustahik,
  jalankanSimpanDonaturTetap,
  jalankanSimpanMustahik,
} from '#/lib/jamaah/aksi'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }

export async function simpanMustahikAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanSimpanMustahik(
      db,
      s.pengguna,
      input,
      s.pengguna.masjidId ?? 1,
    )
    revalidatePath('/admin/jamaah')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan data mustahik'),
    }
  }
}

export async function hapusMustahikAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanHapusMustahik(db, s.pengguna, id, s.pengguna.masjidId ?? 1)
    revalidatePath('/admin/jamaah')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menghapus data mustahik'),
    }
  }
}

export async function simpanDonaturTetapAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanSimpanDonaturTetap(
      db,
      s.pengguna,
      input,
      s.pengguna.masjidId ?? 1,
    )
    revalidatePath('/admin/jamaah')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan data donatur tetap'),
    }
  }
}

export async function hapusDonaturTetapAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanHapusDonaturTetap(
      db,
      s.pengguna,
      id,
      s.pengguna.masjidId ?? 1,
    )
    revalidatePath('/admin/jamaah')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menghapus data donatur tetap'),
    }
  }
}
