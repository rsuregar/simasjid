import { hentikanPengumuman } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { pastikanPenggunaRemote } from '#/lib/remote/aksi'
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
    const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
    const body = (await request.json()) as { id?: unknown }
    await hentikanPengumuman(db, aktor, body.id)
    return jsonRemote(request, { ok: true })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
