'use client'

import type { TokenTema } from '#/lib/tv/tema'

export type BilahProgresProps = {
  progres: number
  t: TokenTema
  width?: number | string
  height?: number
}

export function BilahProgres({
  progres,
  width = 900,
  height = 12,
}: BilahProgresProps) {
  const persen = `${Math.round(Math.min(1, Math.max(0, progres)) * 1000) / 10}%`
  return (
    <div
      className="max-w-full rounded-full overflow-hidden bg-tv-track"
      style={{ width, height }}
      aria-hidden="true"
    >
      <div
        className="h-full rounded-full bg-tv-fill"
        style={{ width: persen }}
      />
    </div>
  )
}
