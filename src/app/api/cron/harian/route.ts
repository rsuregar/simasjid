import { tanganiCronHarian } from '#/lib/cron/harian'
import { db } from '#/lib/db/client'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return tanganiCronHarian(db, request, process.env.CRON_SECRET, Date.now())
}
