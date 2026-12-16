import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import type { KonteksMasjidPengguna } from '#/lib/masjid/konteks'
import { getAuth } from './auth'
import type { Auth } from './auth'
import { punyaPeran } from './peran'
import type { Peran } from './peran'

export type SesiPengguna = NonNullable<
  Awaited<ReturnType<Auth['api']['getSession']>>
>

export type SesiDenganMasjid = SesiPengguna & {
  masjidId: number
  konteks?: KonteksMasjidPengguna
}

/** Sesi dari cookie permintaan yang sedang diproses, atau null. */
export async function ambilSesi(): Promise<SesiPengguna | null> {
  const auth = await getAuth()
  return auth.api.getSession({ headers: await headers() })
}

/**
 * Panggil di awal setiap halaman / server action admin. Tanpa sesi: redirect ke
 * /masuk. Sesi ada tetapi peran di masjid aktif tidak cocok atau akun nonaktif: 403.
 */
export async function wajibPeran(
  ...diizinkan: Peran[]
): Promise<SesiDenganMasjid> {
  const sesi = await ambilSesi()
  if (!sesi) redirect('/masuk')
  if (sesi.user.nonaktifPada) {
    throw new Response('Dilarang', { status: 403 })
  }

  const konteks = await bacaKonteksAdmin(db, sesi)
  if (!konteks) {
    throw new Response('Dilarang', { status: 403 })
  }

  const peranEfektif = konteks.peranDiMasjid
  const bolehOwner =
    diizinkan.includes('owner') && konteks.adalahOwnerGlobal
  const bolehDiMasjid = punyaPeran(
    { peran: peranEfektif, nonaktifPada: sesi.user.nonaktifPada ?? null },
    ...diizinkan,
  )
  if (!bolehOwner && !bolehDiMasjid) {
    throw new Response('Dilarang', { status: 403 })
  }

  return {
    ...sesi,
    user: {
      ...sesi.user,
      peran: peranEfektif,
    },
    masjidId: konteks.masjidId,
    konteks,
  }
}
