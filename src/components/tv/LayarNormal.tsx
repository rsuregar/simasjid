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
import { hitungInfoRamadanTv } from './info-ramadan'
import { JamBesar } from './JamBesar'
import { PanelInfo } from './PanelInfo'
import type { InfoMurottal } from './PanelInfo'
import { StatusSinkron } from './StatusSinkron'
import { Ticker } from './Ticker'
import { cn } from '#/lib/utils'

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
  murottal?: InfoMurottal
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
  murottal,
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
    Boolean(dukaTicker?.trim()) || snapshot.pengaturan.runningText.trim() !== ''
  const infoRamadan = ramadan
    ? hitungInfoRamadanTv(hariIni, besok, nowMs, zona)
    : null

  const TagJudul = sebagaiPratinjau ? 'p' : 'h1'

  return (
    <div className="relative h-full box-border py-16 px-20 flex flex-col gap-9">
      <header className="flex justify-between items-start gap-12">
        <div className="min-w-0">
          <TagJudul className="m-0 text-[46px] leading-[1.15] font-bold tracking-[-0.01em] whitespace-nowrap overflow-hidden text-ellipsis">
            {snapshot.masjid.nama}
          </TagJudul>
          <p className="mt-1.5 mx-0 mb-0 text-2xl leading-[1.35] text-tv-muted">
            {snapshot.masjid.alamat}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="m-0 text-4xl leading-[1.2] font-semibold">
            {formatTanggalPanjang(hariIni.tanggal)}
          </p>
          {hijri !== '' && (
            <p className="mt-1.5 mx-0 mb-0 text-[26px] leading-[1.35] font-semibold text-tv-accent">
              {hijri}
            </p>
          )}
        </div>
      </header>

      <main className="flex-1 min-h-0 flex gap-14">
        <section
          className="flex-1 min-w-0 flex flex-col justify-center gap-6.5"
          aria-label="Jam dan hitung mundur"
        >
          <JamBesar jam={jam} detik={detik} />
          <p className="m-0 flex items-baseline gap-7">
            <span
              className={cn(
                'text-[44px] font-medium',
                isMenjelang ? 'text-tv-accent' : 'text-tv-muted',
              )}
            >
              {labelTarget}
            </span>
            <span
              className={cn(
                isMenjelang ? 'text-[120px]' : 'text-[92px]',
                'leading-none font-extrabold tracking-[-0.03em] text-tv-accent',
              )}
            >
              {hitungMundur}
            </span>
          </p>
          <BilahProgres progres={progres} t={t} width={900} height={12} />
          {infoRamadan && (
            <div
              data-testid="lencana-ramadan-tv"
              className="mt-1 inline-flex w-fit items-center gap-4 rounded-2xl border px-5 py-2.5 text-[24px] leading-none font-semibold"
              style={{
                borderColor: `${t.accent}80`,
                backgroundColor: `${t.accent}18`,
                color: t.text,
              }}
            >
              <span style={{ color: t.accent }}>
                Ramadan · {infoRamadan.label} ({infoRamadan.jam})
              </span>
              <span className="font-extrabold tabular-nums">
                {infoRamadan.sisa}
              </span>
            </div>
          )}
        </section>

        <PanelInfo
          slides={slides}
          activeIndex={slideIndex}
          nama={snapshot.masjid.nama}
          alamat={snapshot.masjid.alamat}
          t={t}
          zonaWaktu={zona}
          murottal={murottal}
          waktuBerikutnya={keadaan.berikutnya.waktu}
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
          <div className="flex justify-end">
            <StatusSinkron basi={basi} />
          </div>
        )
      )}
    </div>
  )
}
