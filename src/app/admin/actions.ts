'use server'

import { z } from 'zod'
import {
  bacaJadwal7Hari,
  jalankanAmbilUlangJadwal,
  jalankanSimpanFotoLatar,
  jalankanSimpanJadwalPengaturan,
  jalankanSimpanKecepatanTicker,
  jalankanSimpanPengaturanSuara,
  jalankanSimpanProfilMasjid,
  jalankanSimpanTampilkanKas,
  jalankanSimpanTema,
  jalankanSimpanTemaThumbnail,
} from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import { wajibPeran } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { ambilKabkota, ambilProvinsi } from '#/lib/equran/client'
import type { JadwalHari } from '#/lib/jadwal/types'

async function sesiAdminAtauError(): Promise<
  { ok: true; pengguna: PenggunaSesi } | { ok: false; error: string }
> {
  try {
    const sesi = await wajibPeran('admin')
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

export async function simpanJadwalPengaturanAction(
  input: unknown,
): Promise<
  { ok: true; jadwal7Hari: JadwalHari[] } | { ok: false; error: string }
> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanJadwalPengaturan(db, auth.pengguna, input)
    const jadwal7Hari = await bacaJadwal7Hari(db, Date.now())
    return { ok: true, jadwal7Hari }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan pengaturan jadwal'),
    }
  }
}

export async function simpanProfilMasjidAction(
  input: unknown,
): Promise<
  { ok: true; lokasiBerubah: boolean } | { ok: false; error: string }
> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    const res = await jalankanSimpanProfilMasjid(db, auth.pengguna, input)
    return { ok: true, lokasiBerubah: res.lokasiBerubah }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan profil masjid'),
    }
  }
}

export async function simpanTemaAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanTema(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return { ok: false, error: pesanGalat(err, 'Gagal menyimpan tema') }
  }
}

export async function simpanFotoLatarAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanFotoLatar(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan foto latar masjid'),
    }
  }
}

export async function simpanTemaThumbnailAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanTemaThumbnail(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan thumbnail tema'),
    }
  }
}

export async function simpanPengaturanSuaraAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanPengaturanSuara(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan pengaturan suara'),
    }
  }
}

export async function simpanKecepatanTickerAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanKecepatanTicker(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan kecepatan teks berjalan'),
    }
  }
}

export async function simpanTampilkanKasAction(
  input: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false, error: auth.error }
  try {
    await jalankanSimpanTampilkanKas(db, auth.pengguna, input)
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan pengaturan kas publik'),
    }
  }
}

export async function ambilUlangJadwalAction(): Promise<
  | { ok: true; jadwal7Hari: JadwalHari[] }
  | { ok: false; alasan: string; jadwal7Hari: JadwalHari[] }
> {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) {
    return { ok: false, alasan: auth.error, jadwal7Hari: [] }
  }
  const hasil = await jalankanAmbilUlangJadwal(db, auth.pengguna)
  const jadwal7Hari = await bacaJadwal7Hari(db, Date.now())
  if (!hasil.ok) {
    return { ok: false, alasan: hasil.alasan, jadwal7Hari }
  }
  return { ok: true, jadwal7Hari }
}

export async function ambilDaftarProvinsiAction() {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false as const, daftar: [] as string[] }
  try {
    return { ok: true as const, daftar: await ambilProvinsi() }
  } catch (err) {
    console.warn('[admin] daftar provinsi gagal dimuat', err)
    return { ok: false as const, daftar: [] as string[] }
  }
}

export async function ambilDaftarKabkotaAction(provinsi: string) {
  const auth = await sesiAdminAtauError()
  if (!auth.ok) return { ok: false as const, daftar: [] as string[] }
  try {
    return { ok: true as const, daftar: await ambilKabkota(String(provinsi)) }
  } catch (err) {
    console.warn('[admin] daftar kab/kota gagal dimuat', err)
    return { ok: false as const, daftar: [] as string[] }
  }
}
