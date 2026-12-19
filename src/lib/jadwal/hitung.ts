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
// Kemenag memakai pengaman tambahan ~1 menit di Dzuhur (pergerakan matahari di sekitar kulminasi)
// dan koreksi kerendahan ufuk ~0.5–0.67 menit pada terbit/terbenam.
const IHTIYAT_DZUHUR_MENIT = 3
const PENYESUAIAN_TERBIT_MENIT = -2.5
const PENYESUAIAN_MAGHRIB_MENIT = 2.67
const SUDUT_DHUHA_DEG = 4.5
const SUDUT_TERBIT_DEG = -0.8333

function keJam(menit: number, zona: ZonaWaktu): string {
  return jamDiZona(menit * MS_MENIT, zona).slice(0, 5)
}

/** Ihtiyat +2 menit, dibulatkan ke atas ke menit penuh, lalu "HH:mm" di zona. */
function format(date: Date, zona: ZonaWaktu, ihtiyat = IHTIYAT_MENIT): string {
  return keJam(Math.ceil(date.getTime() / MS_MENIT + ihtiyat), zona)
}

/**
 * Terbit adalah batas akhir subuh, jadi ihtiyat dan dip ufuknya ke arah lebih awal
 * (−2.5 menit, dibulatkan ke bawah; cocok ≤ 1 menit dengan data Kemenag).
 */
function formatTerbit(date: Date, zona: ZonaWaktu): string {
  return keJam(
    Math.floor(date.getTime() / MS_MENIT + PENYESUAIAN_TERBIT_MENIT),
    zona,
  )
}

/**
 * Dhuha Kemenag dihitung saat ketinggian matahari mencapai 4,5° setelah terbit
 * (−0,8333°), lalu diberi ihtiyat +2 menit dan dibulatkan ke atas.
 */
function formatDhuha(
  tanggal: string,
  lat: number,
  terbit: Date,
  zona: ZonaWaktu,
): string {
  const [y = 2026, m = 1, d = 1] = tanggal.split('-').map(Number)
  const doy =
    Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1
  const g = ((2 * Math.PI) / 365) * (doy - 1)
  const deklinasi =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const latRad = (lat * Math.PI) / 180
  const sudutJam = (altDeg: number) => {
    const cosH =
      (Math.sin((altDeg * Math.PI) / 180) -
        Math.sin(latRad) * Math.sin(deklinasi)) /
      (Math.cos(latRad) * Math.cos(deklinasi))
    return (Math.acos(Math.max(-1, Math.min(1, cosH))) * 180) / Math.PI / 15
  }
  const selisihJam = Math.max(
    0,
    sudutJam(SUDUT_TERBIT_DEG) - sudutJam(SUDUT_DHUHA_DEG),
  )
  const dhuhaMs = terbit.getTime() + selisihJam * 3600000
  return keJam(Math.ceil(dhuhaMs / MS_MENIT + IHTIYAT_MENIT), zona)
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
    dhuha: formatDhuha(tanggal, lat, t.sunrise, zona),
    dzuhur: format(t.dhuhr, zona, IHTIYAT_DZUHUR_MENIT),
    ashar: format(t.asr, zona),
    maghrib: format(t.maghrib, zona, PENYESUAIAN_MAGHRIB_MENIT),
    isya: format(t.isha, zona),
    sumber: 'hitung',
  }
}
