'use server'

import { revalidatePath } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanHapusRuangan,
  jalankanSimpanBooking,
  jalankanSimpanRuangan,
  jalankanUbahStatusBooking,
  type StatusBooking,
} from '#/lib/ruangan/aksi'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }
type HasilBooking =
  { ok: true; peringatanAgenda: string | null } | { ok: false; error: string }

export async function simpanRuanganAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanRuangan(db, s.pengguna, input, s.pengguna.masjidId ?? 1)
    revalidatePath('/admin/ruangan')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: pesanGalat(err, 'Gagal menyimpan data ruangan') }
  }
}

export async function hapusRuanganAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanHapusRuangan(db, s.pengguna, id, s.pengguna.masjidId ?? 1)
    revalidatePath('/admin/ruangan')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: pesanGalat(err, 'Gagal menghapus ruangan') }
  }
}

export async function simpanBookingRuanganAction(
  input: unknown,
): Promise<HasilBooking> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    const hasil = await jalankanSimpanBooking(
      db,
      s.pengguna,
      input,
      s.pengguna.masjidId ?? 1,
    )
    revalidatePath('/admin/ruangan')
    return { ok: true, peringatanAgenda: hasil.peringatanAgenda }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal menyimpan jadwal booking'),
    }
  }
}

export async function ubahStatusBookingAction(
  id: number,
  statusBaru: StatusBooking,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanUbahStatusBooking(
      db,
      s.pengguna,
      id,
      statusBaru,
      s.pengguna.masjidId ?? 1,
    )
    revalidatePath('/admin/ruangan')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: pesanGalat(err, 'Gagal memperbarui status booking'),
    }
  }
}
