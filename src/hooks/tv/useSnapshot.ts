'use client'

import { useEffect, useRef, useState } from 'react'
import type { TvSnapshot } from '#/lib/tv/snapshot'

export const KUNCI_SNAPSHOT = 'simasjid:snapshot:v1'
export const INTERVAL_SNAPSHOT_MS = 60_000

export function parseSnapshot(mentah: unknown): TvSnapshot | null {
  let data: unknown = mentah
  if (typeof mentah === 'string') {
    try {
      data = JSON.parse(mentah)
    } catch {
      return null
    }
  }
  if (!data || typeof data !== 'object') return null
  const obj = data as Record<string, unknown>
  if (obj.versi !== 1) return null
  if (!obj.masjid || typeof obj.masjid !== 'object') return null
  const masjid = obj.masjid as Record<string, unknown>
  if (typeof masjid.zonaWaktu !== 'string') return null
  if (!obj.pengaturan || typeof obj.pengaturan !== 'object') return null
  if (!Array.isArray(obj.jadwal)) return null
  return data as TvSnapshot
}

export function useSnapshot(masjidParam?: string): {
  snapshot: TvSnapshot | null
  suksesTerakhir: number | null
} {
  const [snapshot, setSnapshot] = useState<TvSnapshot | null>(null)
  const [suksesTerakhir, setSuksesTerakhir] = useState<number | null>(null)
  const etagRef = useRef<string | null>(null)

  useEffect(() => {
    let aktif = true
    const masihAktif = () => aktif
    const kunci = masjidParam
      ? `${KUNCI_SNAPSHOT}:${masjidParam}`
      : KUNCI_SNAPSHOT
    const urlApi = masjidParam
      ? `/api/tv?masjid=${encodeURIComponent(masjidParam)}`
      : '/api/tv'
    etagRef.current = null

    queueMicrotask(() => {
      if (!masihAktif()) return
      try {
        const tersimpan = localStorage.getItem(kunci)
        if (tersimpan !== null) {
          const awal = parseSnapshot(tersimpan)
          if (awal) setSnapshot(awal)
        }
      } catch {
        // Abaikan bila localStorage tidak tersedia.
      }
    })

    async function muat() {
      try {
        const headers: Record<string, string> = {}
        if (etagRef.current) headers['If-None-Match'] = etagRef.current
        const res = await fetch(urlApi, { cache: 'no-cache', headers })
        if (!masihAktif()) return
        if (res.status === 304) {
          setSuksesTerakhir(Date.now())
          return
        }
        if (!res.ok) return
        const body: unknown = await res.json()
        if (!masihAktif()) return
        const valid = parseSnapshot(body)
        if (!valid) return
        try {
          localStorage.setItem(kunci, JSON.stringify(valid))
        } catch {
          // Abaikan bila localStorage penuh atau tidak tersedia.
        }
        const etag = res.headers.get('etag')
        if (etag) etagRef.current = etag
        setSnapshot(valid)
        setSuksesTerakhir(Date.now())
      } catch {
        // Jaringan atau parse gagal: pertahankan snapshot dan suksesTerakhir lama.
      }
    }

    void muat()
    const id = window.setInterval(() => {
      void muat()
    }, INTERVAL_SNAPSHOT_MS)

    return () => {
      aktif = false
      window.clearInterval(id)
    }
  }, [masjidParam])

  return { snapshot, suksesTerakhir }
}
