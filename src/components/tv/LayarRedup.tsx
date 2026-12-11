'use client'

import type { KeadaanTv } from '#/lib/tv/keadaan'
import { namaWaktuLabel } from '#/lib/tv/progres'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarRedupProps = {
  snapshot: TvSnapshot
  keadaan: Extract<KeadaanTv, { jenis: 'salat' | 'jumat' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarRedup({
  snapshot,
  keadaan,
  nowMs,
  basi,
}: LayarRedupProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const tanggal = tanggalDiZona(nowMs, zona)
  const isJumat = keadaan.jenis === 'jumat'
  const judul = isJumat
    ? 'Khutbah Jumat sedang berlangsung'
    : `Salat ${namaWaktuLabel(keadaan.waktu)} sedang berlangsung`
  const pesan = isJumat
    ? 'Dengarkan khutbah, mohon tidak berbicara'
    : 'Mohon matikan atau senyapkan HP'

  return (
    <div className="absolute inset-0 box-border py-16 px-20 flex flex-col bg-tv-dim text-[#8E9A9C]">
      <main className="flex-1 flex flex-col items-center justify-center gap-5.5 text-center">
        {isJumat && (
          <p className="m-0 text-3xl font-bold tracking-[0.12em] uppercase">
            {formatTanggalPanjang(tanggal)}
          </p>
        )}
        <h1 className="m-0 text-6xl leading-[1.15] font-bold text-[#C3CCCE]">
          {judul}
        </h1>
        <p className="m-0 text-[40px] leading-[1.3]">{pesan}</p>
        {isJumat && snapshot.petugasJumat?.khatib && (
          <p className="mt-2 mx-0 mb-0 text-[34px] leading-[1.3] font-semibold text-[#C3CCCE]">
            Khatib: {snapshot.petugasJumat.khatib}
          </p>
        )}
      </main>

      <footer className="flex justify-between items-baseline text-[28px]">
        <span>{snapshot.masjid.nama}</span>
        <div className="flex items-baseline gap-6">
          <StatusSinkron basi={basi} />
          <span className="text-[40px] font-bold">{jam}</span>
        </div>
      </footer>
    </div>
  )
}
