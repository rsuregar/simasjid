/** Buang cache CDN `/api/tv`. Tidak pernah melempar; di luar Vercel tidak berbuat apa-apa. */
export async function segarkanTv(): Promise<void> {
  if (!process.env.VERCEL) return
  try {
    const { invalidateByTag } = await import('@vercel/functions')
    await invalidateByTag('tv')
  } catch (err) {
    console.error('[segarkanTv]', err)
  }
}
