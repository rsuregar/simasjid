'use client'

import { ExternalLink, Monitor } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import type { NamaTema } from '#/lib/tv/snapshot'
import { LABEL_TEMA, WARNA_PRATINJAU_TEMA } from '#/lib/tv/tema'
import { cn } from '@/lib/utils'

const PILIHAN_TEMA: ReadonlyArray<NamaTema> = [
  'zaitun',
  'raudhah',
  'andalusia',
  'kobalt',
]

export function PratinjauTvInteraktif() {
  const [tema, setTema] = useState<NamaTema>('zaitun')

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-[#274B3B] bg-[#0B1C14] p-2 shadow-2xl shadow-black/40 sm:p-3">
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#274B3B]/80 bg-[#0E231A]">
          <iframe
            key={tema}
            src={`/tv?pratinjau=1&tema=${tema}`}
            title={`Pratinjau langsung layar SiMasjid TV tema ${LABEL_TEMA[tema]}`}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
        <div className="mx-auto mt-2 h-1.5 w-20 rounded-full bg-[#274B3B]/80" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Pilih tema pratinjau TV"
        >
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#B7C8BF]">
            <Monitor className="size-3.5" aria-hidden="true" />
            Tema live:
          </span>
          {PILIHAN_TEMA.map((id) => {
            const aktif = tema === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTema(id)}
                className={cn(
                  'inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors',
                  aktif
                    ? 'border-[#E8C476] bg-[#C99B45]/20 text-[#F4F1E8]'
                    : 'border-[#274B3B] bg-[#132B20] text-[#B7C8BF] hover:border-[#C99B45]/60 hover:text-white',
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-white/25"
                  style={{ backgroundColor: WARNA_PRATINJAU_TEMA[id] }}
                />
                <span>{LABEL_TEMA[id]}</span>
              </button>
            )
          })}
        </div>

        <Link
          href={`/tv?pratinjau=1&tema=${tema}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-[#E8C476] hover:underline"
        >
          <span>Buka layar penuh</span>
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
