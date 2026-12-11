'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvPengumumanDarurat, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarDaruratProps = {
  snapshot: TvSnapshot
  darurat: TvPengumumanDarurat
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarDarurat({
  snapshot,
  darurat,
  besok,
  keadaan,
  nowMs,
  basi,
  t,
}: LayarDaruratProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const selesaiMs = Date.parse(darurat.selesai)
  const selesaiJam = !Number.isNaN(selesaiMs)
    ? jamDiZona(selesaiMs, zona).slice(0, 5)
    : ''
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)

  return (
    <div
      data-testid="layar-darurat"
      style={{
        position: 'absolute',
        inset: 0,
        boxSizing: 'border-box',
        background: '#15110A',
        color: '#F5EFE2',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          background: '#FFB31F',
          color: '#1C1300',
          padding: '28px 80px',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          flexShrink: 0,
        }}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span
          style={{
            fontSize: 30,
            fontWeight: 800,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
          }}
        >
          PENGUMUMAN PENTING
        </span>
      </header>

      <main
        style={{
          flex: 1,
          minHeight: 0,
          padding: '64px 80px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 32,
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 74,
            lineHeight: 1.12,
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: '-0.02em',
          }}
        >
          {darurat.judul}
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: 44,
            lineHeight: 1.4,
            fontWeight: 500,
            color: '#E7DFCE',
            maxWidth: 1560,
          }}
        >
          {darurat.isi}
        </p>
      </main>

      <footer
        style={{
          padding: '32px 80px 48px',
          borderTop: '1px solid rgba(255,179,31,0.22)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 32,
        }}
      >
        <span style={{ fontSize: 28, color: '#C9BEA8', fontWeight: 500 }}>
          {selesaiJam
            ? `Ditampilkan sampai ${selesaiJam} · ${snapshot.masjid.nama}`
            : snapshot.masjid.nama}
        </span>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 36 }}>
          <StatusSinkron basi={basi} t={t} />
          <span style={{ fontSize: 30, fontWeight: 600, color: '#FFB31F' }}>
            Menuju {namaTarget} · {hitungMundur}
          </span>
          <span
            style={{
              fontSize: 56,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: '-0.02em',
            }}
          >
            {jam}
          </span>
        </div>
      </footer>
    </div>
  )
}
