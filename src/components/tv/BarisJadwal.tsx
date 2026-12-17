'use client'

import type {
  IqamahMenit,
  JadwalHari,
  NamaWaktu,
  WaktuSalatWajib,
} from '#/lib/jadwal/types'
import { namaWaktuLabel, tambahMenitJam } from '#/lib/tv/progres'
import type { GayaTema, TokenTema } from '#/lib/tv/tema'
import { cn } from '#/lib/utils'
import { IkonWaktuSalat } from './IkonWaktuSalat'

export type BarisJadwalProps = {
  hariIni: JadwalHari
  besok: JadwalHari
  berikutnyaWaktu: NamaWaktu
  isBesok: boolean
  isJumat: boolean
  ramadan: boolean
  iqamahMenit: IqamahMenit
  t: TokenTema
  orientasi?: 'horizontal' | 'vertikal'
}

export type ItemJadwal = {
  waktu: NamaWaktu
  nama: string
  jam: string
  sub: string
  isNext: boolean
  isPast: boolean
}

const URUTAN_BIASA: readonly NamaWaktu[] = [
  'subuh',
  'terbit',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

const URUTAN_RAMADAN: readonly NamaWaktu[] = ['imsak', ...URUTAN_BIASA]

function subSel(
  waktu: NamaWaktu,
  hari: JadwalHari,
  isJumat: boolean,
  isBesokTarget: boolean,
  iqamahMenit: IqamahMenit,
): string {
  const awalan = isBesokTarget ? 'Besok · ' : ''
  if (waktu === 'imsak') return `${awalan}Subuh − 10 menit`
  if (waktu === 'terbit') return `Dhuha ${hari.dhuha}`
  if (waktu === 'dzuhur' && isJumat && !isBesokTarget) {
    return `Khutbah ${hari.dzuhur}`
  }
  const wajib = waktu as WaktuSalatWajib
  return `${awalan}Iqamah ${tambahMenitJam(hari[wajib], iqamahMenit[wajib])}`
}

export function bangunDaftarJadwal({
  hariIni,
  besok,
  berikutnyaWaktu,
  isBesok,
  isJumat,
  ramadan,
  iqamahMenit,
}: Omit<BarisJadwalProps, 't' | 'orientasi'>): ItemJadwal[] {
  const urutan = ramadan ? URUTAN_RAMADAN : URUTAN_BIASA
  const nextIndex = urutan.indexOf(berikutnyaWaktu)

  return urutan.map((waktu, i) => {
    const isNext = i === nextIndex
    const isPast = isBesok ? !isNext : i < nextIndex
    const isBesokTarget = isNext && isBesok
    const sumber = isBesokTarget ? besok : hariIni
    return {
      waktu,
      nama: namaWaktuLabel(waktu, isJumat && !isBesokTarget),
      jam: sumber[waktu],
      sub: subSel(waktu, sumber, isJumat, isBesokTarget, iqamahMenit),
      isNext,
      isPast,
    }
  })
}

export function BarisJadwal({
  hariIni,
  besok,
  berikutnyaWaktu,
  isBesok,
  isJumat,
  ramadan,
  iqamahMenit,
  t,
  orientasi = 'horizontal',
}: BarisJadwalProps) {
  const daftar = bangunDaftarJadwal({
    hariIni,
    besok,
    berikutnyaWaktu,
    isBesok,
    isJumat,
    ramadan,
    iqamahMenit,
  })
  const tujuh = daftar.length === 7
  const gaya: GayaTema = t.gaya ?? 'klasik'

  const pill =
    ramadan && !isBesok && berikutnyaWaktu === 'maghrib'
      ? 'Berbuka'
      : isBesok
        ? 'Besok'
        : 'Berikutnya'

  // --- Varian Vertikal (dipakai oleh 'andalusia' di kiri & 'qibla' di kanan) ---
  if (orientasi === 'vertikal') {
    const isQibla = gaya === 'qibla'
    return (
      <section
        className={cn(
          'flex h-full flex-col justify-between',
          isQibla ? 'gap-2.5' : 'gap-3',
        )}
        aria-label="Jadwal salat hari ini"
      >
        {daftar.map((item) => {
          const { isNext, isPast } = item
          const warnaIkon = isNext ? t.onFill : isPast ? t.past : t.accentSolid

          return (
            <div
              key={item.waktu}
              data-testid={`sel-jadwal-${item.waktu}`}
              data-lewat={isPast ? 'true' : undefined}
              className={cn(
                'relative flex flex-1 items-center justify-between gap-4 border px-6 py-3',
                isQibla ? 'rounded-xl' : 'rounded-[22px]',
                isNext
                  ? 'border-transparent bg-tv-fill shadow-[0_12px_32px_rgba(0,0,0,0.34)]'
                  : 'border-tv-border bg-tv-cell',
              )}
            >
              <div className="flex min-w-0 items-center gap-4">
                <IkonWaktuSalat
                  waktu={item.waktu}
                  color={warnaIkon}
                  size={tujuh ? 28 : 32}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <p
                      className={cn(
                        'm-0 text-[28px] leading-tight font-bold',
                        isNext
                          ? 'text-tv-on-fill'
                          : isPast
                            ? 'text-tv-past'
                            : 'text-tv-text',
                      )}
                    >
                      {item.nama}
                    </p>
                    {isNext && (
                      <span
                        className="rounded-full px-2.5 py-1 text-[13px] leading-none font-extrabold tracking-[0.1em] uppercase"
                        style={{
                          backgroundColor: isQibla
                            ? 'rgba(5,26,17,0.18)'
                            : 'rgba(18,29,48,0.18)',
                          color: t.onFill,
                        }}
                      >
                        {pill}
                      </span>
                    )}
                  </div>
                  <p
                    className={cn(
                      'm-0 mt-0.5 text-[19px] leading-tight font-medium whitespace-nowrap',
                      isNext
                        ? 'text-tv-on-fill opacity-85'
                        : isPast
                          ? 'text-tv-past'
                          : 'text-tv-muted',
                    )}
                  >
                    {item.sub}
                  </p>
                </div>
              </div>

              <p
                className={cn(
                  'm-0 shrink-0 leading-none font-extrabold tracking-[-0.03em] tabular-nums',
                  tujuh ? 'text-[52px]' : 'text-[58px]',
                  isNext
                    ? 'text-tv-on-fill'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-text',
                )}
              >
                {item.jam}
              </p>
            </div>
          )
        })}
      </section>
    )
  }

  // --- Varian Raudhah (Kartu gading melayang + ikon waktu salat + kartu aktif zamrud berbingkai emas) ---
  if (gaya === 'raudhah') {
    return (
      <section
        className={cn('grid', tujuh ? 'gap-4' : 'gap-5')}
        style={{
          gridTemplateColumns: `repeat(${daftar.length}, minmax(0, 1fr))`,
        }}
        aria-label="Jadwal salat hari ini"
      >
        {daftar.map((item) => {
          const { isNext, isPast } = item
          return (
            <div
              key={item.waktu}
              data-testid={`sel-jadwal-${item.waktu}`}
              data-lewat={isPast ? 'true' : undefined}
              className={cn(
                'relative box-border flex flex-col items-center justify-center rounded-[28px] text-center',
                tujuh ? 'px-4 py-4.5' : 'px-5 py-5',
                isNext
                  ? 'border-[3px] border-[#D8AD4C] bg-tv-fill shadow-[0_18px_40px_rgba(12,74,47,0.34)]'
                  : 'border border-tv-border bg-tv-cell shadow-[0_10px_28px_rgba(12,51,34,0.08)]',
              )}
            >
              {isNext && (
                <span className="absolute -top-3.5 rounded-full border border-[#F5DC8B] bg-[#0B3C26] px-3.5 py-1 text-[14px] leading-none font-extrabold tracking-[0.12em] text-[#F5DC8B] uppercase shadow-sm">
                  {pill}
                </span>
              )}
              <div className="flex items-center justify-center gap-2.5">
                <IkonWaktuSalat
                  waktu={item.waktu}
                  color={isNext ? '#F7D674' : isPast ? t.past : '#D4A53C'}
                  size={tujuh ? 26 : 30}
                />
                <p
                  className={cn(
                    'm-0 leading-tight font-bold',
                    tujuh ? 'text-[26px]' : 'text-[29px]',
                    isNext
                      ? 'text-[#FAF8F0]'
                      : isPast
                        ? 'text-tv-past'
                        : 'text-tv-text',
                  )}
                >
                  {item.nama}
                </p>
              </div>
              <p
                className={cn(
                  'mt-2 mb-0 leading-none font-extrabold tracking-[-0.035em] tabular-nums',
                  tujuh ? 'text-[64px]' : 'text-[74px]',
                  isNext
                    ? 'text-[#F7D674]'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-text',
                )}
              >
                {item.jam}
              </p>
              <p
                className={cn(
                  'mt-2 mb-0 leading-[1.3] font-medium whitespace-nowrap',
                  tujuh ? 'text-[19px]' : 'text-[22px]',
                  isNext
                    ? 'text-[#E5F2EA]'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-muted',
                )}
              >
                {item.sub}
              </p>
            </div>
          )
        })}
      </section>
    )
  }

  // --- Varian Nabawi (Kartu berkubah atas simetris + garis puncak emas) ---
  if (gaya === 'nabawi') {
    return (
      <section
        className={cn('grid', tujuh ? 'gap-3.5' : 'gap-5')}
        style={{
          gridTemplateColumns: `repeat(${daftar.length}, minmax(0, 1fr))`,
        }}
        aria-label="Jadwal salat hari ini"
      >
        {daftar.map((item) => {
          const { isNext, isPast } = item
          return (
            <div
              key={item.waktu}
              data-testid={`sel-jadwal-${item.waktu}`}
              data-lewat={isPast ? 'true' : undefined}
              className={cn(
                'relative box-border flex flex-col items-center rounded-t-[38px] rounded-b-[16px] border text-center',
                tujuh ? 'px-4 py-4.5' : 'px-5 py-5',
                isNext
                  ? 'border-transparent bg-tv-fill shadow-[0_14px_38px_rgba(230,195,114,0.28)]'
                  : 'border-tv-border bg-tv-cell',
              )}
            >
              {isNext && (
                <span className="absolute -top-3.5 rounded-full bg-[#15201B] px-3.5 py-1.5 text-[14px] leading-none font-extrabold tracking-[0.12em] text-[#EED083] uppercase">
                  {pill}
                </span>
              )}
              <IkonWaktuSalat
                waktu={item.waktu}
                color={isNext ? t.onFill : isPast ? t.past : t.accentSolid}
                size={26}
              />
              <p
                className={cn(
                  'mt-1.5 mb-0 leading-tight font-semibold',
                  tujuh ? 'text-[24px]' : 'text-[27px]',
                  isNext
                    ? 'text-tv-on-fill'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-muted',
                )}
              >
                {item.nama}
              </p>
              <p
                className={cn(
                  'mt-1 mb-0 leading-none font-extrabold tracking-[-0.03em] tabular-nums',
                  tujuh ? 'text-[60px]' : 'text-[68px]',
                  isNext
                    ? 'text-tv-on-fill'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-text',
                )}
              >
                {item.jam}
              </p>
              <p
                className={cn(
                  'mt-1.5 mb-0 leading-tight font-medium whitespace-nowrap',
                  tujuh ? 'text-[18px]' : 'text-[21px]',
                  isNext
                    ? 'text-tv-on-fill opacity-85'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-muted',
                )}
              >
                {item.sub}
              </p>
            </div>
          )
        })}
      </section>
    )
  }

  // --- Varian Fajar (Pita atas cerah ala papan bandara / arsitektur modern) ---
  if (gaya === 'fajar') {
    return (
      <section
        className={cn('grid', tujuh ? 'gap-3.5' : 'gap-4.5')}
        style={{
          gridTemplateColumns: `repeat(${daftar.length}, minmax(0, 1fr))`,
        }}
        aria-label="Jadwal salat hari ini"
      >
        {daftar.map((item) => {
          const { isNext, isPast } = item
          return (
            <div
              key={item.waktu}
              data-testid={`sel-jadwal-${item.waktu}`}
              data-lewat={isPast ? 'true' : undefined}
              className={cn(
                'relative box-border rounded-[22px] border',
                tujuh ? 'px-4 py-3.5' : 'px-5 py-4',
                isNext
                  ? 'border-transparent bg-tv-fill shadow-[0_14px_30px_rgba(196,94,32,0.28)]'
                  : 'border-tv-border bg-tv-cell shadow-[0_6px_18px_rgba(22,44,70,0.06)]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <IkonWaktuSalat
                    waktu={item.waktu}
                    color={isNext ? '#FFFFFF' : isPast ? t.past : t.accentSolid}
                    size={24}
                  />
                  <p
                    className={cn(
                      'm-0 leading-tight font-bold',
                      tujuh ? 'text-[24px]' : 'text-[26px]',
                      isNext
                        ? 'text-tv-on-fill'
                        : isPast
                          ? 'text-tv-past'
                          : 'text-tv-muted',
                    )}
                  >
                    {item.nama}
                  </p>
                </div>
                {isNext && (
                  <span className="rounded-full bg-white/20 px-2.5 py-1 text-[13px] leading-none font-extrabold tracking-[0.08em] text-white uppercase">
                    {pill}
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'mt-1.5 mb-0 leading-none font-extrabold tracking-[-0.03em] tabular-nums',
                  tujuh ? 'text-[56px]' : 'text-[64px]',
                  isNext
                    ? 'text-tv-on-fill'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-text',
                )}
              >
                {item.jam}
              </p>
              <p
                className={cn(
                  'mt-1.5 mb-0 leading-tight font-medium whitespace-nowrap',
                  tujuh ? 'text-[18px]' : 'text-[20px]',
                  isNext
                    ? 'text-white/90'
                    : isPast
                      ? 'text-tv-past'
                      : 'text-tv-muted',
                )}
              >
                {item.sub}
              </p>
            </div>
          )
        })}
      </section>
    )
  }

  // --- Varian Klasik (5 tema asli + foto — 100% dipertahankan) ---
  return (
    <section
      className={cn('grid', tujuh ? 'gap-4' : 'gap-5')}
      style={{
        gridTemplateColumns: `repeat(${daftar.length}, minmax(0, 1fr))`,
      }}
      aria-label="Jadwal salat hari ini"
    >
      {daftar.map((item) => {
        const { isNext, isPast } = item
        const warna = isNext
          ? 'text-tv-on-fill'
          : isPast
            ? 'text-tv-past'
            : null

        return (
          <div
            key={item.waktu}
            data-testid={`sel-jadwal-${item.waktu}`}
            data-lewat={isPast ? 'true' : undefined}
            className={cn(
              'relative box-border rounded-[22px] border',
              tujuh ? 'p-5' : 'py-5.5 px-6',
              isNext
                ? 'bg-tv-fill border-transparent shadow-[0_14px_36px_rgba(0,0,0,0.28)]'
                : 'bg-tv-cell border-tv-border',
            )}
          >
            {isNext && (
              <span className="absolute -top-3.75 right-4.5 text-base leading-none font-extrabold tracking-[0.12em] uppercase py-2 px-3 rounded-full bg-tv-on-fill text-tv-accent-solid">
                {pill}
              </span>
            )}
            <p
              className={cn(
                'm-0 leading-[1.3] font-semibold',
                tujuh ? 'text-[28px]' : 'text-[30px]',
                warna ?? 'text-tv-muted',
              )}
            >
              {item.nama}
            </p>
            <p
              className={cn(
                'mt-1.5 mx-0 mb-0 leading-none font-extrabold tracking-[-0.035em]',
                tujuh ? 'text-[68px]' : 'text-[78px]',
                warna ?? 'text-tv-text',
              )}
            >
              {item.jam}
            </p>
            <p
              className={cn(
                'mt-2 mx-0 mb-0 leading-[1.35] font-medium whitespace-nowrap',
                tujuh ? 'text-xl' : 'text-2xl',
                warna ?? 'text-tv-muted',
              )}
            >
              {item.sub}
            </p>
          </div>
        )
      })}
    </section>
  )
}
