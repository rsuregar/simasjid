'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvPengumumanDuka, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { StatusSinkron } from './StatusSinkron'

export type LayarDukaProps = {
  snapshot: TvSnapshot
  duka: TvPengumumanDuka
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarDuka({
  snapshot,
  duka,
  besok,
  keadaan,
  nowMs,
  basi,
}: LayarDukaProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jam = jamDiZona(nowMs, zona).slice(0, 5)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)

  return (
    <div
      data-testid="layar-duka"
      className="absolute inset-0 box-border py-16 px-20 bg-[#0F1211] text-[#EEF2F0] flex flex-col"
    >
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-5">
        <p
          lang="ar"
          dir="rtl"
          className="m-0 text-6xl leading-normal text-[#D8C7A0] font-arab"
        >
          إِنَّا لِلَّٰهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ
        </p>
        <p className="m-0 text-[32px] font-semibold text-[#A6B2AD]">
          Innalillahi wa inna ilaihi raji&apos;un
        </p>
        <p className="mt-4 mx-0 mb-0 text-[34px] font-medium text-[#A6B2AD]">
          Telah berpulang ke rahmatullah
        </p>
        <h1 className="m-0 text-[74px] leading-[1.15] font-extrabold text-white tracking-[-0.02em]">
          {duka.namaAlmarhum}
        </h1>
        {duka.keteranganDuka && (
          <p className="m-0 text-[34px] font-semibold text-[#D4DCD9]">
            {duka.keteranganDuka}
          </p>
        )}
        <p className="mt-2 mx-0 mb-0 text-4xl leading-[1.45] text-[#C5CECA] max-w-350">
          {duka.isi}
        </p>
      </main>

      <footer className="pt-7 border-t border-t-[rgba(238,242,240,0.14)] flex justify-between items-baseline gap-8">
        <span className="text-[28px] text-[#9BA8A3] font-medium">
          Kabar duka · {snapshot.masjid.nama}
        </span>

        <div className="flex items-baseline gap-9">
          <StatusSinkron basi={basi} />
          <span className="text-3xl font-semibold text-[#D8C7A0]">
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
