'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { hentikanPengumumanAction } from './actions-m2'

export function TombolHentikanPengumuman({ id }: { id: number }) {
  const router = useRouter()
  const [menyimpan, setMenyimpan] = useState(false)
  const [galat, setGalat] = useState<string | null>(null)

  async function hentikan() {
    if (menyimpan) return
    setMenyimpan(true)
    setGalat(null)
    try {
      const res = await hentikanPengumumanAction(id)
      if (!res.ok) {
        setGalat(res.error)
        return
      }
      router.refresh()
    } catch (err) {
      setGalat(
        err instanceof Error ? err.message : 'Gagal menghentikan pengumuman',
      )
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <div className="grid gap-1.5">
      <Button
        type="button"
        variant="destructive"
        className="min-h-11 w-full sm:w-auto"
        aria-busy={menyimpan}
        onClick={() => void hentikan()}
      >
        {menyimpan ? 'Menghentikan…' : 'Hentikan sekarang'}
      </Button>
      {galat && (
        <p role="alert" className="text-xs text-destructive">
          {galat}
        </p>
      )}
    </div>
  )
}
