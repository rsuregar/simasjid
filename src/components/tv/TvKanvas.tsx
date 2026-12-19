'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { TEMA, varsTema } from '#/lib/tv/tema'
import type { TokenTema } from '#/lib/tv/tema'
import { OrnamenTemaTv } from './OrnamenTemaTv'

const POSISI_GESER = [
  [0, 0],
  [3, 0],
  [3, 3],
  [0, 3],
] as const

const INTERVAL_GESER_MS = 600_000

export type TvKanvasProps = {
  tema?: TokenTema
  nowMs?: number
  fotoLatarUrl?: string | null
  isFotoTema?: boolean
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
  tema = TEMA.zaitun,
  nowMs,
  fotoLatarUrl,
  isFotoTema = false,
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
      className={
        isFotoTema && fotoLatarUrl
          ? 'fixed inset-0 bg-black flex items-center justify-center overflow-hidden cursor-none'
          : 'fixed inset-0 bg-tv-bg flex items-center justify-center overflow-hidden cursor-none'
      }
      style={varsTema(tema)}
    >
      <div
        data-testid="tv-kanvas"
        className="relative w-480 h-270 shrink-0 overflow-hidden bg-tv-bg text-tv-text font-tv tabular-nums"
        style={{
          ...varsTema(tema),
          // Gunakan CSS `zoom` agar WebView/Chromium merasterisasi font & SVG langsung
          // di resolusi fisik akhir (tajam di TV 720p/1080p) ketimbang downscale tekstur.
          zoom: skala,
          ...(dx || dy ? { transform: `translate(${dx}px, ${dy}px)` } : {}),
        }}
      >
        {isFotoTema && fotoLatarUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fotoLatarUrl}
              alt=""
              data-testid="tv-foto-latar"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 [background:linear-gradient(180deg,_rgba(10,12,10,0.72)_0%,_rgba(10,12,10,0.86)_100%)]"
            />
          </>
        ) : (
          <OrnamenTemaTv gaya={tema.gaya} t={tema} />
        )}
        <div className="relative z-1 w-full h-full">{children}</div>
      </div>
    </div>
  )
}
