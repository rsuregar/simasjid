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
import type { GayaTema, TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { BarisJadwal } from './BarisJadwal'
import { BilahProgres } from './BilahProgres'
import {
  IkonKalenderTv,
  IkonKubahMasjid,
  IkonWaktuSalat,
} from './IkonWaktuSalat'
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
  const tanggalPanjang = formatTanggalPanjang(hariIni.tanggal)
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
  const gaya: GayaTema = t.gaya ?? 'klasik'

  const lencanaRamadan = infoRamadan ? (
    <div
      data-testid="lencana-ramadan-tv"
      className="mt-1 inline-flex w-fit items-center gap-4 rounded-2xl border px-5 py-2.5 text-[24px] leading-none font-semibold"
      style={{
        borderColor: `${t.accentSolid}80`,
        backgroundColor: `${t.accentSolid}1C`,
        color: t.text,
      }}
    >
      <span style={{ color: t.accent }}>
        Ramadan · {infoRamadan.label} ({infoRamadan.jam})
      </span>
      <span className="font-extrabold tabular-nums">{infoRamadan.sisa}</span>
    </div>
  ) : null

  const blokTicker = punyaTicker ? (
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
  )

  const renderPanelInfo = (className?: string) => (
    <PanelInfo
      slides={slides}
      activeIndex={slideIndex}
      nama={snapshot.masjid.nama}
      alamat={snapshot.masjid.alamat}
      t={t}
      zonaWaktu={zona}
      murottal={murottal}
      waktuBerikutnya={keadaan.berikutnya.waktu}
      className={className}
    />
  )

  // =========================================================================
  // 1. RAUDHAH — Terang Zamrud & Emas (Terinspirasi Contoh Referensi Masjid)
  // =========================================================================
  if (gaya === 'raudhah') {
    return (
      <div className="relative h-full box-border pt-10 pb-14 px-16 flex flex-col gap-6">
        <header className="flex justify-between items-center gap-10 pl-16">
          <div className="flex min-w-0 items-center gap-5">
            <IkonKubahMasjid primary="#0E5637" accent="#D4A53C" size={76} />
            <div className="h-14 w-[3px] rounded-full bg-[#0E5637]/30 shrink-0" />
            <div className="min-w-0">
              <TagJudul className="m-0 text-[48px] leading-[1.08] font-extrabold tracking-[-0.015em] uppercase text-[#0B3523] whitespace-nowrap overflow-hidden text-ellipsis">
                {snapshot.masjid.nama}
              </TagJudul>
              <p className="mt-1 mb-0 text-[22px] leading-tight font-medium text-tv-muted whitespace-nowrap overflow-hidden text-ellipsis">
                {snapshot.masjid.alamat}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-4 rounded-full border-2 border-[#D8AD4C] bg-tv-fill px-7 py-3.5 text-[#FAF8F0] shadow-[0_12px_28px_rgba(12,74,47,0.28)]">
            <IkonKalenderTv color="#F7D674" size={34} />
            <div className="text-right">
              <p className="m-0 text-[28px] leading-tight font-bold">
                {tanggalPanjang}
              </p>
              {hijri !== '' && (
                <p className="m-0 text-[22px] leading-tight font-semibold text-[#F7D674]">
                  {hijri}
                </p>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 flex items-center gap-12">
          <section
            className="flex-1 min-w-0 flex flex-col justify-center gap-5"
            aria-label="Jam dan hitung mundur"
          >
            <p className="m-0 flex items-baseline gap-3.5 leading-[0.86]">
              <span className="text-[268px] font-extrabold tracking-[-0.045em] text-tv-clock">
                {jam}
              </span>
              <span className="text-[96px] font-bold tracking-[-0.02em] text-tv-muted">
                {detik}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-5">
              <div className="flex items-center gap-3.5">
                <span className="flex size-16 items-center justify-center rounded-full border-2 border-[#D8AD4C] bg-tv-fill shadow-sm">
                  <IkonWaktuSalat
                    waktu={keadaan.berikutnya.waktu}
                    color="#F7D674"
                    size={32}
                  />
                </span>
                <span className="text-[36px] leading-tight font-bold text-[#0C3322]">
                  {labelTarget}
                </span>
              </div>
              <span className="h-12 w-[2px] bg-[#0E5637]/25" />
              <span
                className={cn(
                  'rounded-full border-2 border-[#C7952E] px-8 py-2.5 leading-none font-extrabold tracking-[-0.02em] text-[#0B3523] tabular-nums shadow-[0_8px_20px_rgba(212,165,60,0.34)]',
                  isMenjelang ? 'text-[76px]' : 'text-[64px]',
                )}
                style={{
                  background:
                    'linear-gradient(180deg, #F6DC88 0%, #DFB048 100%)',
                }}
              >
                {hitungMundur}
              </span>
            </div>

            <BilahProgres progres={progres} t={t} width={820} height={16} />
            {lencanaRamadan}
          </section>

          {renderPanelInfo()}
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

        {blokTicker}
      </div>
    )
  }

  // =========================================================================
  // 2. ANDALUSIA — Kolom Jadwal Vertikal di Kiri + Mihrab Kordoba di Kanan
  // =========================================================================
  if (gaya === 'andalusia') {
    return (
      <div className="relative h-full box-border py-12 px-14 flex flex-col gap-6">
        <div className="flex-1 min-h-0 flex gap-10">
          {/* Kolom Kiri: 6/7 Jadwal Salat Vertikal */}
          <aside className="w-[490px] shrink-0 h-full">
            <BarisJadwal
              hariIni={hariIni}
              besok={besok}
              berikutnyaWaktu={keadaan.berikutnya.waktu}
              isBesok={isBesok}
              isJumat={isJumat}
              ramadan={ramadan}
              iqamahMenit={snapshot.pengaturan.iqamahMenit}
              t={t}
              orientasi="vertikal"
            />
          </aside>

          {/* Panggung Kanan: Header Masjid + Jam Mihrab + Panel Info */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            <header className="flex items-start justify-between gap-8 rounded-[24px] border border-tv-border bg-tv-panel px-8 py-5">
              <div className="flex min-w-0 items-center gap-4">
                <IkonKubahMasjid primary="#E5BA5C" accent="#F7F1E3" size={58} />
                <div className="min-w-0">
                  <TagJudul className="m-0 font-serif text-[40px] leading-tight font-bold text-tv-text whitespace-nowrap overflow-hidden text-ellipsis">
                    {snapshot.masjid.nama}
                  </TagJudul>
                  <p className="m-0 mt-0.5 text-[21px] text-tv-muted whitespace-nowrap overflow-hidden text-ellipsis">
                    {snapshot.masjid.alamat}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="m-0 text-[28px] leading-tight font-semibold text-tv-text">
                  {tanggalPanjang}
                </p>
                {hijri !== '' && (
                  <p className="m-0 mt-1 text-[23px] leading-tight font-semibold text-tv-accent">
                    {hijri}
                  </p>
                )}
              </div>
            </header>

            <main className="flex-1 min-h-0 flex flex-col gap-6">
              <section
                className="shrink-0 flex items-center justify-between gap-10 rounded-[28px] border border-tv-border bg-tv-panel px-10 py-6"
                aria-label="Jam dan hitung mundur"
              >
                <p className="m-0 flex items-baseline gap-3 leading-[0.86] shrink-0">
                  <span className="text-[178px] font-extrabold tracking-[-0.04em] text-tv-clock">
                    {jam}
                  </span>
                  <span className="text-[68px] font-semibold text-tv-accent">
                    {detik}
                  </span>
                </p>

                <div className="h-32 w-px bg-tv-border shrink-0" />

                <div className="flex-1 min-w-0 flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[32px] font-medium text-tv-muted">
                      {labelTarget}
                    </span>
                    <span
                      className={cn(
                        'leading-none font-extrabold tracking-[-0.025em] text-tv-accent tabular-nums',
                        isMenjelang ? 'text-[86px]' : 'text-[72px]',
                      )}
                    >
                      {hitungMundur}
                    </span>
                  </div>
                  <BilahProgres
                    progres={progres}
                    t={t}
                    width={580}
                    height={12}
                  />
                  {lencanaRamadan}
                </div>
              </section>

              {renderPanelInfo('w-full flex-1 min-h-0')}
            </main>
          </div>
        </div>

        {blokTicker}
      </div>
    )
  }

  // =========================================================================
  // 3. NABAWI — Simetris Kubah (Header Terpusat · Info Kiri · Jam Kanan)
  // =========================================================================
  if (gaya === 'nabawi') {
    return (
      <div className="relative h-full box-border py-11 px-16 flex flex-col gap-6">
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-8 border-b border-tv-border pb-4">
          <p className="m-0 text-[28px] font-semibold text-tv-text">
            {tanggalPanjang}
          </p>
          <div className="text-center">
            <TagJudul className="m-0 font-serif text-[46px] leading-tight font-bold tracking-[0.02em] text-tv-accent">
              {snapshot.masjid.nama}
            </TagJudul>
            <p className="m-0 mt-0.5 text-[21px] text-tv-muted">
              {snapshot.masjid.alamat}
            </p>
          </div>
          <p className="m-0 text-right text-[28px] font-semibold text-tv-accent">
            {hijri}
          </p>
        </header>

        {/* Panggung Terbalik: Panel Info di Kiri, Jam Berbingkai Kubah di Kanan */}
        <main className="flex-1 min-h-0 flex gap-10">
          {renderPanelInfo()}

          <section
            className="flex-1 min-w-0 flex flex-col items-center justify-center rounded-t-[90px] rounded-b-[26px] border border-tv-border bg-tv-panel px-10 py-6 gap-5 text-center"
            aria-label="Jam dan hitung mundur"
          >
            <p className="m-0 flex items-baseline gap-3 leading-[0.86]">
              <span className="text-[244px] font-extrabold tracking-[-0.04em] text-tv-clock">
                {jam}
              </span>
              <span className="text-[88px] font-semibold text-tv-muted">
                {detik}
              </span>
            </p>
            <p className="m-0 flex items-baseline justify-center gap-6">
              <span className="text-[38px] font-medium text-tv-muted">
                {labelTarget}
              </span>
              <span
                className={cn(
                  'leading-none font-extrabold tracking-[-0.03em] text-tv-accent tabular-nums',
                  isMenjelang ? 'text-[106px]' : 'text-[84px]',
                )}
              >
                {hitungMundur}
              </span>
            </p>
            <BilahProgres progres={progres} t={t} width={760} height={12} />
            {lencanaRamadan}
          </section>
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

        {blokTicker}
      </div>
    )
  }

  // =========================================================================
  // 4. FAJAR — Langit Pagi Cerah (Pita Jadwal Salat di PALING ATAS!)
  // =========================================================================
  if (gaya === 'fajar') {
    return (
      <div className="relative h-full box-border py-11 px-16 flex flex-col gap-6">
        {/* Jadwal Salat di Paling Atas agar terbaca bebas dari shaf belakang */}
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

        <main className="flex-1 min-h-0 flex gap-12">
          <section
            className="flex-1 min-w-0 flex flex-col justify-between py-2"
            aria-label="Jam dan hitung mundur"
          >
            <header className="flex items-start justify-between gap-6">
              <div className="min-w-0">
                <TagJudul className="m-0 text-[44px] leading-tight font-extrabold tracking-[-0.02em] text-tv-text whitespace-nowrap overflow-hidden text-ellipsis">
                  {snapshot.masjid.nama}
                </TagJudul>
                <p className="m-0 mt-1 text-[22px] text-tv-muted">
                  {snapshot.masjid.alamat}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="m-0 text-[28px] font-bold text-tv-text">
                  {tanggalPanjang}
                </p>
                {hijri !== '' && (
                  <p className="m-0 mt-0.5 text-[23px] font-semibold text-tv-accent">
                    {hijri}
                  </p>
                )}
              </div>
            </header>

            <div className="flex flex-col gap-5">
              <JamBesar jam={jam} detik={detik} />
              <div className="flex flex-wrap items-center gap-6">
                <span className="text-[40px] font-semibold text-tv-muted">
                  {labelTarget}
                </span>
                <span
                  className={cn(
                    'rounded-2xl bg-tv-fill px-7 py-2 leading-none font-extrabold text-white tabular-nums shadow-[0_12px_26px_rgba(196,94,32,0.28)]',
                    isMenjelang ? 'text-[88px]' : 'text-[72px]',
                  )}
                >
                  {hitungMundur}
                </span>
              </div>
              <BilahProgres progres={progres} t={t} width={860} height={14} />
              {lencanaRamadan}
            </div>
          </section>

          {renderPanelInfo()}
        </main>

        {blokTicker}
      </div>
    )
  }

  // =========================================================================
  // 5. QIBLA — Editorial Modern Obsidian (Kolom Jadwal Vertikal di KANAN)
  // =========================================================================
  if (gaya === 'qibla') {
    return (
      <div className="relative h-full box-border py-12 px-14 flex flex-col gap-6">
        <div className="flex-1 min-h-0 flex gap-10">
          {/* Sisi Kiri (68%): Header Editorial Serif + Jam Raksasa + Panel Info */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            <header className="flex items-end justify-between gap-8 pb-5 border-b border-tv-border">
              <div className="min-w-0">
                <TagJudul className="m-0 font-serif text-[48px] leading-[1.08] font-bold tracking-[-0.015em] text-tv-text whitespace-nowrap overflow-hidden text-ellipsis">
                  {snapshot.masjid.nama}
                </TagJudul>
                <p className="m-0 mt-1 text-[22px] text-tv-muted whitespace-nowrap overflow-hidden text-ellipsis">
                  {snapshot.masjid.alamat}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="m-0 text-[30px] leading-tight font-semibold text-tv-text">
                  {tanggalPanjang}
                </p>
                {hijri !== '' && (
                  <p className="m-0 mt-1 text-[24px] leading-tight font-semibold text-tv-accent">
                    {hijri}
                  </p>
                )}
              </div>
            </header>

            <main className="flex-1 min-h-0 flex flex-col gap-6">
              <section
                className="shrink-0 flex items-center justify-between gap-10 rounded-[18px] border border-tv-border bg-tv-panel px-10 py-6"
                aria-label="Jam dan hitung mundur"
              >
                <p className="m-0 flex items-baseline gap-3 leading-[0.86] shrink-0">
                  <span className="text-[184px] font-extrabold tracking-[-0.045em] text-tv-clock">
                    {jam}
                  </span>
                  <span className="text-[68px] font-semibold text-tv-accent">
                    {detik}
                  </span>
                </p>

                <div className="h-32 w-px bg-tv-border shrink-0" />

                <div className="flex-1 min-w-0 flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[32px] font-medium text-tv-muted">
                      {labelTarget}
                    </span>
                    <span
                      className={cn(
                        'leading-none font-extrabold tracking-[-0.03em] text-tv-accent tabular-nums',
                        isMenjelang ? 'text-[88px]' : 'text-[74px]',
                      )}
                    >
                      {hitungMundur}
                    </span>
                  </div>
                  <BilahProgres
                    progres={progres}
                    t={t}
                    width={540}
                    height={12}
                  />
                  {lencanaRamadan}
                </div>
              </section>

              {renderPanelInfo('w-full flex-1 min-h-0')}
            </main>
          </div>

          {/* Sisi Kanan (32%): Kolom Jadwal Salat Vertikal Kontras Tinggi */}
          <aside className="w-[540px] shrink-0 h-full">
            <BarisJadwal
              hariIni={hariIni}
              besok={besok}
              berikutnyaWaktu={keadaan.berikutnya.waktu}
              isBesok={isBesok}
              isJumat={isJumat}
              ramadan={ramadan}
              iqamahMenit={snapshot.pengaturan.iqamahMenit}
              t={t}
              orientasi="vertikal"
            />
          </aside>
        </div>

        {blokTicker}
      </div>
    )
  }

  // =========================================================================
  // 0. KLASIK — Tata letak asli untuk zaitun, kobalt, pualam, bata, arang, foto
  // =========================================================================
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
            {tanggalPanjang}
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
          {lencanaRamadan}
        </section>

        {renderPanelInfo()}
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

      {blokTicker}
    </div>
  )
}
