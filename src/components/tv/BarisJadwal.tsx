'use client'

import type {
  IqamahMenit,
  JadwalHari,
  NamaWaktu,
  WaktuSalatWajib,
} from '#/lib/jadwal/types'
import { namaWaktuLabel, tambahMenitJam } from '#/lib/tv/progres'
import type { TokenTema } from '#/lib/tv/tema'
import { cn } from '#/lib/utils'

export type BarisJadwalProps = {
  hariIni: JadwalHari
  besok: JadwalHari
  berikutnyaWaktu: NamaWaktu
  isBesok: boolean
  isJumat: boolean
  ramadan: boolean
  iqamahMenit: IqamahMenit
  t: TokenTema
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
}: Omit<BarisJadwalProps, 't'>): ItemJadwal[] {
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

  const pill =
    ramadan && !isBesok && berikutnyaWaktu === 'maghrib'
      ? 'Berbuka'
      : isBesok
        ? 'Besok'
        : 'Berikutnya'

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
