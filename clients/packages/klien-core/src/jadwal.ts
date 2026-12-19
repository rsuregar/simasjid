import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Rounding,
} from 'adhan'
import type {
  BarisJadwalOffline,
  KoreksiMenitOffline,
  NamaWaktuSalat,
} from './offline'

const MS_MENIT = 60_000
const IHTIYAT_MENIT = 2
const IHTIYAT_DZUHUR_MENIT = 3
const PENYESUAIAN_TERBIT_MENIT = -2.5
const PENYESUAIAN_MAGHRIB_MENIT = 2.67
const SUDUT_DHUHA_DEG = 4.5
const SUDUT_TERBIT_DEG = -0.8333
const MENIT_HARI = 1440

const OFFSET_JAM_ZONA: Record<string, number> = {
  'Asia/Jakarta': 7,
  'Asia/Makassar': 8,
  'Asia/Jayapura': 9,
}

function formatJamDiZona(ms: number, zona: string): string {
  const offset = OFFSET_JAM_ZONA[zona]
  if (offset !== undefined) {
    const d = new Date(ms + offset * 3_600_000)
    const hh = String(d.getUTCHours()).padStart(2, '0')
    const mm = String(d.getUTCMinutes()).padStart(2, '0')
    return `${hh}:${mm}`
  }

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: zona,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date(ms))
    const rawJam = parts.find((p) => p.type === 'hour')?.value ?? '00'
    const hh = rawJam === '24' ? '00' : rawJam
    const mm = parts.find((p) => p.type === 'minute')?.value ?? '00'
    return `${hh}:${mm}`
  } catch {
    return formatJamDiZona(ms, 'Asia/Jakarta')
  }
}

function keJam(menit: number, zona: string): string {
  return formatJamDiZona(menit * MS_MENIT, zona)
}

function formatWaktu(
  date: Date,
  zona: string,
  ihtiyat = IHTIYAT_MENIT,
): string {
  return keJam(Math.ceil(date.getTime() / MS_MENIT + ihtiyat), zona)
}

function formatTerbit(date: Date, zona: string): string {
  return keJam(
    Math.floor(date.getTime() / MS_MENIT + PENYESUAIAN_TERBIT_MENIT),
    zona,
  )
}

function formatDhuha(
  tanggal: string,
  lat: number,
  terbit: Date,
  zona: string,
): string {
  const [y = 2026, m = 1, d = 1] = tanggal.split('-').map(Number)
  const doy =
    Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86_400_000) + 1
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
  const dhuhaMs = terbit.getTime() + selisihJam * 3_600_000
  return keJam(Math.ceil(dhuhaMs / MS_MENIT + IHTIYAT_MENIT), zona)
}

/** Geser "HH:mm" sebanyak `menit`; hasil dijepit agar tetap di hari yang sama. */
export function geserJamOffline(jam: string, menit: number): string {
  const [h = 0, m = 0] = jam.split(':').map(Number)
  const total = Math.min(MENIT_HARI - 1, Math.max(0, h * 60 + m + menit))
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function tambahHariIso(tanggal: string, n: number): string {
  const ms = Date.parse(`${tanggal}T00:00:00Z`) + n * 86_400_000
  return new Date(ms).toISOString().slice(0, 10)
}

/**
 * Jadwal cadangan lokal memakai parameter Kemenag (Subuh 20°, Isya 18°, Syafi'i).
 * Salinan mandiri dari `src/lib/jadwal/hitung.ts` untuk paket `@simasjid/klien-core`.
 */
export function hitungJadwalKemenagLokal(
  tanggal: string,
  lat: number,
  lng: number,
  zona: string,
): BarisJadwalOffline {
  const params = CalculationMethod.Other()
  params.fajrAngle = 20
  params.ishaAngle = 18
  params.madhab = Madhab.Shafi
  params.rounding = Rounding.None

  // adhan membaca komponen tanggal lokal lalu menghasilkan instan UTC.
  // Memakai jam 12:00 lokal mencegah pergeseran tanggal di zona runtime mana pun.
  const [y = 0, m = 1, d = 1] = tanggal.split('-').map(Number)
  const t = new PrayerTimes(
    new Coordinates(lat, lng),
    new Date(y, m - 1, d, 12),
    params,
  )

  const subuh = formatWaktu(t.fajr, zona)
  return {
    tanggal,
    imsak: geserJamOffline(subuh, -10),
    subuh,
    terbit: formatTerbit(t.sunrise, zona),
    dhuha: formatDhuha(tanggal, lat, t.sunrise, zona),
    dzuhur: formatWaktu(t.dhuhr, zona, IHTIYAT_DZUHUR_MENIT),
    ashar: formatWaktu(t.asr, zona),
    maghrib: formatWaktu(t.maghrib, zona, PENYESUAIAN_MAGHRIB_MENIT),
    isya: formatWaktu(t.isha, zona),
  }
}

export function terapkanKoreksiOffline(
  hari: BarisJadwalOffline,
  koreksi: KoreksiMenitOffline,
): BarisJadwalOffline {
  const hasil: BarisJadwalOffline = { ...hari }
  const geser = (nama: NamaWaktuSalat, sumber: NamaWaktuSalat) => {
    const nilaiSaatIni = hasil[nama]
    const menit = koreksi[sumber] ?? 0
    if (nilaiSaatIni && menit) {
      hasil[nama] = geserJamOffline(nilaiSaatIni, menit)
    }
  }
  geser('subuh', 'subuh')
  geser('terbit', 'terbit')
  geser('dhuha', 'terbit')
  geser('dzuhur', 'dzuhur')
  geser('ashar', 'ashar')
  geser('maghrib', 'maghrib')
  geser('isya', 'isya')
  geser('imsak', koreksi.imsak ? 'imsak' : 'subuh')
  return hasil
}
