'use client'

import { useEffect, useState } from 'react'

export function useDetik(): number {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    let aktif = true
    let timerId: number | undefined

    function jadwalkan() {
      const tunda = 1000 - (Date.now() % 1000)
      timerId = window.setTimeout(() => {
        if (!aktif) return
        setNowMs(Date.now())
        jadwalkan()
      }, tunda)
    }

    jadwalkan()

    return () => {
      aktif = false
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [])

  return nowMs
}
