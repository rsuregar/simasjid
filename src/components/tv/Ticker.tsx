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
        <span key={`${i}-${butir}`} className="inline-flex items-center gap-9">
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
  const minimum = kecepatan === 'lambat' ? 26 : kecepatan === 'cepat' ? 12 : 18
  const durasiDetik = Math.max(minimum, Math.round(totalPanjang * faktor))

  return (
    <footer
      data-testid="tv-ticker"
      className="h-19 shrink-0 box-border flex items-center gap-6 pt-0 pr-7 pb-0 pl-0 rounded-[18px] bg-tv-panel overflow-hidden border border-tv-border"
    >
      <TickerStyle />
      <span className="flex items-center py-0 px-6.5 shrink-0 self-stretch text-[22px] font-extrabold tracking-[0.16em] bg-tv-fill text-tv-on-fill">
        INFO
      </span>
      <div className="flex-1 min-w-0 overflow-hidden flex items-center">
        <div
          data-testid="tv-ticker-track"
          className="grid grid-cols-2 items-center min-w-[200%] w-max shrink-0 whitespace-nowrap will-change-transform text-3xl font-medium"
          style={{
            animation: `simasjid-ticker-scroll ${durasiDetik}s linear infinite`,
          }}
        >
          <span className="box-border inline-flex items-center justify-start gap-9 pr-9">
            <RangkaianButir daftar={daftarButir} color={t.accentSolid} />
          </span>
          <span
            aria-hidden="true"
            className="box-border inline-flex items-center justify-start gap-9 pr-9"
          >
            <RangkaianButir daftar={daftarButir} color={t.accentSolid} />
          </span>
        </div>
      </div>
      <StatusSinkron basi={basi} />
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
      className="shrink-0"
    >
      <path d="M12 1.5l2.6 7.9 7.9 2.6-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" />
    </svg>
  )
}
