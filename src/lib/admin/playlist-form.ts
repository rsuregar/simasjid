import { MAKS_ITEM_PLAYLIST } from '#/lib/siaran/playlist'
import type { ItemPlaylist } from '#/lib/siaran/playlist'

/** Nama yang ditampilkan untuk item playlist (daftar dan pengumuman layar). */
export function namaItemPlaylist(
  item: ItemPlaylist,
  jenis: 'youtube' | 'murottal',
): string {
  if (jenis === 'murottal') {
    return item.suratNama || `Surat ${item.suratNomor ?? '?'}`
  }
  return item.judul || item.videoId || 'Video'
}

export type HasilTambahItem =
  { ok: true; daftar: ItemPlaylist[] } | { ok: false; pesan: string }

/** Tambah item ke akhir daftar; tolak duplikat (menurut `kunci`) dan daftar penuh. */
export function tambahItem(
  daftar: readonly ItemPlaylist[],
  item: ItemPlaylist,
  { kunci }: { kunci: (it: ItemPlaylist) => string | number | undefined },
): HasilTambahItem {
  if (daftar.length >= MAKS_ITEM_PLAYLIST) {
    return {
      ok: false,
      pesan: `Playlist sudah penuh (maksimal ${MAKS_ITEM_PLAYLIST} item)`,
    }
  }
  const k = kunci(item)
  if (k !== undefined && daftar.some((it) => kunci(it) === k)) {
    return { ok: false, pesan: 'Item ini sudah ada di playlist' }
  }
  return { ok: true, daftar: [...daftar, item] }
}

export function hapusItem(
  daftar: readonly ItemPlaylist[],
  indeks: number,
): ItemPlaylist[] {
  return daftar.filter((_, i) => i !== indeks)
}

/** Geser item satu posisi: -1 naik, 1 turun. Di ujung daftar tidak berubah. */
export function pindahItem(
  daftar: readonly ItemPlaylist[],
  indeks: number,
  arah: -1 | 1,
): ItemPlaylist[] {
  const tujuan = indeks + arah
  if (indeks < 0 || indeks >= daftar.length) return [...daftar]
  if (tujuan < 0 || tujuan >= daftar.length) return [...daftar]
  const salinan = [...daftar]
  ;[salinan[indeks], salinan[tujuan]] = [salinan[tujuan], salinan[indeks]]
  return salinan
}

export type PilihanForm = {
  jenis: 'youtube' | 'murottal'
  daftar: readonly ItemPlaylist[]
  /** Isi kolom tautan YouTube. */
  url: string
  /** Surat yang terpilih di pemilih murottal ('' bila belum memilih). */
  suratNomor: string
  suratNama: string
}

export type GalatPilihanTertunda = { id: string; pesan: string }

/**
 * Playlist sudah berisi, tetapi tautan atau surat di pemilih belum dimasukkan.
 * Pada playlist, isian pemilih tidak ikut tersimpan; tanpa pemeriksaan ini
 * pengurus mengira isiannya tersimpan padahal hilang begitu saja.
 */
export function pilihanBelumDitambahkan(
  f: PilihanForm,
): GalatPilihanTertunda | null {
  if (f.daftar.length === 0) return null
  if (f.jenis === 'youtube') {
    if (f.url.trim() === '') return null
    return {
      id: 'siaran-url',
      pesan:
        'Tautan YouTube ini belum ditambahkan ke playlist. Klik "Cek video" lalu "Tambah ke playlist", atau kosongkan kolom tautan.',
    }
  }
  if (f.suratNomor.trim() === '') return null
  const nama = f.suratNama.trim() || `Surat ${f.suratNomor}`
  return {
    id: 'siaran-surat',
    pesan: `Surat "${nama}" belum ditambahkan ke playlist. Klik "Tambah ke playlist" untuk memasukkannya.`,
  }
}
