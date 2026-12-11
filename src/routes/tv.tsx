import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { LayarTv } from '#/components/tv/LayarTv'
import { Menghubungkan } from '#/components/tv/Menghubungkan'
import { TvKanvas } from '#/components/tv/TvKanvas'
import { useDetik } from '#/hooks/tv/useDetik'
import { useJamServer } from '#/hooks/tv/useJamServer'
import { useRutinTv } from '#/hooks/tv/useRutinTv'
import { useSnapshot } from '#/hooks/tv/useSnapshot'
import { jamDiZona } from '#/lib/waktu/zona'
import { TEMA } from '#/lib/tv/tema'
import type { NamaTema } from '#/lib/tv/snapshot'

const TUNDA_PETUNJUK_MS = 30_000
const BATAS_BASI_MS = 15 * 60_000

export const Route = createFileRoute('/tv')({
  validateSearch: (
    search: Record<string, unknown>,
  ): { pratinjau?: string; tema?: string } => ({
    pratinjau:
      typeof search.pratinjau === 'string'
        ? search.pratinjau
        : search.pratinjau === true || typeof search.pratinjau === 'number'
          ? String(search.pratinjau)
          : undefined,
    tema: typeof search.tema === 'string' ? search.tema : undefined,
  }),
  component: HalamanTv,
  errorComponent: HalamanTvGalat,
})

function HalamanTv() {
  const search = Route.useSearch()
  const isPratinjau = search.pratinjau === '1' || search.pratinjau === 'true'

  const { snapshot, suksesTerakhir } = useSnapshot()
  const { offsetMs } = useJamServer()
  const detikMs = useDetik()
  useRutinTv(snapshot?.masjid.zonaWaktu, isPratinjau)

  const [tampilkanPetunjuk, setTampilkanPetunjuk] = useState(false)
  const [url, setUrl] = useState<string | undefined>(undefined)

  useEffect(() => {
    setUrl(window.location.href)
  }, [])

  useEffect(() => {
    if (snapshot !== null) {
      setTampilkanPetunjuk(false)
      return
    }
    const id = window.setTimeout(() => {
      setTampilkanPetunjuk(true)
    }, TUNDA_PETUNJUK_MS)
    return () => window.clearTimeout(id)
  }, [snapshot])

  const nowMs = detikMs + offsetMs

  if (!snapshot) {
    return (
      <TvKanvas nowMs={nowMs}>
        <Menghubungkan tampilkanPetunjuk={tampilkanPetunjuk} url={url} />
      </TvKanvas>
    )
  }

  const basi =
    suksesTerakhir !== null && Date.now() - suksesTerakhir > BATAS_BASI_MS
      ? {
          sejak: jamDiZona(
            suksesTerakhir + offsetMs,
            snapshot.masjid.zonaWaktu,
          ).slice(0, 5),
        }
      : null

  const temaPratinjau =
    isPratinjau && search.tema && Object.hasOwn(TEMA, search.tema)
      ? (search.tema as NamaTema)
      : null
  const snapshotTampil = temaPratinjau
    ? { ...snapshot, masjid: { ...snapshot.masjid, tema: temaPratinjau } }
    : snapshot

  return <LayarTv snapshot={snapshotTampil} nowMs={nowMs} basi={basi} />
}

function HalamanTvGalat() {
  const [url, setUrl] = useState<string | undefined>(undefined)

  useEffect(() => {
    setUrl(window.location.href)
    const id = window.setTimeout(() => {
      window.location.reload()
    }, TUNDA_PETUNJUK_MS)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <TvKanvas>
      <Menghubungkan tampilkanPetunjuk url={url} />
    </TvKanvas>
  )
}
