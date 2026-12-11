'use client'

import { useEffect, useState } from 'react'

export const KUNCI_OFFSET = 'simasjid:offset'
export const INTERVAL_SINKRON_JAM_MS = 30 * 60_000

export function useJamServer(): { offsetMs: number } {
  const [offsetMs, setOffsetMs] = useState(0)

  useEffect(() => {
    let aktif = true
    const masihAktif = () => aktif

    queueMicrotask(() => {
      if (!masihAktif()) return
      try {
        const tersimpan = localStorage.getItem(KUNCI_OFFSET)
        if (tersimpan !== null) {
          const nilai = Number(tersimpan)
          if (Number.isFinite(nilai)) setOffsetMs(nilai)
        }
      } catch {
        // Abaikan bila localStorage tidak tersedia.
      }
    })

    async function sinkron() {
      try {
        const t0 = Date.now()
        const res = await fetch('/api/waktu')
        const t1 = Date.now()
        if (!masihAktif() || !res.ok) return
        const body: unknown = await res.json()
        if (
          !masihAktif() ||
          !body ||
          typeof body !== 'object' ||
          typeof (body as { now?: unknown }).now !== 'number' ||
          !Number.isFinite((body as { now: number }).now)
        ) {
          return
        }
        const offset = Math.round((body as { now: number }).now - (t0 + t1) / 2)
        try {
          localStorage.setItem(KUNCI_OFFSET, String(offset))
        } catch {
          // Abaikan bila localStorage penuh atau tidak tersedia.
        }
        setOffsetMs(offset)
      } catch {
        // Jaringan atau JSON gagal: pertahankan offset lama.
      }
    }

    void sinkron()
    const id = window.setInterval(() => {
      void sinkron()
    }, INTERVAL_SINKRON_JAM_MS)

    return () => {
      aktif = false
      window.clearInterval(id)
    }
  }, [])

  return { offsetMs }
}
