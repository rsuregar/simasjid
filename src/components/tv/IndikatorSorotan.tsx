'use client'

import { cn } from '#/lib/utils'

export type IndikatorSorotanProps = {
  label: string
  progres: number
  indeks?: number
  total?: number
  className?: string
}

/**
 * Indikator progres & urutan layar sorotan penuh (Poster / Laporan Kas)
 * agar jamaah melihat durasi tayang dan posisi sorotan yang sedang aktif.
 */
export function IndikatorSorotan({
  label,
  progres,
  indeks = 0,
  total = 1,
  className,
}: IndikatorSorotanProps) {
  const persen = Math.min(100, Math.max(0, Math.round(progres * 100)))

  return (
    <div
      data-testid="indikator-sorotan"
      className={cn('flex items-center gap-5 shrink-0', className)}
    >
      <span className="shrink-0 text-lg font-bold tracking-[0.08em] uppercase text-tv-accent">
        {label}
        {total > 1 ? ` · ${indeks + 1} / ${total}` : ''}
      </span>

      <div
        role="progressbar"
        aria-label={`Durasi ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={persen}
        className="flex-1 h-2 rounded-full bg-tv-track overflow-hidden"
      >
        <div
          data-testid="indikator-sorotan-progres"
          className="h-full rounded-full bg-tv-accent-solid transition-[width] duration-1000 ease-linear"
          style={{ width: `${persen}%` }}
        />
      </div>

      {total > 1 && (
        <div
          data-testid="indikator-sorotan-dots"
          aria-hidden="true"
          className="flex items-center gap-2 shrink-0"
        >
          {Array.from({ length: total }, (_, i) => {
            const aktif = i === indeks
            return (
              <span
                key={i}
                className={cn(
                  aktif ? 'w-10 bg-tv-accent-solid' : 'w-2.5 bg-tv-track',
                  'h-2.5 rounded-full transition-[width,background-color] duration-300',
                )}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
