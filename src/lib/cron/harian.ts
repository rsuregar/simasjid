import { createHash, timingSafeEqual } from 'node:crypto'
import type { Db } from '#/lib/db/types'
import { sinkronJadwal } from '#/lib/jadwal/sinkron'
import type { EquranClient, HasilSinkron } from '#/lib/jadwal/sinkron'
import { daftarSemuaMasjid } from '#/lib/masjid/repo'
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
    const semua = await daftarSemuaMasjid(db)
    if (semua.length === 0) {
      throw new Error('Masjid belum diatur')
    }
    const perMasjid: Array<{
      masjidId: number
      slug: string
      hasil: HasilSinkron
    }> = []
    for (const m of semua) {
      const hasil = await sinkronJadwal(db, nowMs, client, m.id)
      await segarkanTv(m.id)
      perMasjid.push({ masjidId: m.id, slug: m.slug, hasil })
    }
    return json({ ok: true, hasil: perMasjid[0]!.hasil, perMasjid }, 200)
  } catch (err) {
    console.error('[cron harian]', err)
    return json({ ok: false }, 500)
  }
}
