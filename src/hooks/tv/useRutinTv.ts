'use client'

import { useEffect } from 'react'
import { jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

const INTERVAL_CEK_RELOAD_MS = 15_000
const JAM_RELOAD = '03:00'

export function useRutinTv(
  zona: ZonaWaktu | undefined,
  pratinjau = false,
): void {
  useEffect(() => {
    if (pratinjau) return

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw-tv.js', { scope: '/tv' })
        .catch(() => {})
    }

    let aktif = true
    const masihAktif = () => aktif
    let sentinel: WakeLockSentinel | null = null

    async function mintaWakeLock() {
      if (!masihAktif() || document.visibilityState !== 'visible') return
      if (!('wakeLock' in navigator)) return
      try {
        const baru = await navigator.wakeLock.request('screen')
        if (!masihAktif()) {
          await baru.release().catch(() => {})
          return
        }
        sentinel = baru
      } catch {
        // Abaikan bila Wake Lock ditolak (baterai lemah / belum didukung).
      }
    }

    void mintaWakeLock()

    const saatVisibilitasBerubah = () => {
      if (document.visibilityState === 'visible') void mintaWakeLock()
    }
    document.addEventListener('visibilitychange', saatVisibilitasBerubah)

    return () => {
      aktif = false
      document.removeEventListener('visibilitychange', saatVisibilitasBerubah)
      void sentinel?.release().catch(() => {})
      sentinel = null
    }
  }, [pratinjau])

  useEffect(() => {
    if (pratinjau || !zona) return

    let sebelumnya = {
      tanggal: tanggalDiZona(Date.now(), zona),
      jam: jamDiZona(Date.now(), zona).slice(0, 5),
    }

    const id = window.setInterval(() => {
      const sekarang = Date.now()
      const tanggal = tanggalDiZona(sekarang, zona)
      const jam = jamDiZona(sekarang, zona).slice(0, 5)

      const lewatiJamReload =
        (tanggal === sebelumnya.tanggal &&
          sebelumnya.jam < JAM_RELOAD &&
          jam >= JAM_RELOAD) ||
        (sebelumnya.tanggal < tanggal && jam >= JAM_RELOAD)

      sebelumnya = { tanggal, jam }
      if (lewatiJamReload) window.location.reload()
    }, INTERVAL_CEK_RELOAD_MS)

    return () => window.clearInterval(id)
  }, [zona, pratinjau])
}
