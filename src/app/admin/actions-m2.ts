'use server'

import {
  aturUrutanTayangan,
  buatPengumumanDarurat,
  buatPengumumanDuka,
  daftarAgenda,
  daftarPengumuman,
  daftarPetugasJumat,
  daftarTayangan,
  hapusAgenda,
  hapusPetugasJumat,
  hapusTayangan,
  hentikanPengumuman,
  simpanAgenda,
  simpanPetugasJumat,
  simpanQris,
  simpanRunningText,
  simpanTayangan,
  ubahAktifTayangan,
} from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { pesanGalat, sesiPeranAtauError } from './sesi-aksi'

export async function daftarPetugasJumatAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarPetugasJumat(db, auth.pengguna.masjidId)
    return { ok: true as const, daftar }
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal memuat daftar petugas Jumat'),
    }
  }
}

export async function simpanPetugasJumatAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanPetugasJumat(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan petugas Jumat'),
    }
  }
}

export async function hapusPetugasJumatAction(id: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await hapusPetugasJumat(db, auth.pengguna, id)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menghapus petugas Jumat'),
    }
  }
}

export async function daftarAgendaAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarAgenda(db, auth.pengguna.masjidId)
    return { ok: true as const, daftar }
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal memuat daftar agenda'),
    }
  }
}

export async function simpanAgendaAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanAgenda(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan agenda'),
    }
  }
}

export async function hapusAgendaAction(id: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await hapusAgenda(db, auth.pengguna, id)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menghapus agenda'),
    }
  }
}

export async function daftarTayanganAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarTayangan(db, auth.pengguna.masjidId)
    return { ok: true as const, daftar }
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal memuat daftar tayangan'),
    }
  }
}

export async function simpanTayanganAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanTayangan(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan tayangan'),
    }
  }
}

export async function aturUrutanTayanganAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await aturUrutanTayangan(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal mengatur urutan tayangan'),
    }
  }
}

export async function ubahAktifTayanganAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await ubahAktifTayangan(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal mengubah status tayangan'),
    }
  }
}

export async function hapusTayanganAction(id: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await hapusTayangan(db, auth.pengguna, id)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menghapus tayangan'),
    }
  }
}

export async function simpanRunningTextAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanRunningText(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan teks berjalan'),
    }
  }
}

export async function simpanQrisAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'bendahara')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await simpanQris(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menyimpan pengaturan QRIS'),
    }
  }
}

export async function daftarPengumumanAction() {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    const daftar = await daftarPengumuman(
      db,
      Date.now(),
      auth.pengguna.masjidId,
    )
    return { ok: true as const, daftar }
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal memuat daftar pengumuman'),
    }
  }
}

export async function buatPengumumanDaruratAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await buatPengumumanDarurat(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal membuat pengumuman darurat'),
    }
  }
}

export async function buatPengumumanDukaAction(input: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await buatPengumumanDuka(db, auth.pengguna, input)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal membuat pengumuman duka'),
    }
  }
}

export async function hentikanPengumumanAction(id: unknown) {
  const auth = await sesiPeranAtauError('admin', 'editor')
  if (!auth.ok) return { ok: false as const, error: auth.error }
  try {
    return await hentikanPengumuman(db, auth.pengguna, id)
  } catch (err) {
    return {
      ok: false as const,
      error: pesanGalat(err, 'Gagal menghentikan pengumuman'),
    }
  }
}
