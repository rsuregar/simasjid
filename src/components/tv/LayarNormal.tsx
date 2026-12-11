'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import type { SlidePanel } from '#/lib/tv/siklus'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { BarisJadwal } from './BarisJadwal'
import { BilahProgres } from './BilahProgres'
import { JamBesar } from './JamBesar'
import { PanelInfo } from './PanelInfo'
import type { KontrolMurottalProps } from './PanelInfo'
import { StatusSinkron } from './StatusSinkron'
import { Ticker } from './Ticker'

export type LayarNormalProps = {
  snapshot: TvSnapshot
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  basi: { sejak: string } | null
  t: TokenTema
  slides?: SlidePanel[]
  slideIndex?: number
  dukaTicker?: string | null
  sebagaiPratinjau?: boolean
  kontrolMurottal?: KontrolMurottalProps
}

export function LayarNormal({
  snapshot,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  basi,
  t,
  slides = [],
  slideIndex = 0,
  dukaTicker = null,
  sebagaiPratinjau = false,
  kontrolMurottal,
}: LayarNormalProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const jam = jamPenuh.slice(0, 5)
  const detik = jamPenuh.slice(6, 8)
  const hijri = formatHijriah(hariIni.tanggal, snapshot.masjid.koreksiHijriah)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const isMenjelang = keadaan.jenis === 'menjelang'
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const labelTarget = isMenjelang
    ? `Adzan ${namaTarget} dalam`
    : ramadan && !isBesok && keadaan.berikutnya.waktu === 'maghrib'
      ? 'Menuju berbuka'
      : `Menuju ${namaTarget}`
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)
  const progres = hitungProgres(
    keadaan.sebelumnyaMs,
    keadaan.berikutnya.ms,
    nowMs,
  )
  const punyaTicker =
    Boolean(dukaTicker?.trim()) ||
    snapshot.pengaturan.runningText.trim() !== ''

  const TagJudul = sebagaiPratinjau ? 'p' : 'h1'

  return (
    <div
      style={{
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box',
        padding: '64px 80px',
        display: 'flex',
        flexDirection: 'column',
        gap: 36,
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 48,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <TagJudul
            style={{
              margin: 0,
              fontSize: 46,
              lineHeight: 1.15,
              fontWeight: 700,
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {snapshot.masjid.nama}
          </TagJudul>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: 24,
              lineHeight: 1.35,
              color: t.muted,
            }}
          >
            {snapshot.masjid.alamat}
          </p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 36,
              lineHeight: 1.2,
              fontWeight: 600,
            }}
          >
            {formatTanggalPanjang(hariIni.tanggal)}
          </p>
          {hijri !== '' && (
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 26,
                lineHeight: 1.35,
                fontWeight: 600,
                color: t.accent,
              }}
            >
              {hijri}
            </p>
          )}
        </div>
      </header>

      <main style={{ flex: 1, minHeight: 0, display: 'flex', gap: 56 }}>
        <section
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 26,
          }}
          aria-label="Jam dan hitung mundur"
        >
          <JamBesar jam={jam} detik={detik} t={t} />
          <p
            style={{
              margin: 0,
              display: 'flex',
              alignItems: 'baseline',
              gap: 28,
            }}
          >
            <span
              style={{
                fontSize: 44,
                fontWeight: 500,
                color: isMenjelang ? t.accent : t.muted,
              }}
            >
              {labelTarget}
            </span>
            <span
              style={{
                fontSize: isMenjelang ? 120 : 92,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: t.accent,
              }}
            >
              {hitungMundur}
            </span>
          </p>
          <BilahProgres progres={progres} t={t} width={900} height={12} />
        </section>

        <PanelInfo
          slides={slides}
          activeIndex={slideIndex}
          nama={snapshot.masjid.nama}
          alamat={snapshot.masjid.alamat}
          t={t}
          zonaWaktu={zona}
          kontrolMurottal={kontrolMurottal}
        />
      </main>

      <BarisJadwal
        hariIni={hariIni}
        besok={besok}
        berikutnyaWaktu={keadaan.berikutnya.waktu}
        isBesok={isBesok}
        isJumat={isJumat}
        ramadan={ramadan}
        iqamahMenit={snapshot.pengaturan.iqamahMenit}
        t={t}
      />

      {punyaTicker ? (
        <Ticker
          runningText={snapshot.pengaturan.runningText}
          dukaTicker={dukaTicker}
          kecepatan={snapshot.pengaturan.kecepatanTicker}
          basi={basi}
          t={t}
        />
      ) : (
        basi && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <StatusSinkron basi={basi} t={t} />
          </div>
        )
      )}
    </div>
  )
}
