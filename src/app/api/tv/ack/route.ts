import { db } from '#/lib/db/client'
import { autentikasiPerangkatTv, catatAckTv } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import {
  ekstraksiBearerToken,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function POST(request: Request) {
  try {
    const token = ekstraksiBearerToken(request)
    const perangkat = await autentikasiPerangkatTv(db, token)
    if (!perangkat) {
      return jsonRemote(
        request,
        {
          error: 'Token perangkat TV tidak sah atau telah dicabut',
          kode: 'token_tidak_sah',
        },
        401,
      )
    }

    let body: unknown = {}
    const teks = await request.text()
    if (teks.trim().length > 0) {
      body = JSON.parse(teks)
    }

    const hasil = await catatAckTv(
      db,
      perangkat.id,
      perangkat.statusTerakhir,
      body,
    )
    return jsonRemote(request, hasil)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
