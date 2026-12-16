import { cookies } from 'next/headers'
import type { Db } from '#/lib/db/types'
import type { Masjid } from '#/lib/db/schema'
import {
  daftarMasjidUntukPengguna,
  type AksesMasjidPengguna,
} from './repo'

export const COOKIE_MASJID_AKTIF = 'simasjid_masjid_id'

export type KonteksMasjidPengguna = {
  masjid: Masjid
  masjidId: number
  peranDiMasjid: string[]
  adalahOwner: boolean
  adalahOwnerGlobal: boolean
  daftarMasjid: AksesMasjidPengguna[]
}

export async function bacaMasjidAktifCookie(): Promise<number | null> {
  try {
    const store = await cookies()
    const raw = store.get(COOKIE_MASJID_AKTIF)?.value
    if (!raw || !/^\d+$/.test(raw)) return null
    const id = Number(raw)
    return Number.isSafeInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export async function resolusiKonteksMasjid(
  db: Db,
  pengguna: { id: string; peran: string[]; nonaktifPada: Date | null },
  masjidDimintaId?: number | null,
): Promise<KonteksMasjidPengguna | null> {
  if (pengguna.nonaktifPada) return null
  const daftar = await daftarMasjidUntukPengguna(
    db,
    pengguna.id,
    pengguna.peran,
  )
  if (daftar.length === 0) return null

  const terpilih =
    (masjidDimintaId != null
      ? daftar.find((d) => d.masjid.id === masjidDimintaId)
      : undefined) ?? daftar[0]!

  return {
    masjid: terpilih.masjid,
    masjidId: terpilih.masjid.id,
    peranDiMasjid: terpilih.peran,
    adalahOwner: terpilih.adalahOwner,
    adalahOwnerGlobal: pengguna.peran.includes('owner'),
    daftarMasjid: daftar,
  }
}

export async function bacaKonteksAdmin(
  db: Db,
  sesi: {
    user: {
      id: string
      peran?: string[] | null
      nonaktifPada?: Date | null
    }
  },
  overrideMasjidId?: number | null,
): Promise<KonteksMasjidPengguna | null> {
  const diminta =
    overrideMasjidId !== undefined
      ? overrideMasjidId
      : await bacaMasjidAktifCookie()
  return resolusiKonteksMasjid(
    db,
    {
      id: sesi.user.id,
      peran: sesi.user.peran ?? [],
      nonaktifPada: sesi.user.nonaktifPada ?? null,
    },
    diminta,
  )
}
