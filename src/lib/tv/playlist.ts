import { jumlahAyatSurat } from './jumlah-ayat'
import type { TvSiaranItem } from './snapshot'

/** Satu video dalam antrean putar siaran YouTube. */
export type ItemVideo = { videoId: string; judul: string | null }

export type StatusItemPlaylist = 'selesai' | 'aktif' | 'berikutnya' | 'antri'

/**
 * Antrean video sebuah siaran. Snapshot lama (tanpa `daftar`) dan siaran satu
 * video jatuh ke `videoId` tunggal.
 */
export function ambilItemVideo(
  siaran: Pick<TvSiaranItem, 'videoId' | 'judul' | 'daftar'>,
): ItemVideo[] {
  const dariDaftar: ItemVideo[] = []
  for (const it of siaran.daftar ?? []) {
    if (it.videoId) dariDaftar.push({ videoId: it.videoId, judul: it.judul })
  }
  if (dariDaftar.length > 0) return dariDaftar
  return siaran.videoId
    ? [{ videoId: siaran.videoId, judul: siaran.judul }]
    : []
}

/** Satu surat dalam antrean putar siaran murottal. */
export type ItemMurottal = {
  suratNomor: number | null
  suratNama: string | null
  judul: string | null
  audioUrl: string
}

/**
 * Antrean surat sebuah siaran murottal. Hanya item beraudio yang ikut diputar;
 * snapshot lama (tanpa `daftar`) dan siaran satu surat jatuh ke `audioUrl`
 * tunggal. Urutannya jadi satu-satunya sumber indeks bagi pemutar dan layar.
 */
export function ambilItemMurottal(
  siaran:
    | Pick<
        TvSiaranItem,
        'audioUrl' | 'judul' | 'suratNomor' | 'suratNama' | 'daftar'
      >
    | null
    | undefined,
): ItemMurottal[] {
  if (!siaran) return []
  const dariDaftar: ItemMurottal[] = []
  for (const it of siaran.daftar ?? []) {
    if (it.audioUrl) {
      dariDaftar.push({
        suratNomor: it.suratNomor,
        suratNama: it.suratNama,
        judul: it.judul,
        audioUrl: it.audioUrl,
      })
    }
  }
  if (dariDaftar.length > 0) return dariDaftar
  return siaran.audioUrl
    ? [
        {
          suratNomor: siaran.suratNomor,
          suratNama: siaran.suratNama,
          judul: siaran.judul,
          audioUrl: siaran.audioUrl,
        },
      ]
    : []
}

