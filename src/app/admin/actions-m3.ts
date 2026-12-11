'use server'

import { z } from 'zod'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import {
  daftarSiaran,
  hapusSiaran,
  simpanSiaran,
  ubahAktifSiaran,
} from '#/lib/admin/aksi-m3'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeran } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'

async function sesiPeranAtauError(
  ...diizinkan: Peran[]
): Promise<
  { ok: true; pengguna: PenggunaSesi } | { ok: false; error: string }
> {
  try {
    const sesi = await wajibPeran(...diizinkan)
    return {
      ok: true,
      pengguna: {
        id: sesi.user.id,
        nama: sesi.user.name,
        peran: sesi.user.peran ?? [],
        nonaktifPada: sesi.user.nonaktifPada ?? null,
      },
    }
  } catch (err) {
    if (err instanceof Response && err.status === 403) {
      return { ok: false, error: 'Dilarang' }
    }
    throw err
  }
}

function pesanGalat(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return err.issues[0]?.message ?? 'Isian tidak valid'
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}

export async function daftarSiaranAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarSiaran(db)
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
