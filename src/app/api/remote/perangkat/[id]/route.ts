import { db } from '#/lib/db/client'
import {
  cabutPerangkatRemote,
  ubahNamaPerangkatRemote,
} from '#/lib/remote/aksi'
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

export async function PATCH(
  request: Request,
  konteks: { params: Promise<{ id: string }> },
) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const { id } = await konteks.params
    const body: unknown = await request.json()
    const hasil = await ubahNamaPerangkatRemote(db, pengguna, id, body)
    return jsonRemote(request, hasil)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}

export async function DELETE(
  request: Request,
  konteks: { params: Promise<{ id: string }> },
) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const { id } = await konteks.params
    const hasil = await cabutPerangkatRemote(db, pengguna, id)
    return jsonRemote(request, hasil)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
