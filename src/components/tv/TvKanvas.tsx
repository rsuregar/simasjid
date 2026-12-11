'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { TEMA } from '#/lib/tv/tema'

const POSISI_GESER = [
  [0, 0],
  [3, 0],
  [3, 3],
  [0, 3],
] as const

const INTERVAL_GESER_MS = 600_000

export type TvKanvasProps = {
  bg?: string
  color?: string
  nowMs?: number
  children: ReactNode
}

const subscribeKosong = () => () => {}

function subscribeResize(callback: () => void) {
  window.addEventListener('resize', callback)
  return () => window.removeEventListener('resize', callback)
}

function hitungSkala(): number {
  return Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
}

function skalaServer(): number {
  return 1
}

export function TvKanvas({
  bg = TEMA.zaitun.bg,
  color = TEMA.zaitun.text,
  nowMs,
  children,
}: TvKanvasProps) {
  // Mulai dari 1 agar cocok dengan SSR, lalu skalakan lewat store setelah hidrasi.
  const skala = useSyncExternalStore(subscribeResize, hitungSkala, skalaServer)
  const terpasang = useSyncExternalStore(
    subscribeKosong,
    () => true,
    () => false,
  )
  const [tickGeser, setTickGeser] = useState(0)

  useEffect(() => {
    if (nowMs !== undefined) return
    const id = window.setInterval(() => {
      setTickGeser((v) => (v + 1) % POSISI_GESER.length)
    }, INTERVAL_GESER_MS)
    return () => window.clearInterval(id)
  }, [nowMs])

  const indeksGeser = !terpasang
    ? 0
    : nowMs !== undefined
      ? Math.floor(nowMs / INTERVAL_GESER_MS) % POSISI_GESER.length
      : tickGeser
  const [dx, dy] = POSISI_GESER[indeksGeser]

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        cursor: 'none',
      }}
    >
      <div
        data-testid="tv-kanvas"
        style={{
          position: 'relative',
          width: 1920,
          height: 1080,
          flexShrink: 0,
          overflow: 'hidden',
          background: bg,
          color,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontVariantNumeric: 'tabular-nums',
          transform: `translate(${dx}px, ${dy}px) scale(${skala})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  )
}
