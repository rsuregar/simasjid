import { TvClient } from './TvClient'

export default async function TvPage({
  searchParams,
}: {
  searchParams: Promise<{ pratinjau?: string; tema?: string; masjid?: string }>
}) {
  const sp = await searchParams
  return (
    <TvClient pratinjau={sp.pratinjau} tema={sp.tema} masjid={sp.masjid} />
  )
}
