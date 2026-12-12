'use server'

import {
  batalkanTransaksi,
  catatTransaksi,
  simpanKategoriKas,
  simpanPosKas,
} from '#/lib/kas/aksi'
import { db } from '#/lib/db/client'
import { pesanGalat, sesiPeranAtauError } from './sesi-aksi'

export async function catatTransaksiAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'bendahara')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await catatTransaksi(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal mencatat transaksi'),
    }
  }
}

export async function batalkanTransaksiAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'bendahara')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await batalkanTransaksi(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal membatalkan transaksi'),
    }
  }
}

export async function simpanPosKasAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'bendahara')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanPosKas(db, auth.pengguna, input)
  } catch (err) {
    if (err instanceof Response && err.status === 403) {
      return {
        ok: false as const,
        error: 'Hanya admin yang dapat mengubah saldo awal',
      }
    }
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan pos'),
    }
  }
}

export async function simpanKategoriKasAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'bendahara')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanKategoriKas(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan kategori'),
    }
  }
}
