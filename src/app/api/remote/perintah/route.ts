import { db } from '#/lib/db/client'
import { kirimPerintahRemote } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import { periksaBatasLaju } from '#/lib/remote/rate-limit'
import {
  bacaPenggunaApiRemote,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

const MAKS_PERINTAH_PER_MENIT = 30
const JENDELA_SATU_MENIT_MS = 60_000

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function POST(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    if (pengguna) {
      const batas = periksaBatasLaju(
        `perintah:${pengguna.id}`,
        MAKS_PERINTAH_PER_MENIT,
        JENDELA_SATU_MENIT_MS,
      )
      if (!batas.diizinkan) {
        return jsonRemote(
          request,
          {
            error:
              'Terlalu banyak perintah dikirim dalam 1 menit. Tunggu sebentar.',
            kode: 'batas_laju',
          },
          429,
          { 'Retry-After': String(batas.ulangSetelahDetik) },
        )
      }
    }

    const body: unknown = await request.json()
    const hasil = await kirimPerintahRemote(db, pengguna, body)
    if (!hasil.ok) {
      return jsonRemote(request, hasil, 409)
    }
    return jsonRemote(request, hasil, 201)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
