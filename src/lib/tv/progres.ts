import type { NamaWaktu } from '#/lib/jadwal/types'

export function hitungProgres(
  dariMs: number,
  keMs: number,
  nowMs: number,
): number {
  if (keMs <= dariMs) return nowMs >= keMs ? 1 : 0
  return Math.min(1, Math.max(0, (nowMs - dariMs) / (keMs - dariMs)))
}

const dua = (n: number) => String(n).padStart(2, '0')

export function formatHitungMundur(sisaMs: number): string {
  const totalDetik = Math.max(0, Math.ceil(sisaMs / 1000))
  const jam = Math.floor(totalDetik / 3600)
  const menit = Math.floor((totalDetik % 3600) / 60)
  const detik = totalDetik % 60
  if (jam >= 1) {
    return `${dua(jam)}:${dua(menit)}:${dua(detik)}`
  }
  return `${dua(menit)}:${dua(detik)}`
}

export function tambahMenitJam(jam: string, menit: number): string {
  const [h = 0, m = 0] = jam.split(':').map(Number)
  const total = (((h * 60 + m + menit) % 1440) + 1440) % 1440
  return `${dua(Math.floor(total / 60))}:${dua(total % 60)}`
}

const LABEL_WAKTU: Record<NamaWaktu, string> = {
  imsak: 'Imsak',
  subuh: 'Subuh',
  terbit: 'Terbit',
  dhuha: 'Dhuha',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
}

export function namaWaktuLabel(waktu: NamaWaktu, isJumat = false): string {
  if (isJumat && waktu === 'dzuhur') return 'Jumat'
  return LABEL_WAKTU[waktu]
}
