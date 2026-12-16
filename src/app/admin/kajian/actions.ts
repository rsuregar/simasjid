'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanHapusKajianArsip,
  jalankanSimpanAcaraDaftar,
  jalankanSimpanKajianArsip,
  jalankanUbahStatusPesertaAcara,
} from '#/lib/kajian/aksi'
import type { StatusPesertaAcara } from '#/lib/kajian/skema'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }

function segarkan() {
  revalidatePath('/admin/kajian')
  revalidatePath('/kajian')
  revalidateTag('tv', 'max')
}

export async function simpanKajianArsipAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanKajianArsip(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan arsip kajian') }
  }
}

export async function hapusKajianArsipAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanHapusKajianArsip(db, s.pengguna, id, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menghapus arsip kajian') }
  }
}

export async function simpanAcaraDaftarAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanAcaraDaftar(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return {
      ok: false,
      error: pesanGalat(e, 'Gagal menyimpan pendaftaran acara'),
    }
  }
}

export async function ubahStatusPesertaAcaraAction(
  pesertaId: number,
  status: StatusPesertaAcara,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanUbahStatusPesertaAcara(db, s.pengguna, pesertaId, status, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan()
    return { ok: true }
  } catch (e) {
    return {
      ok: false,
      error: pesanGalat(e, 'Gagal memperbarui status peserta'),
    }
  }
}
