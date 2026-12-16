/**
 * Mesin interval polling adaptif untuk pola Two-Step CDN Signal (PRD §5.6)
 * dan ekstraktor URL media 7 hari untuk pengunduh offline native (PRD §5.4).
 */

export const INTERVAL_SIAGA_BAWAAN_MS = 15_000
export const INTERVAL_SESI_AKTIF_MS = 2_000

export function hitungIntervalSinyalMs(
  sesiAktifSampaiMs: number | null,
  nowMs: number,
  intervalSiagaMs: number = INTERVAL_SIAGA_BAWAAN_MS,
): number {
  if (sesiAktifSampaiMs !== null && sesiAktifSampaiMs > nowMs) {
    return INTERVAL_SESI_AKTIF_MS
  }
  return Math.max(5_000, intervalSiagaMs)
}

export type SnapshotMediaMinimal = {
  masjid?: {
    fotoLatarUrl?: string | null
  }
  qris?: {
    url?: string | null
  } | null
  tayangan?: Array<{
    gambarUrl?: string | null
  }>
  siaran?: Array<{
    jenis?: string
    audioUrl?: string | null
    daftar?: Array<{
      audioUrl?: string | null
    }>
  }>
}

/**
 * Mengumpulkan seluruh URL audio murottal & gambar pada snapshot agar
 * TvNativePlugin.unduhMedia dapat menyimpannya secara lokal (bebas CORS).
 */
export function ekstrakUrlMediaOffline(
  snapshot: SnapshotMediaMinimal,
  baseServerUrl: string,
): string[] {
  const hasil = new Set<string>()
  const normBase = baseServerUrl.replace(/\/+$/, '')

  const tambah = (url: string | null | undefined) => {
    if (!url || typeof url !== 'string') return
    const bersih = url.trim()
    if (!bersih) return
    if (bersih.startsWith('https://') || bersih.startsWith('http://')) {
      hasil.add(bersih)
    } else if (bersih.startsWith('/') && normBase) {
      hasil.add(`${normBase}${bersih}`)
    }
  }

  tambah(snapshot.masjid?.fotoLatarUrl)
  tambah(snapshot.qris?.url)
  for (const t of snapshot.tayangan ?? []) {
    tambah(t.gambarUrl)
  }
  for (const s of snapshot.siaran ?? []) {
    if (s.jenis === 'murottal') {
      tambah(s.audioUrl)
      for (const item of s.daftar ?? []) {
        tambah(item.audioUrl)
      }
    }
  }

  return Array.from(hasil)
}

export function normalisasiUrlServer(input: string): string | null {
  const bersih = input.trim().replace(/\/+$/, '')
  if (!bersih) return null
  const denganSkema =
    bersih.startsWith('http://') || bersih.startsWith('https://')
      ? bersih
      : `https://${bersih}`
  try {
    const u = new URL(denganSkema)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    return `${u.protocol}//${u.host}${u.pathname === '/' ? '' : u.pathname}`
  } catch {
    return null
  }
}
