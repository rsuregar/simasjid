import { vi } from 'vitest'
import type { OpsiPemainYT } from '#/lib/tv/youtube-api'

/** Pengganti `window.YT.Player` untuk tes: tidak memuat apa pun dari jaringan. */
export class PemainPalsu {
  static semua: PemainPalsu[] = []
  waktu = 0
  total = 0
  state = -1
  bisu = false
  dimuat: string[] = []
  dilepas = false
  readonly play = vi.fn(() => {
    this.state = 1
  })
  readonly mute = vi.fn(() => {
    this.bisu = true
  })
  readonly unMute = vi.fn(() => {
    this.bisu = false
  })

  constructor(
    readonly elemen: HTMLElement,
    readonly opsi: OpsiPemainYT,
  ) {
    PemainPalsu.semua.push(this)
  }

  loadVideoById = (o: { videoId: string }) => {
    this.dimuat.push(o.videoId)
    this.state = 3
  }
  getCurrentTime = () => this.waktu
  getDuration = () => this.total
  getPlayerState = () => this.state
  playVideo = () => this.play()
  destroy = () => {
    this.dilepas = true
    this.elemen.remove()
  }

  siap() {
    this.opsi.events?.onReady?.({ target: this as never })
  }
  ubahState(s: number) {
    this.state = s
    this.opsi.events?.onStateChange?.({ data: s, target: this as never })
  }
  galat(kode: number) {
    this.opsi.events?.onError?.({ data: kode, target: this as never })
  }
  diblokir() {
    this.opsi.events?.onAutoplayBlocked?.({ target: this as never })
  }
}
