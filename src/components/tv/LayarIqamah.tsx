'use client'

import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  formatHitungMundur,
  hitungProgres,
  namaWaktuLabel,
} from '#/lib/tv/progres'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { jamDiZona } from '#/lib/waktu/zona'
import { BilahProgres } from './BilahProgres'
import { StatusSinkron } from './StatusSinkron'

export type LayarIqamahProps = {
  snapshot: TvSnapshot
  keadaan: Extract<KeadaanTv, { jenis: 'iqamah' }>
  nowMs: number
  basi: { sejak: string } | null
  t: TokenTema
}

export function LayarIqamah({
  snapshot,
  keadaan,
  nowMs,
  basi,
  t,
}: LayarIqamahProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const jam = jamPenuh.slice(0, 5)
  const detik = jamPenuh.slice(6, 8)
  const adzanJam = jamDiZona(keadaan.adzanMs, zona).slice(0, 5)
  const iqamahJam = jamDiZona(keadaan.iqamahMs, zona).slice(0, 5)
  const hitung = formatHitungMundur(keadaan.iqamahMs - nowMs)
  const progres = hitungProgres(keadaan.adzanMs, keadaan.iqamahMs, nowMs)
  const namaWaktu = namaWaktuLabel(keadaan.waktu)

  return (
    <div className="relative h-full box-border py-16 px-20 flex flex-col">
      <header className="flex justify-between items-baseline gap-8">
        <p className="m-0 text-4xl font-bold">{snapshot.masjid.nama}</p>
        <div className="flex items-baseline gap-7">
          <StatusSinkron basi={basi} />
          <p className="m-0 text-[52px] font-extrabold tracking-[-0.02em]">
            {jam}
            <span className="text-3xl font-semibold text-tv-muted">
              :{detik}
            </span>
          </p>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center">
        <p className="m-0 text-[44px] font-medium text-tv-muted">
          Adzan {namaWaktu} telah berkumandang
        </p>
        <h2 className="mt-7 mx-0 mb-0 text-[64px] leading-[1.1] font-extrabold text-tv-accent">
          Iqamah dalam
        </h2>
        <p
          role="timer"
          className="mt-2 mx-0 mb-0 text-[360px] leading-[0.95] font-extrabold tracking-[-0.045em] text-tv-clock"
        >
          {hitung}
        </p>
        <p className="mt-10 mx-0 mb-0 text-[46px] font-semibold">
          Luruskan dan rapatkan shaf
        </p>
      </main>

      <footer className="flex flex-col gap-4">
        <BilahProgres progres={progres} t={t} width="100%" height={14} />
        <div className="flex justify-between text-3xl font-semibold text-tv-muted">
          <span>Adzan {adzanJam}</span>
          <span>Iqamah {iqamahJam}</span>
        </div>
      </footer>
    </div>
  )
}
