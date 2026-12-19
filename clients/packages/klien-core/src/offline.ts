import {
  hitungJadwalKemenagLokal,
  tambahHariIso,
  terapkanKoreksiOffline,
} from './jadwal'

/**
 * Pembantu layar cadangan offline Android TV saat perangkat menyala (cold boot)
 * tanpa koneksi internet sama sekali dan iframe `/tv` belum bisa dimuat.
 */

export type NamaWaktuSalat =
  | 'imsak'
  | 'subuh'
  | 'terbit'
  | 'dhuha'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya'

export type KoreksiMenitOffline = Partial<Record<NamaWaktuSalat, number>>

export type BarisJadwalOffline = {
  tanggal: string
  imsak?: string
  subuh: string
  terbit: string
  dhuha?: string
  dzuhur: string
  ashar: string
  maghrib: string
  isya: string
}

export type SnapshotTvOffline = {
  masjid?: {
    nama?: string
    alamat?: string
    lat?: number
    lng?: number
    zonaWaktu?: string
    koreksiMenit?: KoreksiMenitOffline
  }
  jadwal?: BarisJadwalOffline[]
  dibuatPada?: string
}

export type RingkasanOfflineTv = {
  namaMasjid: string
  alamat: string
  tanggalTeks: string
  jamTeks: string
  detikTeks: string
  jadwalHariIni: BarisJadwalOffline | null
  /** true bila jadwal hari ini atau besok dihitung di perangkat karena cache habis. */
  perkiraanLokal: boolean
  berikutnya: {
    nama: string
    jam: string
    hitungMundur: string
  } | null
}

const URUTAN_SALAT: ReadonlyArray<{
  kunci: keyof Pick<
    BarisJadwalOffline,
    'subuh' | 'terbit' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya'
  >
  label: string
}> = [
  { kunci: 'subuh', label: 'Subuh' },
  { kunci: 'terbit', label: 'Terbit' },
  { kunci: 'dzuhur', label: 'Dzuhur' },
  { kunci: 'ashar', label: 'Ashar' },
  { kunci: 'maghrib', label: 'Maghrib' },
  { kunci: 'isya', label: 'Isya' },
]

function parseMenit(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})/)
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

function formatHitungMundur(detik: number): string {
  const d = Math.max(0, Math.floor(detik))
  const jam = Math.floor(d / 3600)
  const menit = Math.floor((d % 3600) / 60)
  const sisa = d % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return jam > 0
    ? `${pad(jam)}:${pad(menit)}:${pad(sisa)}`
    : `${pad(menit)}:${pad(sisa)}`
}

function resolusiZona(zonaRaw?: string): string {
  const kandidat = zonaRaw || 'Asia/Jakarta'
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: kandidat })
    return kandidat
  } catch {
    return 'Asia/Jakarta'
  }
}

export function hitungRingkasanOfflineTv(
  snapshot: SnapshotTvOffline | null,
  nowMs: number,
): RingkasanOfflineTv {
  const zona = resolusiZona(snapshot?.masjid?.zonaWaktu)
  const tanggalIso = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(nowMs))

  const bagianWaktu = new Intl.DateTimeFormat('en-GB', {
    timeZone: zona,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(nowMs))

  const rawJam = bagianWaktu.find((p) => p.type === 'hour')?.value ?? '00'
  const jam = rawJam === '24' ? '00' : rawJam
  const menit = bagianWaktu.find((p) => p.type === 'minute')?.value ?? '00'
  const detik = bagianWaktu.find((p) => p.type === 'second')?.value ?? '00'
  const detikSekarang = Number(jam) * 3600 + Number(menit) * 60 + Number(detik)

  const tanggalTeks = new Intl.DateTimeFormat('id-ID', {
    timeZone: zona,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(nowMs))

  const daftar = snapshot?.jadwal ?? []
  const hariIniCache = daftar.find((j) => j.tanggal === tanggalIso) ?? null
  const besokIso = tambahHariIso(tanggalIso, 1)
  const besokCache = daftar.find((j) => j.tanggal === besokIso) ?? null

  const lat = snapshot?.masjid?.lat
  const lng = snapshot?.masjid?.lng
  const koreksiMenit = snapshot?.masjid?.koreksiMenit
  const punyaKoordinat =
    typeof lat === 'number' &&
    Number.isFinite(lat) &&
    typeof lng === 'number' &&
    Number.isFinite(lng)

  const hitungLokal = (tanggal: string): BarisJadwalOffline | null => {
    if (!punyaKoordinat) return null
    const dasar = hitungJadwalKemenagLokal(tanggal, lat, lng, zona)
    return koreksiMenit ? terapkanKoreksiOffline(dasar, koreksiMenit) : dasar
  }

  const jadwalHariIni = hariIniCache ?? hitungLokal(tanggalIso)
  const jadwalBesok = besokCache ?? hitungLokal(besokIso)
  const perkiraanLokal = Boolean(
    (!hariIniCache && jadwalHariIni) || (!besokCache && jadwalBesok),
  )

  let berikutnya: RingkasanOfflineTv['berikutnya'] = null
  if (jadwalHariIni) {
    for (const item of URUTAN_SALAT) {
      const m = parseMenit(jadwalHariIni[item.kunci])
      if (m !== null && m * 60 > detikSekarang) {
        berikutnya = {
          nama: item.label,
          jam: jadwalHariIni[item.kunci],
          hitungMundur: formatHitungMundur(m * 60 - detikSekarang),
        }
        break
      }
    }
    if (!berikutnya && jadwalBesok) {
      const mSubuh = parseMenit(jadwalBesok.subuh)
      if (mSubuh !== null) {
        const sisaDetik = 86_400 - detikSekarang + mSubuh * 60
        berikutnya = {
          nama: 'Subuh',
          jam: jadwalBesok.subuh,
          hitungMundur: formatHitungMundur(sisaDetik),
        }
      }
    }
  }

  return {
    namaMasjid: snapshot?.masjid?.nama || 'SiMasjid TV',
    alamat: snapshot?.masjid?.alamat || '',
    tanggalTeks,
    jamTeks: `${jam}:${menit}`,
    detikTeks: detik,
    jadwalHariIni,
    perkiraanLokal,
    berikutnya,
  }
}
