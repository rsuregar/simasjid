import { ZodError } from 'zod'
import { getAuth } from '#/lib/auth/auth'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { GalatRemoteError, type PenggunaRemote } from './aksi'
import { headerCorsRemote } from './cors'

export function ekstraksiBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader) return null
  const cocok = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  return cocok ? cocok[1].trim() : null
}

function parseMasjidIdRequest(request: Request): number | undefined {
  const dariHeader = request.headers.get('x-masjid-id')
  const dariQuery = new URL(request.url).searchParams.get('masjidId')
  const mentah = (dariHeader ?? dariQuery)?.trim()
  if (!mentah || !/^\d+$/.test(mentah)) return undefined
  const n = Number(mentah)
  return Number.isSafeInteger(n) && n > 0 ? n : undefined
}

export async function bacaPenggunaApiRemote(
  request: Request,
): Promise<PenggunaRemote | null> {
  const auth = await getAuth()
  const sesi = await auth.api.getSession({ headers: request.headers })
  if (!sesi) return null
  const diminta = parseMasjidIdRequest(request)
  const konteks = await bacaKonteksAdmin(db, sesi, diminta)
  if (!konteks) {
    return {
      id: sesi.user.id,
      name: sesi.user.name,
      peran: sesi.user.peran ?? [],
      nonaktifPada: sesi.user.nonaktifPada ?? null,
      masjidId: 1,
    }
  }
  return {
    id: sesi.user.id,
    name: sesi.user.name,
    peran: konteks.peranDiMasjid,
    nonaktifPada: sesi.user.nonaktifPada ?? null,
    masjidId: konteks.masjidId,
  }
}

export function jsonRemote(
  request: Request,
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...headerCorsRemote(request),
      ...extraHeaders,
    },
  })
}

export function tanganiGalatRemote(request: Request, err: unknown): Response {
  if (err instanceof GalatRemoteError) {
    return jsonRemote(
      request,
      { error: err.message, kode: err.kode },
      err.status,
    )
  }
  if (err instanceof ZodError) {
    const pertama = err.issues[0]?.message ?? 'Masukan tidak valid'
    return jsonRemote(request, { error: pertama, kode: 'validasi_gagal' }, 400)
  }
  console.error('[api/remote]', err)
  return jsonRemote(
    request,
    { error: 'Terjadi gangguan pada server', kode: 'galat_server' },
    500,
  )
}
