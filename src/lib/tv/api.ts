import { createHash } from 'node:crypto'
import type { Db } from '#/lib/db/types'
import { bacaMasjidByParam } from '#/lib/masjid/repo'
import { tagTvMasjid } from './segarkan'
import { buatSnapshot } from './snapshot'

const CACHE_TV =
  'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'

/** Cocokkan If-None-Match, termasuk validator lemah (W/"…"), daftar, dan `*`. */
function cocokEtag(header: string | null, etag: string): boolean {
  if (!header) return false
  return header
    .split(',')
    .map((t) => t.trim().replace(/^W\//, ''))
    .some((t) => t === '*' || t === etag)
}

export async function tanganiTv(
  db: Db,
  request: Request,
  nowMs: number,
): Promise<Response> {
  const paramMasjid = new URL(request.url).searchParams.get('masjid')
  let snapshot
  let masjidId = 1
  try {
    if (paramMasjid) {
      const m = await bacaMasjidByParam(db, paramMasjid)
      if (!m) {
        return Response.json(
          { error: 'masjid-tidak-ditemukan' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        )
      }
      masjidId = m.id
    }
    snapshot = await buatSnapshot(db, nowMs, masjidId)
  } catch (err) {
    // Jangan sampai galat DB ter-cache CDN; TV tetap memakai snapshot lamanya.
    console.error('[api/tv]', err)
    return Response.json(
      { error: 'gagal' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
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
    'Vercel-Cache-Tag': tagTvMasjid(masjidId),
    ETag: etag,
  }
  if (cocokEtag(request.headers.get('if-none-match'), etag)) {
    return new Response(null, { status: 304, headers })
  }
  return new Response(body, {
    status: 200,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  })
}
