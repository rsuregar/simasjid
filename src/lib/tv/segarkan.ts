/** Buang cache `/api/tv`. Tidak pernah melempar; aman dipanggil di luar runtime Next.js. */
export async function segarkanTv(): Promise<void> {
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag('tv', { expire: 0 })
  } catch (err) {
    const kode = (err as { code?: unknown } | null)?.code
    if (
      kode === 'ERR_MODULE_NOT_FOUND' ||
      (err instanceof Error &&
        (err.message.includes('static generation store missing') ||
          err.message.includes('Cannot find module')))
    ) {
      return
    }
    console.error('[segarkanTv]', err)
  }
}
