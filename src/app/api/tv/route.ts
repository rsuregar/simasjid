import { db } from '#/lib/db/client'
import { headerCorsRemote, responsOptionsRemote } from '#/lib/remote/cors'
import { tanganiTv } from '#/lib/tv/api'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  const res = await tanganiTv(db, request, Date.now())
  const cors = headerCorsRemote(request)
  if (Object.keys(cors).length === 0) return res
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries(cors)) {
    headers.set(k, v)
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  })
}
