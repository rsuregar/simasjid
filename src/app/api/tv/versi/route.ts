import { bacaVersiTv, hintVersiTvAktif } from '#/lib/tv/versi'

export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json(
    { aktif: hintVersiTvAktif(), v: bacaVersiTv() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