/** `Surat ke-18 · 110 ayat`; bagian yang tak diketahui dilewati. */
export function teksSuratAyat(item: ItemMurottal): string {
  const ayat = jumlahAyatSurat(item.suratNomor)
  return [
    item.suratNomor ? `Surat ke-${item.suratNomor}` : '',
    ayat ? `${ayat} ayat` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Nama surat untuk layar: nama latin, lalu judul, lalu nomornya. */
export function namaItemMurottal(item: ItemMurottal): string {
  return (
    item.suratNama ||
    item.judul ||
    (item.suratNomor ? `Surat ${item.suratNomor}` : 'Murottal')
  )
}

export function indeksBerikutnya(i: number, n: number): number {
  return n > 0 ? (i + 1) % n : 0
}

export function indeksSebelumnya(i: number, n: number): number {
  return n > 0 ? (i - 1 + n) % n : 0
}

/**
 * Status tampilan sebuah item. Playlist berulang, jadi saat item terakhir
 * diputar, item pertama menjadi "berikutnya".
 */
export function statusItem(
  i: number,
  aktif: number,
  n: number,
): StatusItemPlaylist {
  if (i === aktif) return 'aktif'
  if (n > 1 && i === indeksBerikutnya(aktif, n)) return 'berikutnya'
  return i < aktif ? 'selesai' : 'antri'
}

/**
 * Potongan daftar yang ditampilkan bila playlist lebih panjang dari kartu:
 * item aktif selalu terlihat, dengan satu item selesai di atasnya.
 */
export function jendelaPlaylist(
  n: number,
  aktif: number,
  ukuran: number,
): { mulai: number; akhir: number } {
  if (n <= ukuran) return { mulai: 0, akhir: Math.max(0, n) }
  const mulai = Math.min(Math.max(0, aktif - 1), n - ukuran)
  return { mulai, akhir: mulai + ukuran }
}

/** `mm:ss`, atau `j:mm:ss` mulai satu jam. Nilai tak dikenal jadi `--:--`. */
export function formatDurasi(detik: number | null | undefined): string {
  if (detik == null || !Number.isFinite(detik) || detik < 0) return '--:--'
  const total = Math.floor(detik)
  const j = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const d = total % 60
  const dua = (n: number) => String(n).padStart(2, '0')
  return j > 0 ? `${j}:${dua(m)}:${dua(d)}` : `${dua(m)}:${dua(d)}`
}

/** Keterangan di bawah judul item pada kartu playlist. */
export function teksMetaItem(
  status: StatusItemPlaylist,
  durasiDetik: number | null | undefined,
  pemateri: string | null,
): string {
  const durasi = durasiDetik && durasiDetik > 0 ? formatDurasi(durasiDetik) : ''
  const label =
    status === 'aktif'
      ? 'Sedang diputar'
      : status === 'berikutnya'
        ? 'Berikutnya'
        : status === 'selesai'
          ? 'Selesai'
          : ''
  const bagian = status === 'antri' ? [durasi, pemateri ?? ''] : [label, durasi]
  return bagian.filter(Boolean).join(' · ')
}

export function urlThumbnailYoutube(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
}

type StorageMini = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export type PosisiYoutube = { i: number; t: number }

/**
 * Jeda terpanjang yang masih dianggap "lanjut": menjelang + iqamah + salat
 * tidak sampai satu jam. Lebih lama dari ini (mis. pekan depan) mulai dari awal.
 */
export const MAKS_UMUR_POSISI_MS = 90 * 60_000

const kunciPosisi = (siaranId: number) => `simasjid:tv:yt:${siaranId}`

/** `sessionStorage` bila tersedia (bisa ditolak peramban atau tak ada saat SSR). */
export function storageSesi(): StorageMini | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

export function simpanPosisiYoutube(
  storage: StorageMini | null,
  siaranId: number,
  items: readonly ItemVideo[],
  indeks: number,
  detik: number,
  nowMs: number,
): void {
  const item = items[indeks]
  if (!storage || !item || !Number.isFinite(detik)) return
  try {
    storage.setItem(
      kunciPosisi(siaranId),
      JSON.stringify({
        v: item.videoId,
        i: indeks,
        t: Math.max(0, detik),
        ts: nowMs,
      }),
    )
  } catch {
    // Penyimpanan penuh atau ditolak: lanjut tanpa posisi tersimpan.
  }
}

export function bacaPosisiYoutube(
  storage: StorageMini | null,
  siaranId: number,
  items: readonly ItemVideo[],
  nowMs: number,
): PosisiYoutube | null {
  if (!storage) return null
  try {
    const mentah = storage.getItem(kunciPosisi(siaranId))
    if (!mentah) return null
    const data: unknown = JSON.parse(mentah)
    if (typeof data !== 'object' || data === null) return null
    const { v, i, t, ts } = data as Record<string, unknown>
    if (
      typeof v !== 'string' ||
      typeof i !== 'number' ||
      typeof t !== 'number' ||
      typeof ts !== 'number' ||
      !Number.isInteger(i) ||
      !Number.isFinite(t) ||
      t < 0
    ) {
      return null
    }
    if (items[i]?.videoId !== v) return null
    if (nowMs - ts > MAKS_UMUR_POSISI_MS || nowMs < ts) return null
    return { i, t: Math.floor(t) }
  } catch {
    return null
  }
}
