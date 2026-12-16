import { db } from '#/lib/db/client'
import { konfirmasiPairingTv } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import {
  bacaPenggunaApiRemote,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function POST(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const body: unknown = await request.json()
    const hasil = await konfirmasiPairingTv(db, pengguna, body)
    return jsonRemote(request, hasil, 201)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
