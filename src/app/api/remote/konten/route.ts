import { db } from '#/lib/db/client'
import { responsOptionsRemote } from '#/lib/remote/cors'
import {
  jalankanAksiKontenRemote,
  muatRingkasanKontenRemote,
} from '#/lib/remote/konten'
import {
  bacaPenggunaApiRemote,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export async function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const konten = await muatRingkasanKontenRemote(db, pengguna)
    return jsonRemote(request, konten)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}

export async function POST(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const body = await request.json().catch(() => null)
    const hasil = await jalankanAksiKontenRemote(db, pengguna, body)
    return jsonRemote(request, hasil)
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
