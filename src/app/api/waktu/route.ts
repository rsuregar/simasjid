import { headerCorsRemote, responsOptionsRemote } from '#/lib/remote/cors'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export function GET(request: Request) {
  return Response.json(
    { now: Date.now() },
    {
      headers: {
        'Cache-Control': 'no-store',
        ...headerCorsRemote(request),
      },
    },
  )
}
