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
  t,
  width = 900,
  height = 12,
}: BilahProgresProps) {
  const persen = `${Math.round(Math.min(1, Math.max(0, progres)) * 1000) / 10}%`
  return (
    <div
      style={{
        width,
        maxWidth: '100%',
        height,
        borderRadius: 999,
        background: t.track,
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      <div
        style={{
          width: persen,
          height: '100%',
          borderRadius: 999,
          background: t.fill,
        }}
      />
    </div>
  )
}
