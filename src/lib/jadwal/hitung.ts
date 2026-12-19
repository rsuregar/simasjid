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

function keJam(menit: number, zona: ZonaWaktu): string {
  return jamDiZona(menit * MS_MENIT, zona).slice(0, 5)
}

/** Ihtiyat +2 menit, dibulatkan ke atas ke menit penuh, lalu "HH:mm" di zona. */
function format(date: Date, zona: ZonaWaktu): string {
  return keJam(Math.ceil(date.getTime() / MS_MENIT + IHTIYAT_MENIT), zona)
}

/**
 * Terbit adalah batas akhir subuh, jadi ihtiyat-nya ke arah lebih awal:
 * −2 menit, dibulatkan ke bawah (cocok dengan Kemenag, selisih 0–1 menit).
 */
function formatTerbit(date: Date, zona: ZonaWaktu): string {
  return keJam(Math.floor(date.getTime() / MS_MENIT - IHTIYAT_MENIT), zona)
}

/** Dhuha = matahari terbit (sebelum ihtiyat) + 25 menit, dibulatkan ke atas. */
function formatDhuha(terbit: Date, zona: ZonaWaktu): string {
  return keJam(Math.ceil(terbit.getTime() / MS_MENIT + 25), zona)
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

  // adhan hanya membaca tahun/bulan/hari dari komponen lokal Date; jam yang
  // dihasilkan adalah instan UTC, lalu diformat ke `zona` masjid. Tengah hari
  // lokal dipakai agar tanggal tidak bergeser di zona runtime mana pun (mis.
  // server UTC atau TV yang zonanya salah). Salinan: clients/packages/klien-core.
  const [y = 0, m = 1, d = 1] = tanggal.split('-').map(Number)
  const t = new PrayerTimes(
    new Coordinates(lat, lng),
    new Date(y, m - 1, d, 12),
    params,
  )

  const subuh = format(t.fajr, zona)
  return {
    tanggal,
    imsak: geserJam(subuh, -10),
    subuh,
    terbit: formatTerbit(t.sunrise, zona),
    dhuha: formatDhuha(t.sunrise, zona),
    dzuhur: format(t.dhuhr, zona),
    ashar: format(t.asr, zona),
    maghrib: format(t.maghrib, zona),
    isya: format(t.isha, zona),
    sumber: 'hitung',
  }
}
