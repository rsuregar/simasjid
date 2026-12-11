'use client'

import type { TokenTema } from '#/lib/tv/tema'
import { StatusSinkron } from './StatusSinkron'

export type TickerProps = {
  runningText: string
  basi: { sejak: string } | null
  t: TokenTema
}

export function Ticker({ runningText, basi, t }: TickerProps) {
  if (runningText.trim() === '') return null

  return (
    <footer
      data-testid="tv-ticker"
      style={{
        height: 76,
        flexShrink: 0,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        padding: '0 28px 0 0',
        borderRadius: 18,
        background: t.panel,
        border: `1px solid ${t.border}`,
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          alignSelf: 'stretch',
          display: 'flex',
          alignItems: 'center',
          padding: '0 26px',
          flexShrink: 0,
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: '0.16em',
          background: t.fill,
          color: t.onFill,
        }}
      >
        INFO
      </span>
      <p
        style={{
          margin: 0,
          flex: 1,
          minWidth: 0,
          fontSize: 30,
          fontWeight: 500,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {runningText}
      </p>
      <StatusSinkron basi={basi} t={t} />
    </footer>
  )
}
