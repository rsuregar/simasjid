'use client'

import { useSyncExternalStore } from 'react'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import type { TvSiaranItem, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { bangunDaftarJadwal } from './BarisJadwal'
import { BilahProgres } from './BilahProgres'
import { StatusSinkron } from './StatusSinkron'
import { Ticker } from './Ticker'

export type LayarYoutubeProps = {
  snapshot: TvSnapshot
  siaran: TvSiaranItem
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  dukaTicker?: string | null
  basi: { sejak: string } | null
  t: TokenTema
  sebagaiPratinjau?: boolean
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

const getOnline = () =>
  typeof navigator === 'undefined' ? true : navigator.onLine
const getOnlineServer = () => true

export function LayarYoutube({
  snapshot,
  siaran,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  dukaTicker = null,
  basi,
  t,
  sebagaiPratinjau = false,
}: LayarYoutubeProps) {
  const online = useSyncExternalStore(
    subscribeOnline,
    getOnline,
    getOnlineServer,
  )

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

  const daftarJadwal = bangunDaftarJadwal({
    hariIni,
    besok,
    berikutnyaWaktu: keadaan.berikutnya.waktu,
    isBesok,
    isJumat,
    ramadan,
    iqamahMenit: snapshot.pengaturan.iqamahMenit,
  })

  const selesaiMs = Date.parse(siaran.selesai)
  const selesaiJam = !Number.isNaN(selesaiMs)
    ? jamDiZona(selesaiMs, zona).slice(0, 5)
    : ''

  const punyaTicker =
    Boolean(dukaTicker?.trim()) ||
    snapshot.pengaturan.runningText.trim() !== ''

  const TagJudul = sebagaiPratinjau ? 'p' : 'h1'

  return (
    <div
      data-testid="layar-youtube"
      style={{
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box',
        padding: '32px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 32,
          flexShrink: 0,
        }}
      >
        <TagJudul
          style={{
            margin: 0,
            fontSize: 36,
            lineHeight: 1.15,
            fontWeight: 700,
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            minWidth: 0,
          }}
        >
          {snapshot.masjid.nama}
        </TagJudul>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 20,
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 600 }}>
            {formatTanggalPanjang(hariIni.tanggal)}
          </span>
          {hijri !== '' && (
            <span
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: t.accent,
              }}
            >
              {hijri}
            </span>
          )}
        </div>
      </header>

      <main
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          gap: 36,
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            width: 1280,
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 1280,
              height: 720,
              flexShrink: 0,
              borderRadius: 20,
              overflow: 'hidden',
              background: '#080A08',
              border: `1px solid ${t.border}`,
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 18,
                left: 18,
                zIndex: 2,
                pointerEvents: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 14px',
                borderRadius: 999,
                background: 'rgba(10,12,10,0.85)',
                color: '#FFFFFF',
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: '0.1em',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: siaran.isSiaranLangsung
                    ? '#EF4444'
                    : 'rgba(255,255,255,0.75)',
                }}
              />
              {siaran.isSiaranLangsung ? 'SIARAN LANGSUNG' : 'REKAMAN'}
            </span>

            {online && siaran.videoId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${siaran.videoId}?autoplay=1&rel=0`}
                title={siaran.judul}
                allow="autoplay; encrypted-media; picture-in-picture"
                style={{ width: '100%', height: '100%', border: 0 }}
              />
            ) : (
              <div
                data-testid="youtube-offline-fallback"
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 14,
                  padding: 48,
                  textAlign: 'center',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 34,
                    fontWeight: 700,
                    color: '#FFFFFF',
                  }}
                >
                  Video YouTube memerlukan koneksi internet
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 24,
                    color: 'rgba(255,255,255,0.72)',
                  }}
                >
                  {siaran.judul}
                </p>
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 24,
              padding: '10px 18px',
              borderRadius: 16,
              background: t.panel,
              border: `1px solid ${t.border}`,
            }}
          >
            <div
              style={{
                minWidth: 0,
                display: 'flex',
                alignItems: 'baseline',
                gap: 14,
              }}
            >
              <span
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: t.text,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {siaran.judul}
              </span>
              {siaran.pemateri && (
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 500,
                    color: t.muted,
                    flexShrink: 0,
                  }}
                >
                  · {siaran.pemateri}
                </span>
              )}
            </div>
            {selesaiJam && (
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  color: t.accent,
                  flexShrink: 0,
                }}
              >
                Diputar sampai {selesaiJam}
              </span>
            )}
          </div>
        </div>

        <aside
          aria-label="Jam dan jadwal salat"
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 16,
            padding: '24px 28px',
            borderRadius: 24,
            background: t.panel,
            border: `1px solid ${t.border}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p
              style={{
                margin: 0,
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                lineHeight: 0.9,
              }}
            >
              <span
                style={{
                  fontSize: 112,
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  color: t.clock,
                }}
              >
                {jam}
              </span>
              <span
                style={{
                  fontSize: 38,
                  fontWeight: 600,
                  color: t.muted,
                }}
              >
                {detik}
              </span>
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 26,
                fontWeight: 500,
                color: t.muted,
              }}
            >
              {labelTarget}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 64,
                lineHeight: 1.02,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: t.accent,
              }}
            >
              {hitungMundur}
            </p>
            <div style={{ marginTop: 6 }}>
              <BilahProgres progres={progres} t={t} width="100%" height={10} />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {daftarJadwal.map((item) => (
              <div
                key={item.waktu}
                data-testid={`sel-jadwal-${item.waktu}`}
                data-lewat={item.isPast ? 'true' : undefined}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 16px',
                  borderRadius: 14,
                  background: item.isNext ? t.fill : 'transparent',
                  color: item.isNext
                    ? t.onFill
                    : item.isPast
                      ? t.past
                      : t.muted,
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 600 }}>
                  {item.nama}
                </span>
                <span
                  style={{
                    fontSize: 32,
                    lineHeight: 1.1,
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    color: item.isNext
                      ? t.onFill
                      : item.isPast
                        ? t.past
                        : t.text,
                  }}
                >
                  {item.jam}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </main>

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
