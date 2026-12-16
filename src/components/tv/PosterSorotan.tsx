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
import { IndikatorSorotan } from './IndikatorSorotan'
import { StatusSinkron } from './StatusSinkron'
import { cn } from '#/lib/utils'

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
  progresSorotan?: number
  indeksSorotan?: number
  totalSorotan?: number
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
  progresSorotan,
  indeksSorotan = 0,
  totalSorotan = 1,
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
        className="relative h-full box-border p-16 flex items-center gap-12"
      >
        <section
          className="flex-1 min-w-0 h-225 flex flex-col justify-between"
          aria-label="Jam dan hitung mundur"
        >
          <div>
            <h1 className="m-0 text-4xl leading-[1.2] font-bold">
              {snapshot.masjid.nama}
            </h1>
            <p className="mt-2.5 mx-0 mb-0 text-[28px] leading-[1.3] font-semibold">
              {formatTanggalPanjang(hariIni.tanggal)}
            </p>
            {hijri !== '' && (
              <p className="mt-1 mx-0 mb-0 text-2xl leading-[1.3] font-semibold text-tv-accent">
                {hijri}
              </p>
            )}
          </div>

          <div>
            <p className="m-0 flex items-baseline gap-2 leading-[0.9]">
              <span className="text-[148px] font-extrabold tracking-[-0.04em] text-tv-clock">
                {jam}
              </span>
              <span className="text-[52px] font-semibold text-tv-muted">
                {detik}
              </span>
            </p>
            <p className="mt-7 mx-0 mb-0 text-[34px] font-medium text-tv-muted">
              Menuju {namaTarget}
            </p>
            <p className="mt-1 mx-0 mb-0 text-[84px] leading-[1.05] font-extrabold tracking-[-0.03em] text-tv-accent">
              {hitungMundur}
            </p>
            <div className="mt-5">
              <BilahProgres progres={progres} t={t} width="100%" height={10} />
            </div>
            {basi && (
              <div className="mt-3.5">
                <StatusSinkron basi={basi} />
              </div>
            )}
            {progresSorotan !== undefined && (
              <div className="mt-5">
                <IndikatorSorotan
                  label="Sorotan"
                  progres={progresSorotan}
                  indeks={indeksSorotan}
                  total={totalSorotan}
                />
              </div>
            )}
          </div>
        </section>

        <div className="relative w-180 h-225 shrink-0 rounded-[20px] overflow-hidden flex items-center justify-center shadow-[0_30px_70px_rgba(0,0,0,0.45),0_0_0_1px_var(--tv-border)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster.gambarUrl ?? ''}
            alt={poster.judul}
            className="w-full h-full object-contain"
          />
        </div>

        <section
          aria-label="Jadwal salat hari ini"
          className="flex-1 min-w-0 h-225 flex flex-col justify-center gap-2.5"
        >
          {daftarJadwal.map((item) => (
            <div
              key={item.waktu}
              data-testid={`sel-jadwal-${item.waktu}`}
              data-lewat={item.isPast ? 'true' : undefined}
              className={cn(
                'flex justify-between items-center gap-4 py-3.5 px-6 rounded-[18px]',
                item.isNext ? 'bg-tv-fill' : 'bg-transparent',
                item.isNext
                  ? `text-tv-on-fill`
                  : `${item.isPast ? `text-tv-past` : `text-tv-muted`}`,
              )}
            >
              <span className="text-[32px] font-semibold">{item.nama}</span>
              <span
                className={cn(
                  'text-[58px] leading-[1.1] font-extrabold tracking-[-0.03em]',
                  item.isNext
                    ? `text-tv-on-fill`
                    : `${item.isPast ? `text-tv-past` : `text-tv-text`}`,
                )}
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
      className="relative h-full box-border py-11 px-18 flex flex-col gap-6"
    >
      <header className="flex justify-between items-center gap-8">
        <div className="min-w-0">
          <h1 className="m-0 text-4xl leading-[1.15] font-extrabold whitespace-nowrap overflow-hidden text-ellipsis">
            {snapshot.masjid.nama}
          </h1>
          <p className="mt-1 mx-0 mb-0 text-[22px] text-tv-muted">
            {formatTanggalPanjang(hariIni.tanggal)}
            {hijri !== '' ? ` · ${hijri}` : ''} · {poster.judul}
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
          <p className="m-0 text-6xl font-extrabold tracking-[-0.03em] text-tv-clock">
            {jam}
            <span className="text-3xl font-semibold text-tv-muted">
              :{detik}
            </span>
          </p>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex items-center justify-center">
        <div className="w-full max-w-400 h-172.5 max-h-full rounded-3xl overflow-hidden bg-black/22 flex items-center justify-center border border-tv-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={poster.gambarUrl ?? ''}
            alt={poster.judul}
            className="w-full h-full object-contain"
          />
        </div>
      </main>

      {progresSorotan !== undefined && (
        <IndikatorSorotan
          label={poster.judul || 'Sorotan'}
          progres={progresSorotan}
          indeks={indeksSorotan}
          total={totalSorotan}
        />
      )}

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
