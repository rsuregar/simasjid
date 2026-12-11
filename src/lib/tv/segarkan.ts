function apakahDiLuarNext(err: unknown): boolean {
  const kode = (err as { code?: unknown } | null)?.code
  return (
    kode === 'ERR_MODULE_NOT_FOUND' ||
    (err instanceof Error &&
      (err.message.includes('static generation store missing') ||
        err.message.includes('Cannot find module')))
  )
}

/** Buang cache `/api/tv`. Tidak pernah melempar; aman dipanggil di luar runtime Next.js. */
export async function segarkanTv(): Promise<void> {
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag('tv', { expire: 0 })
  } catch (err) {
    if (!apakahDiLuarNext(err)) {
      console.error('[segarkanTv]', err)
    }
  }

  if (process.env.VERCEL) {
    try {
      const { invalidateByTag } = await import('@vercel/functions')
      await invalidateByTag('tv')
    } catch (err) {
      console.error('[segarkanTv:vercel]', err)
    }
  }
}
