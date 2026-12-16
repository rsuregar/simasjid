import { db } from '#/lib/db/client'
import { riwayatPerintahRemote } from '#/lib/remote/aksi'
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

export async function GET(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const { searchParams } = new URL(request.url)
    const perangkatId = searchParams.get('perangkatId') ?? undefined
    const riwayat = await riwayatPerintahRemote(db, pengguna, perangkatId)
    return jsonRemote(request, { riwayat })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
