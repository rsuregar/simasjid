import { createHash } from 'node:crypto'
import type { Db } from '#/lib/db/types'
import { buatSnapshot } from './snapshot'

const CACHE_TV =
  'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'

export async function tanganiTv(
  db: Db,
  request: Request,
  nowMs: number,
): Promise<Response> {
  const snapshot = await buatSnapshot(db, nowMs)
  if (!snapshot) {
    return Response.json(
      { error: 'belum-setup' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  const body = JSON.stringify(snapshot)
  const etag = `"${createHash('sha1').update(body).digest('hex')}"`
  const headers = {
    'Cache-Control': CACHE_TV,
    'Vercel-Cache-Tag': 'tv',
    ETag: etag,
  }
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers })
  }
  return new Response(body, {
    status: 200,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  })
}
