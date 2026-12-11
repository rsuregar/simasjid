'use client'

import { memo } from 'react'
import type { TokenTema } from '#/lib/tv/tema'
import { StatusSinkron } from './StatusSinkron'

const TickerStyle = memo(function TickerStyle() {
  return (
    <style>{`@keyframes simasjid-ticker-scroll{from{transform:translate3d(0,0,0)}to{transform:translate3d(-50%,0,0)}}`}</style>
  )
})

export type TickerProps = {
  runningText: string
  dukaTicker?: string | null
  kecepatan?: 'lambat' | 'sedang' | 'cepat'
  basi: { sejak: string } | null
  t: TokenTema
}

function RangkaianButir({
  daftar,
  color,
}: {
  daftar: string[]
  color: string
}) {
  return (
    <>
      {daftar.map((butir, i) => (
        <span
          key={`${i}-${butir}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 36,
          }}
        >
          <span>{butir}</span>
          <BintangPemisah color={color} />
        </span>
      ))}
    </>
  )
}

export function Ticker({
  runningText,
  dukaTicker,
  kecepatan = 'sedang',
  basi,
  t,
}: TickerProps) {
  const butirRunning = runningText
    .split(/\s*(?:\||\r?\n)\s*/)
    .map((s) => s.trim())
    .filter(Boolean)
  const daftarButir = [
    ...(dukaTicker?.trim() ? [dukaTicker.trim()] : []),
    ...butirRunning,
  ]
  if (daftarButir.length === 0) return null
  const totalPanjang = daftarButir.join(' · ').length
  const faktor =
    kecepatan === 'lambat' ? 0.36 : kecepatan === 'cepat' ? 0.15 : 0.24
  const minimum =
    kecepatan === 'lambat' ? 26 : kecepatan === 'cepat' ? 12 : 18
  const durasiDetik = Math.max(minimum, Math.round(totalPanjang * faktor))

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
      <TickerStyle />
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
          data-testid="tv-ticker-track"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            alignItems: 'center',
            width: 'max-content',
            minWidth: '200%',
            whiteSpace: 'nowrap',
            willChange: 'transform',
            animation: `simasjid-ticker-scroll ${durasiDetik}s linear infinite`,
            fontSize: 30,
            fontWeight: 500,
          }}
        >
          <span
            style={{
              boxSizing: 'border-box',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 36,
              paddingRight: 36,
            }}
          >
            <RangkaianButir daftar={daftarButir} color={t.accentSolid} />
          </span>
          <span
            aria-hidden="true"
            style={{
              boxSizing: 'border-box',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 36,
              paddingRight: 36,
            }}
          >
            <RangkaianButir daftar={daftarButir} color={t.accentSolid} />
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
