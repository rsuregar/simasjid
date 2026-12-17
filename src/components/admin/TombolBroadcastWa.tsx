'use client'

import { Check, Copy, ExternalLink, MessageSquareShare } from 'lucide-react'
import { useState } from 'react'
import { buatTautanWa } from '#/lib/broadcast/wa'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

export function TombolBroadcastWa({
  label = 'Format WA',
  judulDialog,
  deskripsiDialog = 'Periksa atau sesuaikan pesan di bawah ini, lalu salin atau buka langsung di WhatsApp.',
  pesanAwal,
  variant = 'outline',
  className,
}: {
  label?: string
  judulDialog: string
  deskripsiDialog?: string
  pesanAwal: string
  variant?: 'default' | 'outline' | 'secondary' | 'ghost'
  className?: string
}) {
  const [terbuka, setTerbuka] = useState(false)
  const [teks, setTeks] = useState(pesanAwal)
  const [tersalin, setTersalin] = useState(false)

  function bukaDialog() {
    setTeks(pesanAwal)
    setTersalin(false)
    setTerbuka(true)
  }

  async function salinPesan() {
    try {
      await navigator.clipboard.writeText(teks)
      setTersalin(true)
      window.setTimeout(() => setTersalin(false), 2000)
    } catch {
      // Fallback tidak tersedia di konteks non-HTTPS lama
    }
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        onClick={bukaDialog}
        className={className ?? 'min-h-11'}
      >
        <MessageSquareShare className="size-4" aria-hidden="true" />
        <span>{label}</span>
      </Button>

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{judulDialog}</DialogTitle>
            <DialogDescription>{deskripsiDialog}</DialogDescription>
          </DialogHeader>

          <Textarea
            aria-label="Isi pesan WhatsApp"
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            rows={12}
            className="font-mono text-xs leading-relaxed"
          />

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => void salinPesan()}
            >
              {tersalin ? (
                <>
                  <Check className="size-4 text-primary" aria-hidden="true" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="size-4" aria-hidden="true" />
                  <span>Salin Teks</span>
                </>
              )}
            </Button>
            <Button asChild>
              <a
                href={buatTautanWa(teks)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="size-4" aria-hidden="true" />
                <span>Buka WhatsApp</span>
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
