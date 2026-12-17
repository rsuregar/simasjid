'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { LayarTv } from '#/components/tv/LayarTv'
import { Menghubungkan } from '#/components/tv/Menghubungkan'
import { TvKanvas } from '#/components/tv/TvKanvas'
import { useDetik } from '#/hooks/tv/useDetik'
import { useJamServer } from '#/hooks/tv/useJamServer'
import { useRutinTv } from '#/hooks/tv/useRutinTv'
import { useSnapshot } from '#/hooks/tv/useSnapshot'
import type { NamaTema } from '#/lib/tv/snapshot'
import { TEMA } from '#/lib/tv/tema'
import { jamDiZona } from '#/lib/waktu/zona'

const TUNDA_PETUNJUK_MS = 30_000
const BATAS_BASI_MS = 15 * 60_000

const subscribeKosong = () => () => {}

export function TvClient({
  pratinjau,
  tema,
  masjid,
}: {
  pratinjau?: string
  tema?: string
  masjid?: string
}) {
  const isPratinjau = pratinjau === '1' || pratinjau === 'true'

  const { snapshot, suksesTerakhir } = useSnapshot(masjid, { hint: true })
  const { offsetMs } = useJamServer()
  const detikMs = useDetik()
  useRutinTv(snapshot?.masjid.zonaWaktu, isPratinjau)

  const [petunjukAktif, setPetunjukAktif] = useState(false)
  const url = useSyncExternalStore(
    subscribeKosong,
    () => window.location.href,
    () => undefined,
  )

  useEffect(() => {
    if (snapshot !== null) return
    const id = window.setTimeout(() => {
      setPetunjukAktif(true)
    }, TUNDA_PETUNJUK_MS)
    return () => window.clearTimeout(id)
  }, [snapshot])

  const tampilkanPetunjuk = snapshot === null && petunjukAktif
  const nowMs = detikMs + offsetMs
  const temaPratinjau =
    isPratinjau && tema && Object.hasOwn(TEMA, tema) ? (tema as NamaTema) : null

  if (!snapshot) {
    const tPratinjau = temaPratinjau ? TEMA[temaPratinjau] : undefined
    return (
      <TvKanvas tema={tPratinjau} nowMs={nowMs}>
        <Menghubungkan tampilkanPetunjuk={tampilkanPetunjuk} url={url} />
      </TvKanvas>
    )
  }

  const basi =
    suksesTerakhir !== null && detikMs - suksesTerakhir > BATAS_BASI_MS
      ? {
          sejak: jamDiZona(
            suksesTerakhir + offsetMs,
            snapshot.masjid.zonaWaktu,
          ).slice(0, 5),
        }
      : null

  const snapshotTampil = temaPratinjau
    ? { ...snapshot, masjid: { ...snapshot.masjid, tema: temaPratinjau } }
    : snapshot

  return (
    <LayarTv
      snapshot={snapshotTampil}
      nowMs={nowMs}
      basi={basi}
      sebagaiPratinjau={isPratinjau}
    />
  )
}
