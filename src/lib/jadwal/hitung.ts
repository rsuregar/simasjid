import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Rounding,
} from 'adhan'
import { jamDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { geserJam } from './koreksi'
import type { JadwalHari } from './types'

const MS_MENIT = 60000
const IHTIYAT_MENIT = 2

/** Ihtiyat +2 menit, dibulatkan ke atas ke menit penuh, lalu "HH:mm" di zona. */
function format(date: Date, zona: ZonaWaktu): string {
  const ms = Math.ceil((date.getTime() + IHTIYAT_MENIT * MS_MENIT) / MS_MENIT)
  return jamDiZona(ms * MS_MENIT, zona).slice(0, 5)
}

/** Jadwal cadangan bila Kemenag tak terjangkau: Subuh 20°, Isya 18°, Syafi'i. */
export function hitungJadwal(
  tanggal: string,
  lat: number,
  lng: number,
  zona: ZonaWaktu,
): JadwalHari {
  const params = CalculationMethod.Other()
  params.fajrAngle = 20
  params.ishaAngle = 18
  params.madhab = Madhab.Shafi
  params.rounding = Rounding.None

  // adhan membaca tahun/bulan/hari dari komponen lokal Date.
  const [y = 0, m = 1, d = 1] = tanggal.split('-').map(Number)
  const t = new PrayerTimes(
    new Coordinates(lat, lng),
    new Date(y, m - 1, d),
    params,
  )

  const subuh = format(t.fajr, zona)
  const terbit = format(t.sunrise, zona)
  // dhuha dihitung dari terbit yang sudah berihtiyat dan dibulatkan.
  return {
    tanggal,
    imsak: geserJam(subuh, -10),
    subuh,
    terbit,
    dhuha: geserJam(terbit, 25),
    dzuhur: format(t.dhuhr, zona),
    ashar: format(t.asr, zona),
    maghrib: format(t.maghrib, zona),
    isya: format(t.isha, zona),
    sumber: 'hitung',
  }
}
