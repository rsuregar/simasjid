'use client'

import type { TokenTema } from '#/lib/tv/tema'

export type JamBesarProps = {
  jam: string
  detik: string
  t: TokenTema
}

export function JamBesar({ jam, detik, t }: JamBesarProps) {
  return (
    <p
      style={{
        margin: 0,
        display: 'flex',
        alignItems: 'baseline',
        gap: 14,
        lineHeight: 0.88,
      }}
    >
      <span
        style={{
          fontSize: 300,
          fontWeight: 800,
          letterSpacing: '-0.04em',
          color: t.clock,
        }}
      >
        {jam}
      </span>
      <span
        style={{
          fontSize: 104,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: t.muted,
        }}
      >
        {detik}
      </span>
    </p>
  )
}
