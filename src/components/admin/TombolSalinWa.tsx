'use client'

import { Check, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function TombolSalinWa({
  teks,
  label = 'Salin WA',
  size = 'sm',
  variant = 'outline',
  className,
}: {
  teks: string
  label?: string
  size?: 'default' | 'sm'
  variant?: 'outline' | 'secondary' | 'ghost'
  className?: string
}) {
  const [tersalin, setTersalin] = useState(false)

  async function salin() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(teks)
      } else {
        const el = document.createElement('textarea')
        el.value = teks
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        document.execCommand('copy')
        document.body.removeChild(el)
      }
      setTersalin(true)
      window.setTimeout(() => setTersalin(false), 2500)
    } catch {
      setTersalin(false)
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className ?? 'min-h-10'}
      onClick={() => void salin()}
    >
      {tersalin ? (
        <>
          <Check className="size-3.5" aria-hidden="true" />
          <span>Tersalin!</span>
        </>
      ) : (
        <>
          <Share2 className="size-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </Button>
  )
}
