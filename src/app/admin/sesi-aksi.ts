import { DrizzleQueryError } from 'drizzle-orm/errors'
import { z } from 'zod'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeran } from '#/lib/auth/sesi'

export async function sesiPeranAtauError(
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
        masjidId: sesi.masjidId ?? 1,
      },
    }
  } catch (err) {
    if (err instanceof Response && err.status === 403) {
      return { ok: false, error: 'Dilarang' }
    }
    throw err
  }
}

export function pesanGalat(err: unknown, fallback: string): string {
  if (err instanceof z.ZodError) {
    return err.issues[0]?.message ?? 'Isian tidak valid'
  }
  // Respons 403 dilempar domain (bendahara mengubah saldo awal); aksi yang tahu
  // konteksnya memetakan pesannya sendiri sebelum sampai ke sini.
  if (err instanceof Response && err.status === 403) {
    return 'Dilarang'
  }
  // Pesan galat query memuat SQL dan parameter: cukup dicatat di server.
  if (err instanceof DrizzleQueryError) {
    console.error('[aksi]', err)
    return fallback
  }
  if (err instanceof Error && err.message) {
    return err.message
  }
  return fallback
}
