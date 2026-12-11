'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import type { TampilanNormal } from '#/lib/tv/siklus'
import type { BunyiPengingat, TvSnapshot } from '#/lib/tv/snapshot'

export type SuaraPengingat = 'bip' | 'nada'

export type FilePengumuman =
  | '/suara/menjelang.mp3'
  | '/suara/iqamah-1-menit.mp3'
  | '/suara/salat-dimulai.mp3'
  | '/suara/jumat.mp3'

export type AksiSuara = {
  pengingat: SuaraPengingat | null
  pengumuman: FilePengumuman | null
}

export type CuplikanKeadaanSuara = KeadaanTv & {
  nowMs?: number
}

const JENDELA_IQAMAH_PENGUMUMAN_MS = 60_000
const BATAS_BAWAH_IQAMAH_MS = 5_000
const JEDA_BIP_KE_PENGUMUMAN_MS = 600

export function tentukanAksiSuara(
  prev: CuplikanKeadaanSuara | null,
  curr: CuplikanKeadaanSuara | null,
  bunyiPengingat: BunyiPengingat,
  suaraPengumuman: boolean,
): AksiSuara {
  if (!curr || !prev) {
    return { pengingat: null, pengumuman: null }
  }

  if (bunyiPengingat === 'mati' && !suaraPengumuman) {
    return { pengingat: null, pengumuman: null }
  }

  if (prev.jenis !== 'menjelang' && curr.jenis === 'menjelang') {
    return {
      pengingat: bunyiPengingat === 'mati' ? null : bunyiPengingat,
      pengumuman: suaraPengumuman ? '/suara/menjelang.mp3' : null,
    }
  }

  if (
    suaraPengumuman &&
    prev.jenis === 'iqamah' &&
    curr.jenis === 'iqamah' &&
    prev.iqamahMs === curr.iqamahMs &&
    curr.nowMs !== undefined
  ) {
    const sisaCurr = curr.iqamahMs - curr.nowMs
    const sisaPrev =
      prev.nowMs !== undefined ? prev.iqamahMs - prev.nowMs : Infinity
    if (
      sisaPrev > JENDELA_IQAMAH_PENGUMUMAN_MS &&
      sisaCurr <= JENDELA_IQAMAH_PENGUMUMAN_MS &&
      sisaCurr > BATAS_BAWAH_IQAMAH_MS
    ) {
      return { pengingat: null, pengumuman: '/suara/iqamah-1-menit.mp3' }
    }
  }

  if (prev.jenis !== 'salat' && curr.jenis === 'salat') {
    return {
      pengingat: null,
      pengumuman: suaraPengumuman ? '/suara/salat-dimulai.mp3' : null,
    }
  }

  if (prev.jenis !== 'jumat' && curr.jenis === 'jumat') {
    return {
      pengingat: null,
      pengumuman: suaraPengumuman ? '/suara/jumat.mp3' : null,
    }
  }

  return { pengingat: null, pengumuman: null }
}

export type UseSuaraTvInput = {
  snapshot: TvSnapshot | null
  keadaan: KeadaanTv | null
  tampilan: TampilanNormal | null
  nowMs: number
  disabled?: boolean
}

export type StatusMurottal = 'memutar' | 'jeda' | 'terblokir'

