'use client'

import { useEffect, useRef, useState } from 'react'
import {
  bacaPosisiYoutube,
  indeksBerikutnya,
  simpanPosisiYoutube,
  storageSesi,
  type ItemVideo,
  type PosisiYoutube,
} from '#/lib/tv/playlist'
import { muatApiYoutube, STATUS_YT, type PemainYT } from '#/lib/tv/youtube-api'

export type StatusPemainYoutube = 'memuat' | 'memutar' | 'jeda' | 'gagal'

export type UsePemutarYoutubeInput = {
  siaranId: number
  items: readonly ItemVideo[]
  /** Siaran langsung selalu mulai dari live, tidak dari detik terakhir. */
  langsung?: boolean
  /** `false` (mis. TV offline): pemain tidak dipasang. */
  aktif: boolean
}

export type PemutarYoutube = {
  /** Ref-callback untuk kontainer kosong tempat IFrame API memasang pemainnya. */
  refHost: (elemen: HTMLDivElement | null) => void
  indeks: number
  posisi: number
  durasi: number
  /** Durasi video yang sudah pernah diputar, per `videoId`. */
  durasiItem: Readonly<Record<string, number>>
  status: StatusPemainYoutube
  /** Browser menolak autoplay bersuara; video jalan tanpa suara. */
  suaraDiblokir: boolean
}

const TUNGGU_API_MS = 15_000
const CEK_BLOKIR_MS = 5_000
/** Video yang gagal dimuat dicoba lagi tiap 5 menit (PRD §9.2c). */
export const JEDA_ULANG_MS = 5 * 60_000
const SIMPAN_SETIAP_DETIK = 5

function posisiAwal(
  siaranId: number,
  items: readonly ItemVideo[],
  langsung: boolean,
): PosisiYoutube {
  if (langsung) return { i: 0, t: 0 }
  return (
    bacaPosisiYoutube(storageSesi(), siaranId, items, Date.now()) ?? {
      i: 0,
      t: 0,
    }
  )
}

/**
 * Memutar antrean video lewat YouTube IFrame Player API: lanjut ke video
 * berikutnya saat selesai (berulang), melewati video yang tak bisa diputar,
 * menyimpan posisi supaya siaran bisa dilanjutkan setelah salat, dan
 * melaporkan posisi serta durasi untuk bilah progres.
 */
