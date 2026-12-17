'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import {
  hapusAksesPengurusMasjid,
  resetSandiPengurusMasjid,
  tambahPengurusMasjid,
  ubahPeranPengurusMasjid,
} from '#/lib/admin/pengurus'
import { SkemaProfilMasjid } from '#/lib/admin/skema'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { sinkronJadwal } from '#/lib/jadwal/sinkron'
import {
  bacaKonteksAdmin,
  COOKIE_MASJID_AKTIF,
} from '#/lib/masjid/konteks'
import { buatMasjidBaruUntukOwner } from '#/lib/masjid/repo'
import { segarkanTv } from '#/lib/tv/segarkan'
import { pesanGalat, sesiPeranAtauError } from './sesi-aksi'

const SkemaBuatMasjid = SkemaProfilMasjid.extend({
  slug: z
    .string()
    .trim()
    .max(48)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
})

export async function pilihMasjidAktifAction(
  masjidId: number,
): Promise<{ ok: true; masjidId: number } | { ok: false; error: string }> {
  const sesi = await ambilSesi()
  if (!sesi) redirect('/masuk')
  if (sesi.user.nonaktifPada) return { ok: false, error: 'Akun nonaktif' }

  const konteks = await bacaKonteksAdmin(db, sesi)
  if (!konteks) return { ok: false, error: 'Tidak ada masjid yang bisa diakses' }

  const cocok = konteks.daftarMasjid.find((d) => d.masjid.id === masjidId)
  if (!cocok) {
    return { ok: false, error: 'Anda tidak punya akses ke masjid tersebut' }
  }

  const store = await cookies()
  store.set(COOKIE_MASJID_AKTIF, String(cocok.masjid.id), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath('/admin', 'layout')
  revalidatePath('/remote')
  return { ok: true, masjidId: cocok.masjid.id }
}

export async function buatMasjidBaruAction(input: unknown): Promise<
  | { ok: true; masjid: { id: number; slug: string; nama: string } }
  | { ok: false; error: string }
> {
  const auth = await sesiPeranAtauError('owner')
  if (!auth.ok || !auth.pengguna.id) {
    return { ok: false, error: 'Hanya peran Owner yang boleh membuat masjid baru' }
  }

  try {
    const data = SkemaBuatMasjid.parse(input)
    const hasil = await buatMasjidBaruUntukOwner(db, auth.pengguna.id, {
      nama: data.nama,
      alamat: data.alamat,
      provinsi: data.provinsi,
      kabkota: data.kabkota,
      lat: data.lat,
      lng: data.lng,
      zonaWaktu: data.zonaWaktu,
      slug: data.slug,
    })
    if (!hasil.ok) {
      return { ok: false, error: hasil.pesan }
    }

    try {
      await sinkronJadwal(db, Date.now(), undefined, hasil.masjid.id)
    } catch (err) {
      console.warn('[masjid-baru] sinkron jadwal awal gagal', err)
    }
    await segarkanTv(hasil.masjid.id)

    const store = await cookies()
    store.set(COOKIE_MASJID_AKTIF, String(hasil.masjid.id), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
    })
    revalidatePath('/admin', 'layout')
    revalidatePath('/admin/masjid')
    return {
      ok: true,
      masjid: {
        id: hasil.masjid.id,
        slug: hasil.masjid.slug,
        nama: hasil.masjid.nama,
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal membuat masjid baru'),
    }
  }
}

export async function tambahPengurusMasjidAction(input: unknown): Promise<
  | { ok: true; userId: string; akunBaru: boolean }
  | { ok: false; error: string }
> {
  const auth = await sesiPeranAtauError('admin')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const res = await tambahPengurusMasjid(db, auth.pengguna, input)
    revalidatePath('/admin/pengaturan')
    revalidatePath('/admin/masjid')
    return res
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menambahkan pengurus masjid'),
    }
  }
}

export async function ubahPeranPengurusMasjidAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const res = await ubahPeranPengurusMasjid(db, auth.pengguna, input)
    revalidatePath('/admin/pengaturan')
    return res
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mengubah peran pengurus'),
    }
  }
}

export async function hapusAksesPengurusMasjidAction(
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const res = await hapusAksesPengurusMasjid(db, auth.pengguna, userId)
    revalidatePath('/admin/pengaturan')
    return res
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mencabut akses pengurus'),
    }
  }
}

export async function resetSandiPengurusMasjidAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiPeranAtauError('admin')
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const res = await resetSandiPengurusMasjid(db, auth.pengguna, input)
    revalidatePath('/admin/pengaturan')
    return res
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal mengatur ulang kata sandi pengurus'),
    }
  }
}
