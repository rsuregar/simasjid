'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanArsipkanProgramDonasi,
  jalankanAturTampilDonasi,
  jalankanSimpanProgramDonasi,
} from '#/lib/donasi/aksi'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }

function segarkan() {
  revalidatePath('/admin/donasi')
  revalidateTag('tv', 'max')
}

export async function simpanProgramDonasiAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanSimpanProgramDonasi(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan program donasi') }
  }
}

export async function aturTampilDonasiAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara', 'editor')
  if (!s.ok) return s
  try {
    await jalankanAturTampilDonasi(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return {
      ok: false,
      error: pesanGalat(e, 'Gagal mengubah pengaturan penayangan donasi'),
    }
  }
}

export async function arsipkanProgramDonasiAction(
  id: number,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanArsipkanProgramDonasi(db, s.pengguna, id, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return {
      ok: false,
      error: pesanGalat(e, 'Gagal mengarsipkan program donasi'),
    }
  }
}
