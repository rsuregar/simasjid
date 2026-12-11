'use client'

import { useEffect } from 'react'

export function useDirtyGuard(isDirty: boolean, message: string): void {
  useEffect(() => {
    if (!isDirty) return

    const saatBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }

    const saatKlik = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return
      }
      if (!(e.target instanceof Element)) return
      const tautan = e.target.closest('a[href]')
      if (!(tautan instanceof HTMLAnchorElement)) return
      if (tautan.target === '_blank' || tautan.hasAttribute('download')) return

      let tujuan: URL
      try {
        tujuan = new URL(tautan.href, window.location.href)
      } catch {
        return
      }
      if (tujuan.origin !== window.location.origin) return
      if (
        tujuan.pathname === window.location.pathname &&
        tujuan.search === window.location.search &&
        tujuan.hash !== ''
      ) {
        return
      }

      if (!window.confirm(message)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    window.addEventListener('beforeunload', saatBeforeUnload)
    document.addEventListener('click', saatKlik, true)
    return () => {
      window.removeEventListener('beforeunload', saatBeforeUnload)
      document.removeEventListener('click', saatKlik, true)
    }
  }, [isDirty, message])
}
