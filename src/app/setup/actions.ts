'use server'

import { headers } from 'next/headers'
import { getAuth } from '#/lib/auth/auth'
import { db } from '#/lib/db/client'
import { ambilKabkota, ambilProvinsi } from '#/lib/equran/client'
import { selesaikanSetup } from '#/lib/setup/setup'
import { SkemaSetup } from '#/lib/setup/skema'

export async function ambilDaftarProvinsiSetup() {
  try {
    return { ok: true as const, daftar: await ambilProvinsi() }
  } catch (err) {
    console.warn('[setup] daftar provinsi gagal dimuat', err)
    return { ok: false as const, daftar: [] as string[] }
  }
}

export async function ambilDaftarKabkotaSetup(provinsi: string) {
  try {
    return { ok: true as const, daftar: await ambilKabkota(String(provinsi)) }
  } catch (err) {
    console.warn('[setup] daftar kab/kota gagal dimuat', err)
    return { ok: false as const, daftar: [] as string[] }
  }
}

export type HasilKirimSetup =
  | { ok: true; status: 'sudah-setup' | 'masuk' | 'belum-masuk' }
  | { ok: false; error: string }

export async function kirimSetupAction(
  input: unknown,
): Promise<HasilKirimSetup> {
  const lulus = SkemaSetup.safeParse(input)
  if (!lulus.success) {
    return {
      ok: false,
      error: lulus.error.issues[0]?.message ?? 'Isian tidak valid',
    }
  }

  let hasil
  try {
    hasil = await selesaikanSetup(db, lulus.data)
  } catch (err) {
    console.error('[setup] galat tak terduga', err)
    return { ok: false, error: 'Setup gagal. Coba lagi sebentar lagi' }
  }

  if (!hasil.ok) {
    return { ok: true, status: 'sudah-setup' }
  }

  try {
    const auth = await getAuth()
    await auth.api.signInEmail({
      body: { email: lulus.data.email, password: lulus.data.kataSandi },
      headers: await headers(),
    })
    return { ok: true, status: 'masuk' }
  } catch (err) {
    console.error('[setup] masuk otomatis gagal', err)
    return { ok: true, status: 'belum-masuk' }
  }
}
