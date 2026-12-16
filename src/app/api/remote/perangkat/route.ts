import { db } from '#/lib/db/client'
import { daftarPerangkatRemote } from '#/lib/remote/aksi'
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
    const perangkat = await daftarPerangkatRemote(db, pengguna)
    return jsonRemote(request, { perangkat })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
