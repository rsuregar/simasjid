import { createHash } from 'node:crypto'
import { db } from '#/lib/db/client'
import { bacaSinyalTv } from '#/lib/remote/aksi'
import { headerCorsRemote, responsOptionsRemote } from '#/lib/remote/cors'
import { tagSinyalPerangkat } from '#/lib/remote/segarkan-sinyal'

export const dynamic = 'force-dynamic'

const CACHE_SINYAL =
  'public, max-age=0, s-maxage=3600, stale-while-revalidate=60'

function cocokEtag(header: string | null, etag: string): boolean {
  if (!header) return false
  return header
    .split(',')
    .map((t) => t.trim().replace(/^W\//, ''))
    .some((t) => t === '*' || t === etag)
}

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const perangkatId = searchParams.get('perangkat') ?? ''
  const cors = headerCorsRemote(request)

  const sinyal = await bacaSinyalTv(db, perangkatId)
  if (!sinyal) {
    return Response.json(
      { error: 'Perangkat TV tidak ditemukan', kode: 'tidak_ditemukan' },
      { status: 404, headers: { 'Cache-Control': 'no-store', ...cors } },
    )
  }

  const body = JSON.stringify(sinyal)
  const etag = `"${createHash('sha1').update(body).digest('hex')}"`
  const headers: Record<string, string> = {
    'Cache-Control': CACHE_SINYAL,
    'Vercel-Cache-Tag': `tv-sinyal,${tagSinyalPerangkat(perangkatId)}`,
    ETag: etag,
    ...cors,
  }

  if (cocokEtag(request.headers.get('if-none-match'), etag)) {
    return new Response(null, { status: 304, headers })
  }

  return new Response(body, {
    status: 200,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  })
}