export function usePemutarYoutube({
  siaranId,
  items,
  langsung = false,
  aktif,
}: UsePemutarYoutubeInput): PemutarYoutube {
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  const kunciItems = items.map((it) => it.videoId).join(',')

  const [awal] = useState(() => posisiAwal(siaranId, items, langsung))
  const [indeks, setIndeks] = useState(awal.i)
  const [posisi, setPosisi] = useState(awal.t)
  const [durasi, setDurasi] = useState(0)
  const [durasiItem, setDurasiItem] = useState<Record<string, number>>({})
  const [status, setStatus] = useState<StatusPemainYoutube>('memuat')
  const [suaraDiblokir, setSuaraDiblokir] = useState(false)
  const [percobaan, setPercobaan] = useState(0)

  const itemsRef = useRef(items)
  const indeksRef = useRef(awal.i)
  const mulaiDetikRef = useRef(awal.t)
  const pemainRef = useRef<PemainYT | null>(null)

  useEffect(() => {
    itemsRef.current = items
  })

  useEffect(() => {
    const daftar = itemsRef.current
    if (!aktif || !host || daftar.length === 0) return

    let batal = false
    let gagalBerturut = 0
    let detik = 0
    let pemain: PemainYT | null = null
    let timerPoll: number | undefined
    let timerBlokir: number | undefined

    const timerApi = window.setTimeout(() => {
      if (!batal && !pemain) setStatus('gagal')
    }, TUNGGU_API_MS)

    const simpan = () => {
      if (langsung || !pemain) return
      try {
        simpanPosisiYoutube(
          storageSesi(),
          siaranId,
          itemsRef.current,
          indeksRef.current,
          pemain.getCurrentTime(),
          Date.now(),
        )
      } catch {
        // Pemain belum siap atau sudah dilepas.
      }
    }

    const pindahKe = (i: number) => {
      const item = itemsRef.current[i]
      if (!pemain || !item) return
      indeksRef.current = i
      setIndeks(i)
      setPosisi(0)
      setDurasi(0)
      pemain.loadVideoById({ videoId: item.videoId, startSeconds: 0 })
    }

    const lanjut = () =>
      pindahKe(indeksBerikutnya(indeksRef.current, itemsRef.current.length))

    const hadapiSuaraDiblokir = () => {
      if (!pemain) return
      try {
        pemain.mute()
        pemain.playVideo()
      } catch {
        return
      }
      setSuaraDiblokir(true)
    }

    const baca = () => {
      if (!pemain) return
      let t: number
      let d: number
      let s: number
      try {
        t = pemain.getCurrentTime()
        d = pemain.getDuration()
        s = pemain.getPlayerState()
      } catch {
        return
      }
      if (Number.isFinite(t)) setPosisi(Math.floor(t))
      // Durasi video sebelumnya masih bisa terbaca sesaat setelah pindah.
      if (
        (s === STATUS_YT.MEMUTAR || s === STATUS_YT.JEDA) &&
        Number.isFinite(d) &&
        d > 0
      ) {
        const dd = Math.floor(d)
        setDurasi(dd)
        const id = itemsRef.current[indeksRef.current]?.videoId
        if (id) {
          setDurasiItem((prev) =>
            prev[id] === dd ? prev : { ...prev, [id]: dd },
          )
        }
      }
      detik += 1
      if (detik % SIMPAN_SETIAP_DETIK === 0) simpan()
    }

    muatApiYoutube()
      .then((YT) => {
        if (batal) return
        const elemen = document.createElement('div')
        host.appendChild(elemen)
        const i = indeksRef.current < daftar.length ? indeksRef.current : 0
        indeksRef.current = i
        const start = mulaiDetikRef.current
        mulaiDetikRef.current = 0
        pemain = new YT.Player(elemen, {
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          videoId: daftar[i]!.videoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            playsinline: 1,
            modestbranding: 1,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            ...(start > 0 ? { start } : {}),
          },
          events: {
            onReady: () => {
              window.clearTimeout(timerApi)
              timerPoll = window.setInterval(baca, 1000)
              timerBlokir = window.setTimeout(() => {
                const s = pemain?.getPlayerState()
                if (s === STATUS_YT.BELUM_MULAI || s === STATUS_YT.TERANTRI) {
                  hadapiSuaraDiblokir()
                }
              }, CEK_BLOKIR_MS)
            },
            onAutoplayBlocked: hadapiSuaraDiblokir,
            onStateChange: (e) => {
              if (e.data === STATUS_YT.MEMUTAR) {
                gagalBerturut = 0
                setStatus('memutar')
              } else if (e.data === STATUS_YT.JEDA) {
                setStatus('jeda')
              } else if (e.data === STATUS_YT.SELESAI) {
                lanjut()
              }
            },
            onError: () => {
              gagalBerturut += 1
              if (gagalBerturut >= itemsRef.current.length) {
                setStatus('gagal')
                return
              }
              lanjut()
            },
          },
        })
        pemainRef.current = pemain
      })
      .catch(() => {
        if (!batal) setStatus('gagal')
      })

    return () => {
      batal = true
      window.clearTimeout(timerApi)
      window.clearTimeout(timerBlokir)
      window.clearInterval(timerPoll)
      simpan()
      try {
        pemain?.destroy()
      } catch {
        // Sudah dilepas.
      }
      host.replaceChildren()
      pemainRef.current = null
    }
  }, [aktif, host, kunciItems, siaranId, langsung, percobaan])

  useEffect(() => {
    if (status !== 'gagal' || !aktif) return
    const id = window.setTimeout(() => {
      indeksRef.current = 0
      setIndeks(0)
      setPosisi(0)
      setDurasi(0)
      setStatus('memuat')
      setPercobaan((p) => p + 1)
    }, JEDA_ULANG_MS)
    return () => window.clearTimeout(id)
  }, [status, aktif])

  useEffect(() => {
    if (!suaraDiblokir) return
    const bukaSuara = () => {
      try {
        pemainRef.current?.unMute()
      } catch {
        // Pemain sudah dilepas.
      }
      setSuaraDiblokir(false)
    }
    window.addEventListener('keydown', bukaSuara, { once: true })
    window.addEventListener('pointerdown', bukaSuara, { once: true })
    return () => {
      window.removeEventListener('keydown', bukaSuara)
      window.removeEventListener('pointerdown', bukaSuara)
    }
  }, [suaraDiblokir])

  return {
    refHost: setHost,
    indeks,
    posisi,
    durasi,
    durasiItem,
    status,
    suaraDiblokir,
  }
}
