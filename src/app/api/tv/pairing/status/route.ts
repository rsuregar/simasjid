import { db } from '#/lib/db/client'
import { ambilStatusPairingTv } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import { jsonRemote, tanganiGalatRemote } from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const kode = searchParams.get('kode') ?? ''
    const secret = request.headers.get('x-pairing-secret')
    const hasil = await ambilStatusPairingTv(db, kode, secret)
    return jsonRemote(request, hasil, 200)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
