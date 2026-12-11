/**
 * Pembungkus tipis YouTube IFrame Player API
 * (https://developers.google.com/youtube/iframe_api_reference). Hanya bagian
 * yang dipakai TV yang diketik di sini.
 */

export const STATUS_YT = {
  BELUM_MULAI: -1,
  SELESAI: 0,
  MEMUTAR: 1,
  JEDA: 2,
  MENYANGGA: 3,
  TERANTRI: 5,
} as const

export type PemainYT = {
  loadVideoById: (opsi: { videoId: string; startSeconds?: number }) => void
  getCurrentTime: () => number
  getDuration: () => number
  getPlayerState: () => number
  playVideo: () => void
  mute: () => void
  unMute: () => void
  destroy: () => void
}

export type PeristiwaYT = { data: number; target: PemainYT }

export type OpsiPemainYT = {
  host?: string
  width?: string | number
  height?: string | number
  videoId?: string
  playerVars?: Record<string, string | number>
  events?: {
    onReady?: (e: { target: PemainYT }) => void
    onStateChange?: (e: PeristiwaYT) => void
    onError?: (e: PeristiwaYT) => void
    onAutoplayBlocked?: (e: { target: PemainYT }) => void
  }
}

export type NamespaceYT = {
  Player: new (elemen: HTMLElement, opsi: OpsiPemainYT) => PemainYT
}

type JendelaYT = Window & {
  YT?: Partial<NamespaceYT>
  onYouTubeIframeAPIReady?: () => void
}

const SKRIP_API = 'https://www.youtube.com/iframe_api'

let janjiApi: Promise<NamespaceYT> | null = null

/** Memuat skrip IFrame API sekali saja, lalu mengembalikan `window.YT`. */
export function muatApiYoutube(): Promise<NamespaceYT> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube IFrame API butuh peramban'))
  }
  const w = window as JendelaYT
  if (typeof w.YT?.Player === 'function') {
    return Promise.resolve(w.YT as NamespaceYT)
  }
  if (janjiApi) return janjiApi

  janjiApi = new Promise<NamespaceYT>((resolve, reject) => {
    const sebelumnya = w.onYouTubeIframeAPIReady
    w.onYouTubeIframeAPIReady = () => {
      sebelumnya?.()
      resolve(w.YT as NamespaceYT)
    }
    const skrip = document.createElement('script')
    skrip.src = SKRIP_API
    skrip.async = true
    skrip.onerror = () => {
      janjiApi = null
      w.onYouTubeIframeAPIReady = sebelumnya
      skrip.remove()
      reject(new Error('Gagal memuat YouTube IFrame API'))
    }
    document.head.appendChild(skrip)
  })
  return janjiApi
}
