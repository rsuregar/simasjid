'use client'

import { RefreshCw } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Button } from '#/components/ui/button'
import { cn } from '#/lib/utils'
import { perbaruiLayarTvAction } from './actions-tv'
import { ringkasHasilPerbarui } from './ringkas-perbarui-tv'
import { EVENT_TV_DIPERBARUI } from './tv-diperbarui'

type Props = {
  varian?: 'sidebar' | 'kartu'
  className?: string
}

export function TombolPerbaruiTv({ varian = 'kartu', className }: Props) {
  const [pending, mulai] = useTransition()
  const [pesan, setPesan] = useState<{
    jenis: 'ok' | 'galat'
    teks: string
  } | null>(null)

  function perbarui() {
    setPesan(null)
    mulai(async () => {
      try {
        const hasil = await perbaruiLayarTvAction()
        if (hasil.ok) {
          setPesan({ jenis: 'ok', teks: ringkasHasilPerbarui(hasil) })
          window.dispatchEvent(new CustomEvent(EVENT_TV_DIPERBARUI))
        } else {
          setPesan({ jenis: 'galat', teks: hasil.error })
        }
      } catch {
        setPesan({ jenis: 'galat', teks: 'Gagal memperbarui layar TV' })
      }
    })
  }

  const sidebar = varian === 'sidebar'

  return (
    <div className={cn('min-w-0', className)}>
      <Button
        type="button"
        variant={sidebar ? 'ghost' : 'outline'}
        onClick={perbarui}
        disabled={pending}
        className={cn(
          sidebar
            ? 'min-h-9 w-full justify-between rounded-none px-0 text-xs font-medium text-sidebar-muted hover:bg-transparent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass'
            : 'min-h-11',
        )}
      >
        <span>{pending ? 'Memperbarui…' : 'Perbarui layar TV sekarang'}</span>
        <RefreshCw
          className={cn(
            sidebar ? 'size-3.5' : 'size-4',
            pending && 'animate-spin motion-reduce:animate-none',
          )}
          aria-hidden="true"
        />
      </Button>
      {pesan && (
        <p
          role={pesan.jenis === 'galat' ? 'alert' : 'status'}
          aria-live={pesan.jenis === 'galat' ? 'assertive' : 'polite'}
          className={cn(
            'mt-1 text-xs',
            pesan.jenis === 'galat'
              ? 'text-destructive'
              : sidebar
                ? 'text-sidebar-muted'
                : 'text-muted-foreground',
          )}
        >
          {pesan.teks}
        </p>
      )}
    </div>
  )
}
