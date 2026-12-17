'use client'

import { useEffect, useRef, useState } from 'react'
import type { TvSnapshot } from '#/lib/tv/snapshot'

export const KUNCI_SNAPSHOT = 'simasjid:snapshot:v1'
export const INTERVAL_SNAPSHOT_MS = 60_000
/** Interval cek sinyal versi server (`/api/tv/versi`); murah, tanpa DB. */
export const INTERVAL_VERSI_MS = 5_000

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

export function useSnapshot(
  masjidParam?: string,
  opsi?: { hint?: boolean },
): {
  snapshot: TvSnapshot | null
  suksesTerakhir: number | null
} {
  const [snapshot, setSnapshot] = useState<TvSnapshot | null>(null)
  const [suksesTerakhir, setSuksesTerakhir] = useState<number | null>(null)
  const etagRef = useRef<string | null>(null)
  const hint = opsi?.hint ?? false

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

    // Respons lama yang tiba terlambat tidak boleh menimpa yang lebih baru.
    let urutan = 0
    async function muat() {
      const saya = ++urutan
      try {
        const headers: Record<string, string> = {}
        if (etagRef.current) headers['If-None-Match'] = etagRef.current
        const res = await fetch(urlApi, { cache: 'no-cache', headers })
        if (!masihAktif() || saya !== urutan) return
        if (res.status === 304) {
          setSuksesTerakhir(Date.now())
          return
        }
        if (!res.ok) return
        const body: unknown = await res.json()
        if (!masihAktif() || saya !== urutan) return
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

    // Sinyal versi: bila server menaikkan `v` (ada perubahan admin), ambil
    // snapshot segera lewat jalur `muat()` yang sama (tanpa muat ulang halaman).
    let idVersi: number | undefined
    if (hint) {
      let baseline: number | null = null
      let berhenti = false
      const cekVersi = async () => {
        try {
          const res = await fetch('/api/tv/versi', { cache: 'no-store' })
          if (!masihAktif() || berhenti) return
          if (res.status === 404) {
            berhenti = true
            window.clearInterval(idVersi)
            return
          }
          if (!res.ok) return
          const body = (await res.json()) as { aktif?: unknown; v?: unknown }
          if (!masihAktif() || berhenti) return
          if (body.aktif === false) {
            berhenti = true
            window.clearInterval(idVersi)
            return
          }
          if (typeof body.v !== 'number') return
          if (baseline === null) {
            baseline = body.v
          } else if (body.v !== baseline) {
            baseline = body.v
            void muat()
          }
        } catch {
          // Jaringan gagal: abaikan; polling 60 detik tetap jadi jaring pengaman.
        }
      }
      void cekVersi()
      idVersi = window.setInterval(() => {
        void cekVersi()
      }, INTERVAL_VERSI_MS)
    }

    return () => {
      aktif = false
      window.clearInterval(id)
      window.clearInterval(idVersi)
    }
  }, [masjidParam, hint])

  return { snapshot, suksesTerakhir }
}
