'use client'

import { useEffect, useState } from 'react'
import { EVENT_TV_DIPERBARUI } from './tv-diperbarui'

/** Pratinjau TV 16:9; dimuat ulang saat admin menekan "Perbarui layar TV sekarang". */
export function PratinjauTv({ src, title }: { src: string; title: string }) {
  const [kunci, setKunci] = useState(0)

  useEffect(() => {
    const muatUlang = () => setKunci((k) => k + 1)
    window.addEventListener(EVENT_TV_DIPERBARUI, muatUlang)
    return () => window.removeEventListener(EVENT_TV_DIPERBARUI, muatUlang)
  }, [])

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-[#0E1E16]">
      <iframe
        key={kunci}
        src={src}
        title={title}
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  )
}
