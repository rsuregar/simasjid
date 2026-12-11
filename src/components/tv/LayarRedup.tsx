'use client'

import type { KeadaanTv } from '#/lib/tv/keadaan'
import { namaWaktuLabel } from '#/lib/tv/progres'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarRedupProps = {
  snapshot: TvSnapshot
  keadaan: Extract<KeadaanTv, { jenis: 'salat' | 'jumat' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarRedup({
  snapshot,
  keadaan,
  nowMs,
  basi,
  t,
}: LayarRedupProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const tanggal = tanggalDiZona(nowMs, zona)
  const isJumat = keadaan.jenis === 'jumat'
  const judul = isJumat
    ? 'Khutbah Jumat sedang berlangsung'
    : `Salat ${namaWaktuLabel(keadaan.waktu)} sedang berlangsung`
  const pesan = isJumat
    ? 'Dengarkan khutbah, mohon tidak berbicara'
    : 'Mohon matikan atau senyapkan HP'

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        boxSizing: 'border-box',
        padding: '64px 80px',
        display: 'flex',
        flexDirection: 'column',
        background: t.dim,
        color: '#8E9A9C',
      }}
    >
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          textAlign: 'center',
        }}
      >
        {isJumat && (
          <p
            style={{
              margin: 0,
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            {formatTanggalPanjang(tanggal)}
          </p>
        )}
        <h1
          style={{
            margin: 0,
            fontSize: 60,
            lineHeight: 1.15,
            fontWeight: 700,
            color: '#C3CCCE',
          }}
        >
          {judul}
        </h1>
        <p style={{ margin: 0, fontSize: 40, lineHeight: 1.3 }}>{pesan}</p>
        {isJumat && snapshot.petugasJumat?.khatib && (
          <p
            style={{
              margin: '8px 0 0',
              fontSize: 34,
              lineHeight: 1.3,
              fontWeight: 600,
              color: '#C3CCCE',
            }}
          >
            Khatib: {snapshot.petugasJumat.khatib}
          </p>
        )}
      </main>

      <footer
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          fontSize: 28,
        }}
      >
        <span>{snapshot.masjid.nama}</span>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
          <StatusSinkron basi={basi} t={t} />
          <span style={{ fontSize: 40, fontWeight: 700 }}>{jam}</span>
        </div>
      </footer>
    </div>
  )
}
