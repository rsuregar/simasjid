import { redirect } from 'next/navigation'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeran } from '#/lib/auth/sesi'
import type { SesiDenganMasjid } from '#/lib/auth/sesi'

export type { SesiDenganMasjid }

export async function wajibPeranAtauRedirect(
  ...diizinkan: Peran[]
): Promise<SesiDenganMasjid> {
  try {
    return await wajibPeran(...diizinkan)
  } catch (err) {
    if (err instanceof Response && err.status === 403) {
      redirect('/admin?akses=ditolak')
    }
    throw err
  }
}
