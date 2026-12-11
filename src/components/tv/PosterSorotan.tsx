'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import { apakahPosterPotret } from '#/lib/tv/siklus'
import type { TvSnapshot, TvTayanganItem } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { BarisJadwal, bangunDaftarJadwal } from './BarisJadwal'
import { BilahProgres } from './BilahProgres'
import { StatusSinkron } from './StatusSinkron'

export type PosterSorotanProps = {
  snapshot: TvSnapshot
  poster: TvTayanganItem
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  basi: { sejak: string } | null
  t: TokenTema
}

export function PosterSorotan({
  snapshot,
  poster,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  basi,
  t,
}: PosterSorotanProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const jam = jamPenuh.slice(0, 5)
  const detik = jamPenuh.slice(6, 8)
  const hijri = formatHijriah(hariIni.tanggal, snapshot.masjid.koreksiHijriah)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)
  const progres = hitungProgres(
    keadaan.sebelumnyaMs,
    keadaan.berikutnya.ms,
    nowMs,
  )
  const isPotret = apakahPosterPotret(poster)

  if (isPotret) {
    const daftarJadwal = bangunDaftarJadwal({
      hariIni,
      besok,
      berikutnyaWaktu: keadaan.berikutnya.waktu,
      isBesok,
      isJumat,
      ramadan,
      iqamahMenit: snapshot.pengaturan.iqamahMenit,
    })

    return (
      <div
        data-testid="layar-poster-sorotan"
        data-orientasi="potret"
        style={{
          position: 'relative',
          height: '100%',
          boxSizing: 'border-box',
          padding: 64,
          display: 'flex',
          alignItems: 'center',
          gap: 48,
        }}
      >
        <section
          style={{
            flex: 1,
            minWidth: 0,
            height: 900,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
          aria-label="Jam dan hitung mundur"
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 36,
                lineHeight: 1.2,
                fontWeight: 700,
              }}
            >
              {snapshot.masjid.nama}
            </h1>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: 28,
                lineHeight: 1.3,
                fontWeight: 600,
              }}
            >
              {formatTanggalPanjang(hariIni.tanggal)}
            </p>
            {hijri !== '' && (
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: 24,
                  lineHeight: 1.3,
                  fontWeight: 600,
                  color: t.accent,
                }}
              >
                {hijri}
              </p>
            )}
          </div>

          <div>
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
                  fontSize: 148,
                  fontWeight: 800,
                  letterSpacing: '-0.04em',
                  color: t.clock,
                }}
              >
                {jam}
              </span>
              <span
                style={{
                  fontSize: 52,
                  fontWeight: 600,
                  color: t.muted,
                }}
              >
                {detik}
              </span>
            </p>
            <p
              style={{
                margin: '28px 0 0',
                fontSize: 34,
                fontWeight: 500,
                color: t.muted,
              }}
            >
              Menuju {namaTarget}
            </p>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 84,
                lineHeight: 1.05,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: t.accent,
              }}
            >
              {hitungMundur}
            </p>
            <div style={{ marginTop: 20 }}>
              <BilahProgres progres={progres} t={t} width="100%" height={10} />
            </div>
            {basi && (
              <div style={{ marginTop: 14 }}>
                <StatusSinkron basi={basi} t={t} />
              </div>
            )}
          </div>
        </section>

        <div
          style={{
            position: 'relative',
            width: 720,
            height: 900,
            flexShrink: 0,
            borderRadius: 20,
            overflow: 'hidden',
            boxShadow: `0 30px 70px rgba(0,0,0,0.45), 0 0 0 1px ${t.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster.gambarUrl ?? ''}
            alt={poster.judul}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>

        <section
          aria-label="Jadwal salat hari ini"
          style={{
            flex: 1,
            minWidth: 0,
            height: 900,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 10,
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
                gap: 16,
                padding: '14px 24px',
                borderRadius: 18,
                background: item.isNext ? t.fill : 'transparent',
                color: item.isNext
                  ? t.onFill
                  : item.isPast
                    ? t.past
                    : t.muted,
              }}
            >
              <span style={{ fontSize: 32, fontWeight: 600 }}>
                {item.nama}
              </span>
              <span
                style={{
                  fontSize: 58,
                  lineHeight: 1.1,
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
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
        </section>
      </div>
    )
  }

  return (
    <div
      data-testid="layar-poster-sorotan"
      data-orientasi="lanskap"
      style={{
        position: 'relative',
        height: '100%',
        boxSizing: 'border-box',
        padding: '44px 72px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 32,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              margin: 0,
              fontSize: 36,
              lineHeight: 1.15,
              fontWeight: 800,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {snapshot.masjid.nama}
          </h1>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 22,
              color: t.muted,
            }}
          >
            {formatTanggalPanjang(hariIni.tanggal)}
            {hijri !== '' ? ` · ${hijri}` : ''} · {poster.judul}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: 28,
            flexShrink: 0,
          }}
        >
          <StatusSinkron basi={basi} t={t} />
          <p style={{ margin: 0, fontSize: 28, fontWeight: 600, color: t.muted }}>
            Menuju {namaTarget}{' '}
            <span style={{ fontWeight: 800, color: t.accent }}>
              {hitungMundur}
            </span>
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 60,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              color: t.clock,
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
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1600,
            height: 690,
            maxHeight: '100%',
            borderRadius: 24,
            overflow: 'hidden',
            background: 'rgba(0,0,0,0.22)',
            border: `1px solid ${t.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster.gambarUrl ?? ''}
            alt={poster.judul}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>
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
    </div>
  )
}
