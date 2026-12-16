import { db } from '#/lib/db/client'
import { perpanjangSesiRemote } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import { SkemaSesiRemote } from '#/lib/remote/skema'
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
    const { perangkatId } = SkemaSesiRemote.parse(body)
    const hasil = await perpanjangSesiRemote(db, pengguna, perangkatId)
    return jsonRemote(request, hasil)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
