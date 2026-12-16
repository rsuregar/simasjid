'use server'

import {
  daftarSiaran,
  hapusSiaran,
  simpanSiaran,
  ubahAktifSiaran,
} from '#/lib/admin/aksi-m3'
import { db } from '#/lib/db/client'
import { pesanGalat, sesiPeranAtauError } from './sesi-aksi'

export async function daftarSiaranAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarSiaran(db, auth.pengguna.masjidId)
    return { ok: true as const, daftar }
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal memuat daftar siaran'),
    }
  }
}

export async function simpanSiaranAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanSiaran(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan siaran'),
    }
  }
}

export async function ubahAktifSiaranAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await ubahAktifSiaran(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal mengubah status siaran'),
    }
  }
}

export async function hapusSiaranAction(id: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await hapusSiaran(db, auth.pengguna, id)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menghapus siaran'),
    }
  }
}
