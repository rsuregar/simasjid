import { vi } from 'vitest'

type Pendengar = () => void

/**
 * Pengganti `Audio` peramban untuk tes. Mencatat setiap instans dan
 * menjalankan event seperti aslinya (`play`, `pause`, `ended`, `timeupdate`),
 * supaya hook pemutar bisa diuji tanpa peramban sungguhan.
 */
export class AudioPalsu {
  static semua: AudioPalsu[] = []
  /** Bila diisi, `play()` menolak dengan galat ini (mis. NotAllowedError). */
  static galatPlay: Error | null = null

  static get terakhir(): AudioPalsu {
    const a = AudioPalsu.semua.at(-1)
    if (!a) throw new Error('Belum ada instans Audio yang dibuat')
    return a
  }

  src: string
  volume = 1
  loop = false
  muted = false
  paused = true
  currentTime = 0
  duration = Number.NaN
  private pendengar = new Map<string, Set<Pendengar>>()

  play = vi.fn(() => {
    if (AudioPalsu.galatPlay) return Promise.reject(AudioPalsu.galatPlay)
    this.paused = false
    this.picu('play')
    return Promise.resolve()
  })

  pause = vi.fn(() => {
    if (this.paused) return
    this.paused = true
    this.picu('pause')
  })

  constructor(src: string) {
    this.src = src
    AudioPalsu.semua.push(this)
  }

  addEventListener(jenis: string, fn: Pendengar) {
    const set = this.pendengar.get(jenis) ?? new Set<Pendengar>()
    set.add(fn)
    this.pendengar.set(jenis, set)
  }

  removeEventListener(jenis: string, fn: Pendengar) {
    this.pendengar.get(jenis)?.delete(fn)
  }

  picu(jenis: string) {
    for (const fn of [...(this.pendengar.get(jenis) ?? [])]) fn()
  }

  /** Akhir berkas: peramban menjeda dulu, lalu memicu `ended`. */
  selesai() {
    this.paused = true
    this.picu('pause')
    this.picu('ended')
  }

  /** Berkas gagal dimuat (404, jaringan putus, format tak didukung). */
  galat() {
    this.paused = true
    this.picu('error')
  }

  /** Memajukan posisi putar; `total` mengisi durasi (metadata sudah dimuat). */
  setWaktu(detik: number, total?: number) {
    this.currentTime = detik
    if (total !== undefined) {
      this.duration = total
      this.picu('loadedmetadata')
    }
    this.picu('timeupdate')
  }
}
