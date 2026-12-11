'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import {
  KEADAAN_KONTROL_AWAL,
  jedaTutupMs,
  petakanTombol,
  reduksiKontrol,
  type HasilKontrol,
  type KeadaanKontrol,
  type PerintahRemote,
  type TombolKontrol,
} from '#/lib/tv/kontrol-murottal'

export type AksiMurottal = {
  putarJeda: () => void
  berikutnya: () => void
  sebelumnya: () => void
  bisu: () => void
  lompat: (indeks: number) => void
}

export type UseKontrolMurottalInput = {
  /** Murottal sedang berjalan di layar dan remote boleh dipakai (bukan pratinjau). */
  aktif: boolean
  jumlah: number
  indeksAktif: number
  /** Suara masih diblokir peramban: tombol pertama hanya membuka kuncinya. */
  perluAktifkan: boolean
  aktifkanSuara: () => void
  aksi: AksiMurottal
}

/** Tombol yang cukup jelas sebagai "saya di sini" untuk membuka blokir suara. */
const TOMBOL_BUKA_BLOKIR = new Set([
  'Enter',
  ' ',
  'MediaPlayPause',
  'MediaPlay',
  'AudioPlay',
])

/** Tombol arah boleh berulang saat ditahan; sisanya cukup sekali per tekanan. */
const TOMBOL_ARAH = new Set<PerintahRemote>(['kiri', 'kanan', 'atas', 'bawah'])

/**
 * Menyambungkan papan tombol (remote TV) ke overlay kontrol murottal dan
 * pemutar audio. Satu pendengar `keydown` mengurus dua hal: membuka blokir
 * suara bila peramban menolak autoplay, dan menggerakkan overlay.
 */
export function useKontrolMurottal({
  aktif,
  jumlah,
  indeksAktif,
  perluAktifkan,
  aktifkanSuara,
  aksi,
}: UseKontrolMurottalInput): {
  keadaan: KeadaanKontrol
  /** Menekan sebuah tombol overlay dengan penunjuk (setara OK di remote). */
  tekan: (tombol: TombolKontrol) => void
  /** Memutar surat tertentu dari daftar (setara OK pada baris itu). */
  pilihSurat: (indeks: number) => void
} {
  const [keadaan, setKeadaan] = useState<KeadaanKontrol>(KEADAAN_KONTROL_AWAL)
  const keadaanRef = useRef<KeadaanKontrol>(KEADAAN_KONTROL_AWAL)
  const timerRef = useRef<number | null>(null)
  const terbaruRef = useRef({ aksi, jumlah, indeksAktif })

  useEffect(() => {
    terbaruRef.current = { aksi, jumlah, indeksAktif }
  })

  const hentikanTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const terapkan = useCallback(
    (hasil: HasilKontrol) => {
      keadaanRef.current = hasil.keadaan
      setKeadaan(hasil.keadaan)

      hentikanTimer()
      const jeda = jedaTutupMs(hasil.keadaan.fase)
      if (jeda !== null) {
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null
          const tertutup: KeadaanKontrol = {
            ...keadaanRef.current,
            fase: 'tutup',
          }
          keadaanRef.current = tertutup
          setKeadaan(tertutup)
        }, jeda)
      }

      const { aksi: a } = terbaruRef.current
      switch (hasil.efek?.jenis) {
        case 'putarJeda':
          a.putarJeda()
          break
        case 'berikutnya':
          a.berikutnya()
          break
        case 'sebelumnya':
          a.sebelumnya()
          break
        case 'bisu':
          a.bisu()
          break
        case 'lompat':
          a.lompat(hasil.efek.indeks)
          break
      }
    },
    [hentikanTimer],
  )

  const jalankan = useCallback(
    (dari: KeadaanKontrol, perintah: PerintahRemote) => {
      const { jumlah: n, indeksAktif: i } = terbaruRef.current
      terapkan(reduksiKontrol(dari, perintah, { jumlah: n, indeksAktif: i }))
    },
    [terapkan],
  )

  const tekan = useCallback(
    (tombol: TombolKontrol) =>
      jalankan({ ...keadaanRef.current, fase: 'kontrol', fokus: tombol }, 'ok'),
    [jalankan],
  )

  const pilihSurat = useCallback(
    (indeks: number) =>
      jalankan({ ...keadaanRef.current, fase: 'daftar', pilih: indeks }, 'ok'),
    [jalankan],
  )

  useEffect(() => {
    if (!aktif && !perluAktifkan) return

    const tanganiTombol = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (
        perluAktifkan &&
        (TOMBOL_BUKA_BLOKIR.has(e.key) || e.key.startsWith('Arrow'))
      ) {
        e.preventDefault()
        aktifkanSuara()
        return
      }

      if (!aktif) return
      const perintah = petakanTombol(e.key, e.keyCode)
      if (!perintah) return

      if (e.repeat && !TOMBOL_ARAH.has(perintah)) {
        e.preventDefault()
        return
      }

      const { jumlah: n, indeksAktif: i } = terbaruRef.current
      const hasil = reduksiKontrol(keadaanRef.current, perintah, {
        jumlah: n,
        indeksAktif: i,
      })
      if (hasil.ditangani) e.preventDefault()
      terapkan(hasil)
    }

    window.addEventListener('keydown', tanganiTombol)
    return () => window.removeEventListener('keydown', tanganiTombol)
  }, [aktif, perluAktifkan, aktifkanSuara, terapkan])

  // Murottal berhenti tampil (ganti layar, pratinjau): overlay ikut ditutup.
  useEffect(() => {
    if (aktif) return
    hentikanTimer()
    keadaanRef.current = KEADAAN_KONTROL_AWAL
    queueMicrotask(() => setKeadaan(KEADAAN_KONTROL_AWAL))
  }, [aktif, hentikanTimer])

  useEffect(() => hentikanTimer, [hentikanTimer])

  return { keadaan: aktif ? keadaan : KEADAAN_KONTROL_AWAL, tekan, pilihSurat }
}
