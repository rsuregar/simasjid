import { db } from '#/lib/db/client'
import { mulaiPairingTv } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import { ambilIpPermintaan, periksaBatasLaju } from '#/lib/remote/rate-limit'
import { jsonRemote, tanganiGalatRemote } from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

const MAKS_PAIRING_PER_JAM = 10
const JENDELA_SATU_JAM_MS = 60 * 60_000

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function POST(request: Request) {
  const ip = ambilIpPermintaan(request)
  const batas = periksaBatasLaju(
    `pairing:${ip}`,
    MAKS_PAIRING_PER_JAM,
    JENDELA_SATU_JAM_MS,
  )
  if (!batas.diizinkan) {
    return jsonRemote(
      request,
      {
        error: 'Terlalu banyak permintaan kode pairing. Coba lagi nanti.',
        kode: 'batas_laju',
      },
      429,
      { 'Retry-After': String(batas.ulangSetelahDetik) },
    )
  }

  try {
    let body: unknown = {}
    const teks = await request.text()
    if (teks.trim().length > 0) {
      body = JSON.parse(teks)
    }
    const hasil = await mulaiPairingTv(db, body)
    return jsonRemote(request, hasil, 201)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
