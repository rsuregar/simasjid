'use client'

import type {
  IqamahMenit,
  JadwalHari,
  NamaWaktu,
  WaktuSalatWajib,
} from '#/lib/jadwal/types'
import { namaWaktuLabel, tambahMenitJam } from '#/lib/tv/progres'
import type { TokenTema } from '#/lib/tv/tema'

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
  t,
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
  const cellGap = tujuh ? 16 : 20
  const cellPad = tujuh ? '20px 20px' : '22px 24px'
  const namaSize = tujuh ? 28 : 30
  const waktuSize = tujuh ? 68 : 78
  const subSize = tujuh ? 20 : 24

  return (
    <section
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${daftar.length}, minmax(0, 1fr))`,
        gap: cellGap,
      }}
      aria-label="Jadwal salat hari ini"
    >
      {daftar.map((item) => {
        const { isNext, isPast } = item
        const bg = isNext ? t.fill : t.cell
        const border = isNext
          ? '1px solid transparent'
          : `1px solid ${t.border}`
        const shadow = isNext ? '0 14px 36px rgba(0,0,0,0.28)' : 'none'
        const nameColor = isNext ? t.onFill : isPast ? t.past : t.muted
        const timeColor = isNext ? t.onFill : isPast ? t.past : t.text
        const subColor = isNext ? t.onFill : isPast ? t.past : t.muted

        return (
          <div
            key={item.waktu}
            data-testid={`sel-jadwal-${item.waktu}`}
            data-lewat={isPast ? 'true' : undefined}
            style={{
              position: 'relative',
              boxSizing: 'border-box',
              padding: cellPad,
              borderRadius: 22,
              background: bg,
              border,
              boxShadow: shadow,
            }}
          >
            {isNext && (
              <span
                style={{
                  position: 'absolute',
                  top: -15,
                  right: 18,
                  fontSize: 16,
                  lineHeight: 1,
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  padding: '8px 12px',
                  borderRadius: 999,
                  background: t.onFill,
                  color: t.accentSolid,
                }}
              >
                {pill}
              </span>
            )}
            <p
              style={{
                margin: 0,
                fontSize: namaSize,
                lineHeight: 1.3,
                fontWeight: 600,
                color: nameColor,
              }}
            >
              {item.nama}
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: waktuSize,
                lineHeight: 1,
                fontWeight: 800,
                letterSpacing: '-0.035em',
                color: timeColor,
              }}
            >
              {item.jam}
            </p>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: subSize,
                lineHeight: 1.35,
                fontWeight: 500,
                color: subColor,
                whiteSpace: 'nowrap',
              }}
            >
              {item.sub}
            </p>
          </div>
        )
      })}
    </section>
  )
}
