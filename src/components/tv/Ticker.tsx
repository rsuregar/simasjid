'use client'

import { memo } from 'react'
import type { GayaTema, TokenTema } from '#/lib/tv/tema'
import { IkonMegafonTv } from './IkonWaktuSalat'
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
  const gaya: GayaTema = t.gaya ?? 'klasik'

  if (gaya === 'raudhah') {
    return (
      <footer
        data-testid="tv-ticker"
        className="h-20 shrink-0 box-border flex items-center gap-6 px-6 rounded-[24px] overflow-hidden border-2 border-[#D8AD4C]/60 bg-tv-fill text-[#FAF8F0] shadow-[0_10px_28px_rgba(12,74,47,0.28)]"
      >
        <TickerStyle />
        <span className="flex items-center gap-3 py-2 px-5 shrink-0 rounded-full bg-[#E9C462] text-[#0A3421] text-[22px] font-extrabold tracking-[0.1em]">
          <IkonMegafonTv color="#0A3421" size={24} />
          <span>INFO MASJID</span>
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
              <RangkaianButir daftar={daftarButir} color="#F7D674" />
            </span>
            <span
              aria-hidden="true"
              className="box-border inline-flex items-center justify-start gap-9 pr-9"
            >
              <RangkaianButir daftar={daftarButir} color="#F7D674" />
            </span>
          </div>
        </div>
        <StatusSinkron basi={basi} />
      </footer>
    )
  }

  if (gaya === 'fajar') {
    return (
      <footer
        data-testid="tv-ticker"
        className="h-18 shrink-0 box-border flex items-center gap-6 pr-6 pl-0 rounded-[20px] overflow-hidden bg-[#152C46] text-[#F5F8FC] shadow-[0_10px_24px_rgba(21,44,70,0.2)]"
      >
        <TickerStyle />
        <span className="flex items-center gap-2.5 py-0 px-6 shrink-0 self-stretch text-[21px] font-extrabold tracking-[0.12em] bg-tv-fill text-white">
          <IkonMegafonTv color="#FFFFFF" size={22} />
          <span>INFO</span>
        </span>
        <div className="flex-1 min-w-0 overflow-hidden flex items-center">
          <div
            data-testid="tv-ticker-track"
            className="grid grid-cols-2 items-center min-w-[200%] w-max shrink-0 whitespace-nowrap will-change-transform text-[28px] font-medium"
            style={{
              animation: `simasjid-ticker-scroll ${durasiDetik}s linear infinite`,
            }}
          >
            <span className="box-border inline-flex items-center justify-start gap-9 pr-9">
              <RangkaianButir daftar={daftarButir} color="#F6B77B" />
            </span>
            <span
              aria-hidden="true"
              className="box-border inline-flex items-center justify-start gap-9 pr-9"
            >
              <RangkaianButir daftar={daftarButir} color="#F6B77B" />
            </span>
          </div>
        </div>
        <StatusSinkron basi={basi} />
      </footer>
    )
  }

  return (
    <footer
      data-testid="tv-ticker"
      className={
        gaya === 'qibla'
          ? 'h-18 shrink-0 box-border flex items-center gap-6 pt-0 pr-7 pb-0 pl-0 rounded-xl bg-tv-panel overflow-hidden border border-tv-border'
          : 'h-19 shrink-0 box-border flex items-center gap-6 pt-0 pr-7 pb-0 pl-0 rounded-[18px] bg-tv-panel overflow-hidden border border-tv-border'
      }
    >
      <TickerStyle />
      <span className="flex items-center gap-2.5 py-0 px-6.5 shrink-0 self-stretch text-[22px] font-extrabold tracking-[0.16em] bg-tv-fill text-tv-on-fill">
        {gaya === 'qibla' && (
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full bg-tv-on-fill"
          />
        )}
        <span>INFO</span>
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
