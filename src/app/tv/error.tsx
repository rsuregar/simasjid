'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { Menghubungkan } from '#/components/tv/Menghubungkan'
import { TvKanvas } from '#/components/tv/TvKanvas'

const TUNDA_MUAT_ULANG_MS = 30_000
const subscribeKosong = () => () => {}

export default function TvError() {
  const url = useSyncExternalStore(
    subscribeKosong,
    () => window.location.href,
    () => undefined,
  )

  useEffect(() => {
    const id = window.setTimeout(() => {
      window.location.reload()
    }, TUNDA_MUAT_ULANG_MS)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <TvKanvas>
      <Menghubungkan tampilkanPetunjuk url={url} />
    </TvKanvas>
  )
}
