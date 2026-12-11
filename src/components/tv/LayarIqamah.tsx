'use client'

import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { jamDiZona } from '#/lib/waktu/zona'
import { BilahProgres } from './BilahProgres'
import { StatusSinkron } from './StatusSinkron'

export type LayarIqamahProps = {
  snapshot: TvSnapshot
  keadaan: Extract<KeadaanTv, { jenis: 'iqamah' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarIqamah({
  snapshot,
  keadaan,
  nowMs,
  basi,
  t,
}: LayarIqamahProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const jam = jamPenuh.slice(0, 5)
  const detik = jamPenuh.slice(6, 8)
  const adzanJam = jamDiZona(keadaan.adzanMs, zona).slice(0, 5)
  const iqamahJam = jamDiZona(keadaan.iqamahMs, zona).slice(0, 5)
  const hitung = formatHitungMundur(keadaan.iqamahMs - nowMs)
  const progres = hitungProgres(keadaan.adzanMs, keadaan.iqamahMs, nowMs)
  const namaWaktu = namaWaktuLabel(keadaan.waktu)

  return (
    <div
      style={{
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box',
        padding: '64px 80px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 32,
        }}
      >
        <p style={{ margin: 0, fontSize: 36, fontWeight: 700 }}>
          {snapshot.masjid.nama}
        </p>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}>
          <StatusSinkron basi={basi} t={t} />
          <p
            style={{
              margin: 0,
              fontSize: 52,
              fontWeight: 800,
              letterSpacing: '-0.02em',
            }}
          >
            {jam}
            <span style={{ fontSize: 30, fontWeight: 600, color: t.muted }}>
              :{detik}
            </span>
          </p>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: 44, fontWeight: 500, color: t.muted }}>
          Adzan {namaWaktu} telah berkumandang
        </p>
        <h2
          style={{
            margin: '28px 0 0',
            fontSize: 64,
            lineHeight: 1.1,
            fontWeight: 800,
            color: t.accent,
          }}
        >
          Iqamah dalam
        </h2>
        <p
          role="timer"
          style={{
            margin: '8px 0 0',
            fontSize: 360,
            lineHeight: 0.95,
            fontWeight: 800,
            letterSpacing: '-0.045em',
            color: t.clock,
          }}
        >
          {hitung}
        </p>
        <p style={{ margin: '40px 0 0', fontSize: 46, fontWeight: 600 }}>
          Luruskan dan rapatkan shaf
        </p>
      </main>

      <footer style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <BilahProgres progres={progres} t={t} width="100%" height={14} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 30,
            fontWeight: 600,
            color: t.muted,
          }}
        >
          <span>Adzan {adzanJam}</span>
          <span>Iqamah {iqamahJam}</span>
        </div>
      </footer>
    </div>
  )
}
