'use client'

import type { TokenTema } from '#/lib/tv/tema'
import { StatusSinkron } from './StatusSinkron'

export type TickerProps = {
  runningText: string
  dukaTicker?: string | null
  basi: { sejak: string } | null
  t: TokenTema
}

export function Ticker({ runningText, dukaTicker, basi, t }: TickerProps) {
  const bagian = [dukaTicker?.trim(), runningText.trim()].filter(
    (v): v is string => Boolean(v && v.length > 0),
  )
  if (bagian.length === 0) return null
  const teks = bagian.join(' · ')
  const durasiDetik = Math.max(16, Math.round(teks.length * 0.24))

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
      <div
        style={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          className="tv-ticker-track"
          style={{
            animationDuration: `${durasiDetik}s`,
            fontSize: 30,
            fontWeight: 500,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 36,
              paddingRight: 36,
            }}
          >
            <span>{teks}</span>
            <BintangPemisah color={t.accentSolid} />
          </span>
          <span
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 36,
              paddingRight: 36,
            }}
          >
            <span>{teks}</span>
            <BintangPemisah color={t.accentSolid} />
          </span>
        </div>
      </div>
      <StatusSinkron basi={basi} t={t} />
    </footer>
  )
}

function BintangPemisah({ color }: { color: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill={color}
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" />
    </svg>
  )
}
