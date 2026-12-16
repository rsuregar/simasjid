'use client'

import { cn } from '#/lib/utils'

const UKURAN = {
  lg: { wadah: 'h-7 gap-[5px]', bar: 'w-1.5 rounded-[2px]' },
  md: { wadah: 'h-6.5 gap-[4px]', bar: 'w-[5px] rounded-[2px]' },
  sm: { wadah: 'h-4.5 gap-[3px]', bar: 'w-1 rounded-[1.5px]' },
} as const

export type IkonEqualizerProps = {
  /** Beranimasi lembut saat audio murottal benar-benar berbunyi. */
  aktif?: boolean
  size?: keyof typeof UKURAN
  className?: string
  testId?: string
}

export function IkonEqualizer({
  aktif = false,
  size = 'lg',
  className,
  testId,
}: IkonEqualizerProps) {
  const { wadah, bar } = UKURAN[size]
  return (
    <span
      aria-hidden="true"
      data-testid={testId}
      data-animasi={aktif ? 'aktif' : 'diam'}
      className={cn(
        'inline-flex shrink-0 items-end text-tv-accent-solid',
        wadah,
        aktif && 'tv-eq-aktif',
        className,
      )}
    >
      <span
        className={cn('block h-full bg-current tv-eq-bar tv-eq-bar-1', bar)}
        style={aktif ? undefined : { transform: 'scaleY(0.62)' }}
      />
      <span
        className={cn('block h-full bg-current tv-eq-bar tv-eq-bar-2', bar)}
        style={aktif ? undefined : { transform: 'scaleY(1)' }}
      />
      <span
        className={cn('block h-full bg-current tv-eq-bar tv-eq-bar-3', bar)}
        style={aktif ? undefined : { transform: 'scaleY(0.76)' }}
      />
    </span>
  )
}
