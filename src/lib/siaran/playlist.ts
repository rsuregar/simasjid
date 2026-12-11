/** Satu entri playlist siaran: surat (murottal) atau video (YouTube). */
export type ItemPlaylist = {
  /** Murottal: nomor surat 1..114. */
  suratNomor?: number
  suratNama?: string
  /** YouTube: ID video 11 karakter. */
  videoId?: string
  judul?: string
}

export const MAKS_ITEM_PLAYLIST = 30
