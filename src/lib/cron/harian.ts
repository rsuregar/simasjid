import { createHash, timingSafeEqual } from 'node:crypto'
import type { Db } from '#/lib/db/types'
import { sinkronJadwal } from '#/lib/jadwal/sinkron'
import type { EquranClient } from '#/lib/jadwal/sinkron'
import { segarkanTv } from '#/lib/tv/segarkan'

const sha = (s: string) => createHash('sha256').update(s).digest()

/** Bandingkan lewat hash agar panjang tidak bocor dan waktunya konstan. */
function bearerValid(header: string | null, secret: string | undefined) {
  if (!secret) return false
  return timingSafeEqual(sha(header ?? ''), sha(`Bearer ${secret}`))
}

const json = (badan: unknown, status: number) =>
  new Response(JSON.stringify(badan), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  })

export async function tanganiCronHarian(
  db: Db,
  request: Request,
  secret: string | undefined,
  nowMs: number,
  client?: EquranClient,
): Promise<Response> {
  if (!bearerValid(request.headers.get('authorization'), secret))
    return json({ ok: false }, 401)
  try {
    const hasil = await sinkronJadwal(db, nowMs, client)
    await segarkanTv()
    return json({ ok: true, hasil }, 200)
  } catch (err) {
    console.error('[cron harian]', err)
    return json({ ok: false }, 500)
  }
}
