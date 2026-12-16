import { ambilSesi } from '#/lib/auth/sesi'
import { punyaPeran } from '#/lib/auth/peran'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { bacaMasjid } from '#/lib/masjid/repo'
import { RemoteClient } from './RemoteClient'

export const dynamic = 'force-dynamic'

export default async function RemotePage() {
  const sesi = await ambilSesi()
  const konteks = sesi ? await bacaKonteksAdmin(db, sesi) : null
  const masjid = konteks?.masjid ?? (await bacaMasjid(db))
  const peranEfektif = konteks?.peranDiMasjid ?? sesi?.user.peran ?? []

  const pengguna = sesi
    ? {
        id: sesi.user.id,
        nama: sesi.user.name,
        email: sesi.user.email,
        peran: peranEfektif,
        diizinkan: punyaPeran(
          {
            peran: peranEfektif,
            nonaktifPada: sesi.user.nonaktifPada ?? null,
          },
          'admin',
          'editor',
        ),
        adalahAdmin: punyaPeran(
          {
            peran: peranEfektif,
            nonaktifPada: sesi.user.nonaktifPada ?? null,
          },
          'admin',
        ),
      }
    : null

  return (
    <RemoteClient
      penggunaAwal={pengguna}
      namaMasjid={masjid?.nama ?? 'SiMasjid'}
    />
  )
}
