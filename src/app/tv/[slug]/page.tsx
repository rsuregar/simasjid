import { notFound } from 'next/navigation'
import { db } from '#/lib/db/client'
import { bacaMasjidBySlug } from '#/lib/masjid/repo'
import { TvClient } from '../TvClient'

export const dynamic = 'force-dynamic'

export default async function TvMasjidSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ pratinjau?: string; tema?: string }>
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams])
  const m = await bacaMasjidBySlug(db, slug)
  if (!m) notFound()
  return <TvClient pratinjau={sp.pratinjau} tema={sp.tema} masjid={m.slug} />
}
