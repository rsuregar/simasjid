'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvPengumumanDuka, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarDukaProps = {
  snapshot: TvSnapshot
  duka: TvPengumumanDuka
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarDuka({
  snapshot,
  duka,
  besok,
  keadaan,
  nowMs,
  basi,
  t,
}: LayarDukaProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)

  return (
    <div
      data-testid="layar-duka"
      style={{
        position: 'absolute',
        inset: 0,
        boxSizing: 'border-box',
        padding: '64px 80px',
        background: '#0F1211',
        color: '#EEF2F0',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 20,
        }}
      >
        <p
          lang="ar"
          dir="rtl"
          style={{
            margin: 0,
            fontFamily: "'Amiri', serif",
            fontSize: 60,
            lineHeight: 1.5,
            color: '#D8C7A0',
          }}
        >
          إِنَّا لِلَّٰهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ
        </p>
        <p
          style={{
            margin: 0,
            fontSize: 32,
            fontWeight: 600,
            color: '#A6B2AD',
          }}
        >
          Innalillahi wa inna ilaihi raji&apos;un
        </p>
        <p
          style={{
            margin: '16px 0 0',
            fontSize: 34,
            fontWeight: 500,
            color: '#A6B2AD',
          }}
        >
          Telah berpulang ke rahmatullah
        </p>
        <h1
          style={{
            margin: 0,
            fontSize: 74,
            lineHeight: 1.15,
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: '-0.02em',
          }}
        >
          {duka.namaAlmarhum}
        </h1>
        {duka.keteranganDuka && (
          <p
            style={{
              margin: 0,
              fontSize: 34,
              fontWeight: 600,
              color: '#D4DCD9',
            }}
          >
            {duka.keteranganDuka}
          </p>
        )}
        <p
          style={{
            margin: '8px 0 0',
            fontSize: 36,
            lineHeight: 1.45,
            color: '#C5CECA',
            maxWidth: 1400,
          }}
        >
          {duka.isi}
        </p>
      </main>

      <footer
        style={{
          paddingTop: 28,
          borderTop: '1px solid rgba(238,242,240,0.14)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 32,
        }}
      >
        <span style={{ fontSize: 28, color: '#9BA8A3', fontWeight: 500 }}>
          Kabar duka · {snapshot.masjid.nama}
        </span>

        <div style={{ display: 'flex', alignItems: 'baseline', gap: 36 }}>
          <StatusSinkron basi={basi} t={t} />
          <span style={{ fontSize: 30, fontWeight: 600, color: '#D8C7A0' }}>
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
