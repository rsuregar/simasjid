function apakahDiLuarNext(err: unknown): boolean {
  const kode = (err as { code?: unknown } | null)?.code
  return (
    kode === 'ERR_MODULE_NOT_FOUND' ||
    (err instanceof Error &&
      (err.message.includes('static generation store missing') ||
        err.message.includes('Cannot find module')))
  )
}

export function tagSinyalPerangkat(perangkatId: string): string {
  return `tv-sinyal-${perangkatId}`
}

/**
 * Buang cache CDN `/api/tv/sinyal` untuk perangkat tertentu (dan tag global `tv-sinyal`).
 * Tidak pernah melempar; aman dipanggil di luar runtime Next.js.
 */
export async function segarkanSinyalTv(perangkatId?: string): Promise<void> {
  const tags = perangkatId
    ? ['tv-sinyal', tagSinyalPerangkat(perangkatId)]
    : ['tv-sinyal']

  try {
    const { revalidateTag } = await import('next/cache')
    for (const tag of tags) {
      revalidateTag(tag, { expire: 0 })
    }
  } catch (err) {
    if (!apakahDiLuarNext(err)) {
      console.error('[segarkanSinyalTv]', err)
    }
  }

  if (process.env.VERCEL) {
    try {
      const { invalidateByTag } = await import('@vercel/functions')
      for (const tag of tags) {
        await invalidateByTag(tag)
      }
    } catch (err) {
      console.error('[segarkanSinyalTv:vercel]', err)
    }
  }
}
