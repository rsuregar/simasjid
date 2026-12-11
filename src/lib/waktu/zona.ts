export type ZonaWaktu = 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura'

// Indonesia tidak memakai DST, jadi offset tetap cukup (tanpa library zona waktu).
const OFFSET_JAM: Record<ZonaWaktu, number> = {
  'Asia/Jakarta': 7,
  'Asia/Makassar': 8,
  'Asia/Jayapura': 9,
}

const MS_JAM = 3_600_000
const MS_HARI = 86_400_000

export function zonaDariProvinsi(provinsi: string): ZonaWaktu {
  const p = provinsi.toLowerCase()
  if (/papua|maluku/.test(p)) return 'Asia/Jayapura'
  if (
    /bali|nusa tenggara|kalimantan (selatan|timur|utara)|sulawesi|gorontalo/.test(
      p,
    )
  ) {
    return 'Asia/Makassar'
  }
  return 'Asia/Jakarta'
}

const dua = (n: number) => String(n).padStart(2, '0')

/** Date yang komponen UTC-nya menunjukkan waktu dinding di zona masjid. */
function dinding(ms: number, zona: ZonaWaktu): Date {
  return new Date(ms + OFFSET_JAM[zona] * MS_JAM)
}

export function tanggalDiZona(ms: number, zona: ZonaWaktu): string {
  const d = dinding(ms, zona)
  return `${d.getUTCFullYear()}-${dua(d.getUTCMonth() + 1)}-${dua(d.getUTCDate())}`
}

export function jamDiZona(ms: number, zona: ZonaWaktu): string {
  const d = dinding(ms, zona)
  return `${dua(d.getUTCHours())}:${dua(d.getUTCMinutes())}:${dua(d.getUTCSeconds())}`
}

/** 0 = Minggu … 5 = Jumat. */
export function hariDiZona(ms: number, zona: ZonaWaktu): number {
  return dinding(ms, zona).getUTCDay()
}

/** `tanggal` YYYY-MM-DD dan `jam` HH:mm (atau HH:mm:ss) di zona → epoch ms. */
export function keEpoch(tanggal: string, jam: string, zona: ZonaWaktu): number {
  const [h = 0, m = 0, s = 0] = jam.split(':').map(Number)
  return (
    Date.parse(`${tanggal}T00:00:00Z`) +
    ((h - OFFSET_JAM[zona]) * 3600 + m * 60 + s) * 1000
  )
}

export function tambahHari(tanggal: string, n: number): string {
  const ms = Date.parse(`${tanggal}T00:00:00Z`) + n * MS_HARI
  return new Date(ms).toISOString().slice(0, 10)
}
