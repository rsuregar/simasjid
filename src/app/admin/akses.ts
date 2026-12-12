import { redirect } from 'next/navigation'
import type { Peran } from '#/lib/auth/peran'
import { wajibPeran } from '#/lib/auth/sesi'
import type { SesiPengguna } from '#/lib/auth/sesi'

export async function wajibPeranAtauRedirect(
  ...diizinkan: Peran[]
): Promise<SesiPengguna> {
  try {
    return await wajibPeran(...diizinkan)
  } catch (err) {
    if (err instanceof Response && err.status === 403) {
      redirect('/admin?akses=ditolak')
    }
    throw err
  }
}
