'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvPengumumanDarurat, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarDaruratProps = {
  snapshot: TvSnapshot
  darurat: TvPengumumanDarurat
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarDarurat({
  snapshot,
  darurat,
  besok,
  keadaan,
  nowMs,
  basi,
}: LayarDaruratProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const selesaiMs = Date.parse(darurat.selesai)
  const selesaiJam = !Number.isNaN(selesaiMs)
    ? jamDiZona(selesaiMs, zona).slice(0, 5)
    : ''
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)

  return (
    <div
      data-testid="layar-darurat"
      className="absolute inset-0 box-border bg-[#15110A] text-[#F5EFE2] flex flex-col"
    >
      <header className="bg-[#FFB31F] text-[#1C1300] py-7 px-20 flex items-center gap-5 shrink-0">
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <span className="text-3xl font-extrabold tracking-[0.14em] uppercase">
          PENGUMUMAN PENTING
        </span>
      </header>

      <main className="flex-1 min-h-0 py-16 px-20 flex flex-col justify-center gap-8">
        <h1 className="m-0 text-[74px] leading-[1.12] font-extrabold text-white tracking-[-0.02em]">
          {darurat.judul}
        </h1>
        <p className="m-0 text-[44px] leading-[1.4] font-medium text-[#E7DFCE] max-w-390">
          {darurat.isi}
        </p>
      </main>

      <footer className="pt-8 px-20 pb-12 border-t border-t-[rgba(255,179,31,0.22)] flex justify-between items-baseline gap-8">
        <span className="text-[28px] text-[#C9BEA8] font-medium">
          {selesaiJam
            ? `Ditampilkan sampai ${selesaiJam} · ${snapshot.masjid.nama}`
            : snapshot.masjid.nama}
        </span>

        <div className="flex items-baseline gap-9">
          <StatusSinkron basi={basi} />
          <span className="text-3xl font-semibold text-[#FFB31F]">
            Menuju {namaTarget} · {hitungMundur}
          </span>
          <span className="text-[56px] font-extrabold text-white tracking-[-0.02em]">
            {jam}
          </span>
        </div>
      </footer>
    </div>
  )
}
