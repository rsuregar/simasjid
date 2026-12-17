'use server'

import { db } from '#/lib/db/client'
import { GalatRemoteError } from '#/lib/remote/aksi'
import {
  segarkanLayarTvMasjid,
  type HasilSegarkanLayar,
} from '#/lib/remote/segarkan-layar'
import { pesanGalat, sesiPeranAtauError } from './sesi-aksi'

export async function perbaruiLayarTvAction(): Promise<
  ({ ok: true } & HasilSegarkanLayar) | { ok: false; error: string }
> {
  const sesi = await sesiPeranAtauError('admin', 'editor')
  if (!sesi.ok) return sesi
  const { pengguna } = sesi
  if (!pengguna.id) return { ok: false, error: 'Sesi tidak valid' }
  try {
    const hasil = await segarkanLayarTvMasjid(db, {
      id: pengguna.id,
      name: pengguna.nama,
      peran: pengguna.peran,
      nonaktifPada: pengguna.nonaktifPada,
      masjidId: pengguna.masjidId,
    })
    return { ok: true, ...hasil }
  } catch (err) {
    if (err instanceof GalatRemoteError)
      return { ok: false, error: err.message }
    return { ok: false, error: pesanGalat(err, 'Gagal memperbarui layar TV') }
  }
}
