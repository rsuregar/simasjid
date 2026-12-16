'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import { formatRupiah } from '#/lib/kas/format'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvProgramDonasi, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { BarisJadwal } from './BarisJadwal'
import { IndikatorSorotan } from './IndikatorSorotan'
import { StatusSinkron } from './StatusSinkron'

export type DonasiSorotanProps = {
  snapshot: TvSnapshot
  donasi: TvProgramDonasi
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  basi: { sejak: string } | null
  t: TokenTema
  progresSorotan?: number
  indeksSorotan?: number
  totalSorotan?: number
}

export function DonasiSorotan({
  snapshot,
  donasi,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  basi,
  t,
  progresSorotan = 0,
  indeksSorotan = 0,
  totalSorotan = 1,
}: DonasiSorotanProps) {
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
  const kekurangan = Math.max(0, donasi.targetRp - donasi.terkumpulRp)

  return (
    <div
      data-testid="layar-donasi-sorotan"
      className="relative h-full box-border py-11 px-18 flex flex-col gap-6"
    >
      <header className="flex justify-between items-center gap-8">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <h1 className="m-0 text-4xl leading-[1.15] font-extrabold whitespace-nowrap overflow-hidden text-ellipsis">
              {snapshot.masjid.nama}
            </h1>
            <span className="shrink-0 rounded-full bg-tv-fill text-tv-on-fill px-4 py-1.5 text-base font-extrabold tracking-[0.1em] uppercase">
              {donasi.status === 'tercapai'
                ? 'Target Tercapai'
                : 'Program Donasi'}
            </span>
          </div>
          <p className="mt-1 mx-0 mb-0 text-[22px] text-tv-muted">
            {formatTanggalPanjang(hariIni.tanggal)}
            {hijri !== '' ? ` · ${hijri}` : ''}
          </p>
        </div>

        <div className="flex items-baseline gap-7 shrink-0">
          <StatusSinkron basi={basi} />
          <p className="m-0 text-[28px] font-semibold text-tv-muted">
            Menuju {namaTarget}{' '}
            <span className="font-extrabold text-tv-accent">
              {hitungMundur}
            </span>
          </p>
          <p className="m-0 text-6xl font-extrabold tracking-[-0.03em] text-tv-clock tabular-nums">
            {jam}
            <span className="text-3xl font-semibold text-tv-muted">
              :{detik}
            </span>
          </p>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex gap-8">
        <section
          aria-label="Progres program donasi"
          className="flex-1 min-w-0 rounded-[28px] bg-tv-panel border border-tv-border p-10 flex flex-col justify-between gap-6"
        >
          <div>
            <p className="m-0 text-[22px] font-bold tracking-[0.12em] uppercase text-tv-accent">
              Progres Pembangunan &amp; Donasi
            </p>
            <h2 className="mt-2.5 mb-0 text-[52px] leading-[1.12] font-extrabold tracking-[-0.02em] text-tv-text line-clamp-2">
              {donasi.judul}
            </h2>
            {donasi.deskripsi && (
              <p className="mt-3 mb-0 text-[26px] leading-[1.38] text-tv-muted line-clamp-3">
                {donasi.deskripsi}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-6">
              <div>
                <p className="m-0 text-xl font-semibold text-tv-muted">
                  Terkumpul saat ini
                </p>
                <p
                  data-testid="donasi-sorotan-terkumpul"
                  className="mt-1 mb-0 text-[66px] leading-none font-extrabold tracking-[-0.03em] text-tv-accent tabular-nums"
                >
                  {formatRupiah(donasi.terkumpulRp)}
                </p>
              </div>
              <p
                data-testid="donasi-sorotan-persen"
                className="m-0 text-[68px] leading-none font-extrabold tracking-[-0.03em] text-tv-text tabular-nums"
              >
                {donasi.persenAktual}%
              </p>
            </div>

            <div className="h-7 w-full rounded-full bg-tv-track overflow-hidden">
              <div
                data-testid="donasi-sorotan-bar"
                className="h-full rounded-full bg-tv-accent-solid"
                style={{ width: `${donasi.persenBar}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-5 pt-2">
              <div className="rounded-2xl bg-tv-cell border border-tv-border px-6 py-4">
                <p className="m-0 text-xl font-semibold text-tv-muted">
                  Target Dana
                </p>
                <p className="mt-1 mb-0 text-[34px] leading-tight font-extrabold text-tv-text tabular-nums">
                  {formatRupiah(donasi.targetRp)}
                </p>
              </div>
              <div className="rounded-2xl bg-tv-cell border border-tv-border px-6 py-4">
                <p className="m-0 text-xl font-semibold text-tv-muted">
                  {kekurangan > 0 ? 'Sisa Kebutuhan' : 'Alhamdulillah'}
                </p>
                <p className="mt-1 mb-0 text-[34px] leading-tight font-extrabold text-tv-accent tabular-nums">
                  {kekurangan > 0 ? formatRupiah(kekurangan) : 'Target Tercapai'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {donasi.qris && (
          <aside className="w-130 shrink-0 rounded-[28px] bg-tv-panel border border-tv-border p-8 flex flex-col items-center justify-center gap-5 text-center">
            <span className="rounded-full bg-tv-fill text-tv-on-fill px-4 py-1.5 text-base font-extrabold tracking-[0.12em] uppercase">
              Infak via QRIS
            </span>
            <div className="size-80 rounded-[24px] bg-white p-4 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={donasi.qris.url}
                alt={`QRIS ${donasi.qris.penerima}`}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <p className="m-0 text-[28px] leading-tight font-extrabold text-tv-text">
                {donasi.qris.penerima}
              </p>
              {donasi.qris.ajakan && (
                <p className="mt-2 mb-0 text-xl leading-[1.35] text-tv-muted line-clamp-3">
                  {donasi.qris.ajakan}
                </p>
              )}
            </div>
          </aside>
        )}
      </main>

      <IndikatorSorotan
        label="Program Donasi"
        progres={progresSorotan}
        indeks={indeksSorotan}
        total={totalSorotan}
      />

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
