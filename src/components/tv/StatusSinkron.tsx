'use client'

import type { TokenTema } from '#/lib/tv/tema'

export type StatusSinkronProps = {
  basi: { sejak: string } | null
  t: TokenTema
}

export function StatusSinkron({ basi, t }: StatusSinkronProps) {
  if (!basi) return null

  return (
    <span
      style={{
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 22,
        fontWeight: 600,
        color: t.muted,
      }}
    >
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: 999,
          background: '#F5A623',
        }}
        aria-hidden="true"
      />
      Offline · data per {basi.sejak}
    </span>
  )
}
