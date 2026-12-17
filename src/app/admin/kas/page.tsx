import { db } from '#/lib/db/client'
import { muatHalamanKas } from '#/lib/kas/baca'
import { bacaMasjid } from '#/lib/masjid/repo'
import { wajibPeranAtauRedirect } from '../akses'
import { KasClient } from './KasClient'

export const dynamic = 'force-dynamic'

function parseIdOpsional(nilai: string | undefined): number | undefined {
  if (!nilai || !/^\d+$/.test(nilai)) return undefined
  const n = Number(nilai)
  return Number.isSafeInteger(n) && n > 0 ? n : undefined
}

async function muatData(
  pengguna: { peran: string[]; nonaktifPada: Date | null; masjidId: number },
  query: { bulan?: string; posId?: number; kategoriId?: number },
) {
  return muatHalamanKas(db, pengguna, query, Date.now())
}

export default async function KasAdminPage({
  searchParams,
}: {
  searchParams: Promise<{
    bulan?: string
    posId?: string
    kategoriId?: string
  }>
}) {
  const params = await searchParams
  const sesi = await wajibPeranAtauRedirect('admin', 'bendahara')
  const peran = sesi.user.peran ?? []
  const pengguna = {
    peran,
    nonaktifPada: sesi.user.nonaktifPada ?? null,
    masjidId: sesi.masjidId,
  }

  const posTerpilih = parseIdOpsional(params.posId)
  const kategoriTerpilih = parseIdOpsional(params.kategoriId)
  const [data, masjid] = await Promise.all([
    muatData(pengguna, {
      bulan: params.bulan,
      posId: posTerpilih,
      kategoriId: kategoriTerpilih,
    }),
    bacaMasjid(db, sesi.masjidId),
  ])

  return (
    <KasClient
      data={data}
      namaMasjid={masjid?.nama ?? 'Masjid'}
      alamatMasjid={masjid?.alamat ?? undefined}
      bisaUbahSaldoAwal={peran.includes('admin') || peran.includes('owner')}
      posTerpilih={posTerpilih}
      kategoriTerpilih={kategoriTerpilih}
    />
  )
}
