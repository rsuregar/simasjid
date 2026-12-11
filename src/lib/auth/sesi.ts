import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuth } from './auth'
import type { Auth } from './auth'
import { punyaPeran } from './peran'
import type { Peran } from './peran'

export type SesiPengguna = NonNullable<
  Awaited<ReturnType<Auth['api']['getSession']>>
>

/** Sesi dari cookie permintaan yang sedang diproses, atau null. */
export async function ambilSesi(): Promise<SesiPengguna | null> {
  const auth = await getAuth()
  return auth.api.getSession({ headers: await headers() })
}

/**
 * Panggil di awal setiap server action admin. Tanpa sesi: redirect ke
 * /masuk. Sesi ada tetapi peran tidak cocok atau akun nonaktif: 403.
 */
export async function wajibPeran(...diizinkan: Peran[]): Promise<SesiPengguna> {
  const sesi = await ambilSesi()
  if (!sesi) redirect('/masuk')
  const { peran, nonaktifPada } = sesi.user
  if (
    !punyaPeran(
      { peran: peran ?? [], nonaktifPada: nonaktifPada ?? null },
      ...diizinkan,
    )
  )
    throw new Response('Dilarang', { status: 403 })
  return sesi
}