export function useSuaraTv({
  snapshot,
  keadaan,
  tampilan,
  nowMs,
  disabled = false,
}: UseSuaraTvInput): {
  perluAktifkan: boolean
  aktifkanSuara: () => void
  statusMurottal: StatusMurottal
  murottalBisu: boolean
  togglePlayPauseMurottal: () => void
  toggleBisuMurottal: () => void
  indeksPlaylist: number
} {
  const [perluAktifkan, setPerluAktifkan] = useState(false)
  const [statusMurottal, setStatusMurottal] = useState<StatusMurottal>('jeda')
  const [murottalBisu, setMurottalBisu] = useState(false)
  const [murottalInginPutar, setMurottalInginPutar] = useState(true)
  const prevRef = useRef<CuplikanKeadaanSuara | null>(null)
  const iqamahDiputarRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const efekAudioRef = useRef<HTMLAudioElement | null>(null)
  const murottalAudioRef = useRef<HTMLAudioElement | null>(null)
  const murottalUrlRef = useRef<string | null>(null)
  const pendingAksiRef = useRef<AksiSuara | null>(null)
  const timerPengumumanRef = useRef<number | null>(null)

  const bunyiPengingat: BunyiPengingat =
    snapshot?.masjid.bunyiPengingat ?? 'mati'
  const suaraPengumuman = snapshot?.masjid.suaraPengumuman ?? false
  const siaranMurottal =
    tampilan?.mode === 'murottal'
      ? tampilan.siaran
      : tampilan?.mode === 'posterSorotan'
        ? (tampilan.murottalAktif ?? null)
        : null
  const daftarPlaylist = (siaranMurottal?.daftar ?? []).filter(
    (it) => it.audioUrl,
  )
  const panjangPlaylist = daftarPlaylist.length
  const [posisiPlaylist, setPosisiPlaylist] = useState<{
    id: number
    i: number
  }>({ id: -1, i: 0 })
  const indeksPlaylist =
    panjangPlaylist > 0 && siaranMurottal && posisiPlaylist.id === siaranMurottal.id
      ? posisiPlaylist.i % panjangPlaylist
      : 0
  const idSiaranMurottal = siaranMurottal?.id ?? -1
  const murottalUrl =
    panjangPlaylist > 0
      ? (daftarPlaylist[indeksPlaylist]?.audioUrl ?? null)
      : (siaranMurottal?.audioUrl ?? null)
  const murottalBerjalanDiMode = Boolean(murottalUrl)
  const adaFiturSuara =
    !disabled &&
    (bunyiPengingat !== 'mati' || suaraPengumuman || murottalBerjalanDiMode)

  const bersihkanTimer = useCallback(() => {
    if (timerPengumumanRef.current !== null) {
      window.clearTimeout(timerPengumumanRef.current)
      timerPengumumanRef.current = null
    }
  }, [])

  const mainkanBip = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined') return true
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return true
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    const ctx = audioCtxRef.current
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        return false
      }
      if (ctx.state === 'suspended') {
        return false
      }
    }
    const t0 = ctx.currentTime
    const frekuensi = [660, 880]
    frekuensi.forEach((hz, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const mulai = t0 + idx * 0.28
      osc.type = 'sine'
      osc.frequency.setValueAtTime(hz, mulai)
      gain.gain.setValueAtTime(0.001, mulai)
      gain.gain.exponentialRampToValueAtTime(0.16, mulai + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, mulai + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(mulai)
      osc.stop(mulai + 0.25)
    })
    return true
  }, [])

  const mainkanFile = useCallback(
    async (
      src: string,
      setelahSelesai?: () => void,
    ): Promise<'ok' | 'blocked' | 'error'> => {
      if (typeof Audio === 'undefined') return 'error'
      try {
        efekAudioRef.current?.pause()
        const audio = new Audio(src)
        audio.volume = 0.85
        if (setelahSelesai) {
          audio.addEventListener('ended', setelahSelesai, { once: true })
        }
        efekAudioRef.current = audio
        await audio.play()
        return 'ok'
      } catch (err) {
        if (err instanceof Error && err.name === 'NotAllowedError') {
          return 'blocked'
        }
        return 'error'
      }
    },
    [],
  )

  const putarAksi = useCallback(
    async (aksi: AksiSuara) => {
      bersihkanTimer()
      if (!aksi.pengingat && !aksi.pengumuman) return

      if (aksi.pengingat === 'bip') {
        const berhasil = await mainkanBip()
        if (!berhasil) {
          pendingAksiRef.current = aksi
          setPerluAktifkan(true)
          return
        }
        if (aksi.pengumuman) {
          const file = aksi.pengumuman
          timerPengumumanRef.current = window.setTimeout(() => {
            void mainkanFile(file).then((status) => {
              if (status === 'blocked') {
                pendingAksiRef.current = { pengingat: null, pengumuman: file }
                setPerluAktifkan(true)
              }
            })
          }, JEDA_BIP_KE_PENGUMUMAN_MS)
        }
        return
      }

      if (aksi.pengingat === 'nada') {
        const fileLanjutan = aksi.pengumuman
        const status = await mainkanFile(
          '/suara/nada-pengingat.mp3',
          fileLanjutan
            ? () => {
                void mainkanFile(fileLanjutan).then((s) => {
                  if (s === 'blocked') {
                    pendingAksiRef.current = {
                      pengingat: null,
                      pengumuman: fileLanjutan,
                    }
                    setPerluAktifkan(true)
                  }
                })
              }
            : undefined,
        )
        if (status === 'blocked') {
          pendingAksiRef.current = aksi
          setPerluAktifkan(true)
        }
        return
      }

      if (aksi.pengumuman) {
        const status = await mainkanFile(aksi.pengumuman)
        if (status === 'blocked') {
          pendingAksiRef.current = aksi
          setPerluAktifkan(true)
        }
      }
    },
    [bersihkanTimer, mainkanBip, mainkanFile],
  )

  useEffect(() => {
    if (!adaFiturSuara) {
      queueMicrotask(() => setPerluAktifkan(false))
    }
  }, [adaFiturSuara])

  useEffect(() => {
    if (disabled || !keadaan) {
      prevRef.current = null
      return
    }

    const curr: CuplikanKeadaanSuara = { ...keadaan, nowMs }
    const prev = prevRef.current
    prevRef.current = curr

    if (!prev) return

    const aksi = tentukanAksiSuara(prev, curr, bunyiPengingat, suaraPengumuman)
    if (
      aksi.pengumuman === '/suara/iqamah-1-menit.mp3' &&
      curr.jenis === 'iqamah'
    ) {
      if (iqamahDiputarRef.current === curr.iqamahMs) {
        aksi.pengumuman = null
      } else {
        iqamahDiputarRef.current = curr.iqamahMs
      }
    }

    if (aksi.pengingat || aksi.pengumuman) {
      queueMicrotask(() => {
        void putarAksi(aksi)
      })
    }
  }, [disabled, keadaan, nowMs, bunyiPengingat, suaraPengumuman, putarAksi])

  useEffect(() => {
    if (disabled || !murottalBerjalanDiMode || !murottalUrl) {
      murottalAudioRef.current?.pause()
      queueMicrotask(() => setStatusMurottal('jeda'))
      return
    }
    if (typeof Audio === 'undefined') return

    if (!murottalAudioRef.current || murottalUrlRef.current !== murottalUrl) {
      murottalAudioRef.current?.pause()
      const audio = new Audio(murottalUrl)
      audio.volume = 0.65
      audio.loop = panjangPlaylist <= 1
      audio.addEventListener('ended', () => {
        if (panjangPlaylist > 1) {
          setPosisiPlaylist((prev) => ({
            id: idSiaranMurottal,
            i: (prev.id === idSiaranMurottal ? prev.i : 0) + 1,
          }))
        }
      })
      audio.muted = murottalBisu
      audio.addEventListener('play', () => setStatusMurottal('memutar'))
      audio.addEventListener('pause', () => {
        setStatusMurottal((prev) => (prev === 'terblokir' ? prev : 'jeda'))
      })
      murottalAudioRef.current = audio
      murottalUrlRef.current = murottalUrl
    }

    const audio = murottalAudioRef.current
    audio.muted = murottalBisu

    if (!murottalInginPutar) {
      if (!audio.paused) audio.pause()
      queueMicrotask(() => setStatusMurottal('jeda'))
      return
    }

    if (audio.paused) {
      void audio
        .play()
        .then(() => {
          setPerluAktifkan(false)
          setStatusMurottal('memutar')
        })
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === 'NotAllowedError') {
            setStatusMurottal('terblokir')
            setPerluAktifkan(true)
          }
        })
    }
  }, [
    disabled,
    murottalBerjalanDiMode,
    murottalUrl,
    murottalInginPutar,
    murottalBisu,
    panjangPlaylist,
    idSiaranMurottal,
  ])

  useEffect(() => {
    if (!murottalBerjalanDiMode) {
      queueMicrotask(() => setMurottalInginPutar(true))
    }
  }, [murottalBerjalanDiMode, murottalUrl])

  useEffect(() => {
    return () => {
      bersihkanTimer()
      efekAudioRef.current?.pause()
      efekAudioRef.current = null
      murottalAudioRef.current?.pause()
      murottalAudioRef.current = null
      murottalUrlRef.current = null
      void audioCtxRef.current?.close().catch(() => {})
      audioCtxRef.current = null
    }
  }, [bersihkanTimer])

  const aktifkanSuara = useCallback(() => {
    setPerluAktifkan(false)
    setMurottalInginPutar(true)
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {})
    }

    const pending = pendingAksiRef.current
    pendingAksiRef.current = null
    if (pending) {
      void putarAksi(pending)
    }

    if (
      !disabled &&
      murottalBerjalanDiMode &&
      murottalAudioRef.current &&
      murottalAudioRef.current.paused
    ) {
      void murottalAudioRef.current
        .play()
        .then(() => setStatusMurottal('memutar'))
        .catch((err: unknown) => {
          if (err instanceof Error && err.name === 'NotAllowedError') {
            setStatusMurottal('terblokir')
            setPerluAktifkan(true)
          }
        })
    }
  }, [disabled, murottalBerjalanDiMode, putarAksi])

  const togglePlayPauseMurottal = useCallback(() => {
    if (disabled || !murottalBerjalanDiMode || !murottalUrl) return
    const audio = murottalAudioRef.current
    if (!audio) {
      setMurottalInginPutar(true)
      return
    }
    if (!audio.paused) {
      audio.pause()
      setMurottalInginPutar(false)
      setStatusMurottal('jeda')
      return
    }
    setPerluAktifkan(false)
    setMurottalInginPutar(true)
    void audio
      .play()
      .then(() => {
        setPerluAktifkan(false)
        setStatusMurottal('memutar')
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'NotAllowedError') {
          setStatusMurottal('terblokir')
          setPerluAktifkan(true)
        }
      })
  }, [disabled, murottalBerjalanDiMode, murottalUrl])

  const toggleBisuMurottal = useCallback(() => {
    setMurottalBisu((prev) => {
      const next = !prev
      if (murottalAudioRef.current) {
        murottalAudioRef.current.muted = next
      }
      return next
    })
  }, [])

  return {
    perluAktifkan,
    aktifkanSuara,
    statusMurottal,
    murottalBisu,
    togglePlayPauseMurottal,
    toggleBisuMurottal,
    indeksPlaylist,
  }
}
