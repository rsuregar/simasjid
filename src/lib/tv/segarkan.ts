import { naikkanVersiTv } from './versi'

function apakahDiLuarNext(err: unknown): boolean {
  const kode = (err as { code?: unknown } | null)?.code
  return (
    kode === 'ERR_MODULE_NOT_FOUND' ||
    (err instanceof Error &&
      (err.message.includes('static generation store missing') ||
        err.message.includes('Cannot find module')))
  )
}

export function tagTvMasjid(masjidId: number = 1): string {
  return masjidId === 1 ? 'tv' : `tv-${masjidId}`
}

/** Buang cache `/api/tv` (dan halaman publik terkait). Tidak pernah melempar; aman di luar runtime Next.js. */
export async function segarkanTv(masjidId?: number): Promise<void> {
  // Sinyal instan untuk TV (lihat versi.ts); sinkron dan tidak pernah melempar.
  naikkanVersiTv()
  const tags =
    masjidId !== undefined && masjidId !== 1
      ? [tagTvMasjid(masjidId), 'tv']
      : ['tv']

  try {
    const { revalidateTag } = await import('next/cache')
    for (const tag of tags) {
      revalidateTag(tag, { expire: 0 })
    }
  } catch (err) {
    if (!apakahDiLuarNext(err)) {
      console.error('[segarkanTv]', err)
    }
  }

  if (process.env.VERCEL) {
    try {
      const { invalidateByTag } = await import('@vercel/functions')
      for (const tag of tags) {
        await invalidateByTag(tag)
      }
    } catch (err) {
      console.error('[segarkanTv:vercel]', err)
    }
  }
}
