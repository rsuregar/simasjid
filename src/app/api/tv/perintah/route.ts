import { db } from '#/lib/db/client'
import { ambilPerintahTv, autentikasiPerangkatTv } from '#/lib/remote/aksi'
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

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url)
    const setelahRaw = Number(searchParams.get('setelah') ?? '0')
    const setelah =
      Number.isFinite(setelahRaw) && setelahRaw > 0 ? Math.floor(setelahRaw) : 0

    const perintah = await ambilPerintahTv(db, perangkat.id, setelah)
    return jsonRemote(request, {
      perangkatId: perangkat.id,
      versiPerintah: perangkat.versiPerintah,
      perintah,
    })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
