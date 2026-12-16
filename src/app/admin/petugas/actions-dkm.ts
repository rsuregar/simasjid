'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanAturTampilPetugasHarianTv,
  jalankanCatatLogPiket,
  jalankanHapusPengurusDkm,
  jalankanHapusPetugasHarianKhusus,
  jalankanHapusPiketMarbot,
  jalankanSimpanPengurusDkm,
  jalankanSimpanPetugasHarianKhusus,
  jalankanSimpanPiketMarbot,
  jalankanSimpanPolaHarianHari,
} from '#/lib/dkm/aksi'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }

function segarkan(publik = true) {
  revalidatePath('/admin/petugas')
  if (publik) {
    revalidateTag('tv', 'max')
  }
}

export async function aturTampilPetugasHarianTvAction(
  tampil: boolean,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanAturTampilPetugasHarianTv(db, s.pengguna, tampil, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(false)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal mengubah pengaturan TV') }
  }
}

export async function simpanPolaHarianAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanPolaHarianHari(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(true)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan pola harian') }
  }
}

export async function simpanKhususHarianAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanPetugasHarianKhusus(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(true)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan jadwal khusus') }
  }
}

export async function hapusKhususHarianAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanHapusPetugasHarianKhusus(db, s.pengguna, id, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(true)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menghapus jadwal khusus') }
  }
}

export async function simpanPiketMarbotAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanPiketMarbot(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(false)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan jadwal piket') }
  }
}

export async function hapusPiketMarbotAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanHapusPiketMarbot(db, s.pengguna, id, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(false)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menghapus jadwal piket') }
  }
}

export async function catatLogPiketAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanCatatLogPiket(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(false)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal mencatat checklist piket') }
  }
}

export async function simpanPengurusDkmAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanSimpanPengurusDkm(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(true)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menyimpan pengurus DKM') }
  }
}

export async function hapusPengurusDkmAction(id: number): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'editor')
  if (!s.ok) return s
  try {
    await jalankanHapusPengurusDkm(db, s.pengguna, id, {
      masjidId: s.pengguna.masjidId,
    })
    segarkan(true)
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal menghapus pengurus DKM') }
  }
}
