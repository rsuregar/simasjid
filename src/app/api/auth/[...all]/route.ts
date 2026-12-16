import { getAuth } from '#/lib/auth/auth'
import { headerCorsRemote, responsOptionsRemote } from '#/lib/remote/cors'

export const dynamic = 'force-dynamic'

function tempelCors(request: Request, res: Response): Response {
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

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  const res = await (await getAuth()).handler(request)
  return tempelCors(request, res)
}

export async function POST(request: Request) {
  const res = await (await getAuth()).handler(request)
  return tempelCors(request, res)
}
