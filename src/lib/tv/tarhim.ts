import type { JadwalHari } from '#/lib/jadwal/types'
import { keEpoch, type ZonaWaktu } from '#/lib/waktu/zona'

export const WAKTU_TARHIM = [
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
] as const

export type WaktuTarhim = (typeof WAKTU_TARHIM)[number]

export const LABEL_WAKTU_TARHIM: Record<WaktuTarhim, string> = {
  subuh: 'Subuh',
  dzuhur: 'Dzuhur',
  ashar: 'Ashar',
  maghrib: 'Maghrib',
  isya: 'Isya',
}

export type KonfigurasiTarhim = {
  url: string | null | undefined
  menitSebelum: number | undefined
  waktu: readonly string[] | undefined
}

export type TarhimAktif = {
  kunci: string
  waktu: WaktuTarhim
  url: string
  adzanMs: number
}

const JEDA_HENTI_SEBELUM_ADZAN_MS = 10_000

/**
 * Menentukan apakah audio tarhim kustom sedang berada dalam jendela putar:
 * `[adzanMs - menitSebelum * 60_000, adzanMs - 10_000]`.
 */
export function hitungTarhimAktif(
  hariIni: JadwalHari | undefined,
  nowMs: number,
  zona: ZonaWaktu,
  konfig: KonfigurasiTarhim,
): TarhimAktif | null {
  const url = konfig.url?.trim()
  if (!hariIni || !url) return null
  const menit = Math.min(30, Math.max(1, konfig.menitSebelum ?? 10))
  const daftarWaktu = new Set(konfig.waktu ?? ['subuh', 'maghrib'])
  if (daftarWaktu.size === 0) return null

  for (const w of WAKTU_TARHIM) {
    if (!daftarWaktu.has(w)) continue
    const jam = hariIni[w]
    if (!jam) continue
    const adzanMs = keEpoch(hariIni.tanggal, jam, zona)
    const mulaiMs = adzanMs - menit * 60_000
    const selesaiMs = adzanMs - JEDA_HENTI_SEBELUM_ADZAN_MS
    if (nowMs >= mulaiMs && nowMs < selesaiMs) {
      return {
        kunci: `${hariIni.tanggal}:${w}`,
        waktu: w,
        url,
        adzanMs,
      }
    }
  }
  return null
}
