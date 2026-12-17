import { and, asc, eq, gt, inArray, isNull } from 'drizzle-orm'
import { tvPerangkat, tvPerintah } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { segarkanTv } from '#/lib/tv/segarkan'
import { hintVersiTvAktif } from '#/lib/tv/versi'
import {
  GalatRemoteError,
  kirimPerintahRemote,
  pastikanPenggunaRemote,
  type DepsRemote,
  type PenggunaRemote,
} from './aksi'

export type HasilSegarkanLayar = {
  hintAktif: boolean
  totalPerangkat: number
  dikirim: number
  sudahMenunggu: number
  perangkat: {
    id: string
    nama: string
    status: 'dikirim' | 'sudah_menunggu'
  }[]
}

/**
 * Tombol "Perbarui layar TV sekarang": buang cache + naikkan sinyal versi
 * (TV browser memuat ulang data dalam ±5 detik), lalu minta tiap TV Android
 * yang dipasangkan memuat ulang penuh lewat perintah `segarkan_snapshot`.
 * Perintah yang masih menunggu tidak diduplikasi.
 */
export async function segarkanLayarTvMasjid(
  db: Db,
  pengguna: PenggunaRemote | null,
  deps?: DepsRemote,
): Promise<HasilSegarkanLayar> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const nowMs = deps?.nowMs ?? Date.now()

  await (deps?.segarkanTv ?? segarkanTv)(masjidId)

  const daftar = await db
    .select({ id: tvPerangkat.id, nama: tvPerangkat.nama })
    .from(tvPerangkat)
    .where(
      and(eq(tvPerangkat.masjidId, masjidId), isNull(tvPerangkat.dicabutPada)),
    )
    .orderBy(asc(tvPerangkat.dibuatPada))

  const menunggu =
    daftar.length === 0
      ? []
      : await db
          .select({ perangkatId: tvPerintah.perangkatId })
          .from(tvPerintah)
          .where(
            and(
              inArray(
                tvPerintah.perangkatId,
                daftar.map((d) => d.id),
              ),
              eq(tvPerintah.jenis, 'segarkan_snapshot'),
              eq(tvPerintah.status, 'menunggu'),
              gt(tvPerintah.kadaluwarsaPada, new Date(nowMs)),
            ),
          )
  const idMenunggu = new Set(menunggu.map((m) => m.perangkatId))

  const hasil: HasilSegarkanLayar['perangkat'] = []
  for (const p of daftar) {
    if (idMenunggu.has(p.id)) {
      hasil.push({ id: p.id, nama: p.nama, status: 'sudah_menunggu' })
      continue
    }
    try {
      await kirimPerintahRemote(
        db,
        aktor,
        {
          perangkatId: p.id,
          jenis: 'segarkan_snapshot',
          payload: { sumber: 'admin-web' },
        },
        deps,
      )
      hasil.push({ id: p.id, nama: p.nama, status: 'dikirim' })
    } catch (err) {
      // Dicabut di sela-sela: lewati saja.
      if (err instanceof GalatRemoteError && err.status === 404) continue
      throw err
    }
  }

  return {
    hintAktif: hintVersiTvAktif(),
    totalPerangkat: hasil.length,
    dikirim: hasil.filter((h) => h.status === 'dikirim').length,
    sudahMenunggu: hasil.filter((h) => h.status === 'sudah_menunggu').length,
    perangkat: hasil,
  }
}
