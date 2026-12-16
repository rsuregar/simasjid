import { ambilSesi } from '#/lib/auth/sesi'
import { punyaPeran } from '#/lib/auth/peran'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { RemoteClient } from './RemoteClient'

export const dynamic = 'force-dynamic'

export default async function RemotePage() {
  const [sesi, masjid] = await Promise.all([ambilSesi(), bacaMasjid(db)])

  const pengguna = sesi
    ? {
        id: sesi.user.id,
        nama: sesi.user.name,
        email: sesi.user.email,
        peran: sesi.user.peran ?? [],
        diizinkan: punyaPeran(
          {
            peran: sesi.user.peran ?? [],
            nonaktifPada: sesi.user.nonaktifPada ?? null,
          },
          'admin',
          'editor',
        ),
        adalahAdmin: punyaPeran(
          {
            peran: sesi.user.peran ?? [],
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
