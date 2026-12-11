import { db } from '#/lib/db/client'
import { tanganiTv } from '#/lib/tv/api'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return tanganiTv(db, request, Date.now())
}
