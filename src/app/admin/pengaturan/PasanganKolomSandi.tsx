'use client'

import { Copy, Dices, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { buatSandiAcak } from '#/lib/auth/sandi-acak'
import { KATA_SANDI_MINIMAL } from '#/lib/auth/peran'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = {
  /** Awalan id unik: `{idDasar}-sandi` dan `{idDasar}-ulang`. */
  idDasar: string
  sandi: string
  ulang: string
  onSandi: (nilai: string) => void
  onUlang: (nilai: string) => void
  labelSandi?: string
  labelUlang?: string
  /** Tampilkan tombol "Buat acak" dan "Salin" (untuk sandi yang kita bagikan). */
  denganAcak?: boolean
  disabled?: boolean
}

/**
 * Pasangan kolom kata sandi baru + ulangan, dengan tombol tampil/sembunyi,
 * pembuat sandi acak, dan salin. Dipakai bersama oleh form Tambah pengurus,
 * dialog Reset sandi, dan kartu Ubah kata sandi saya.
 */
export function PasanganKolomSandi({
  idDasar,
  sandi,
  ulang,
  onSandi,
  onUlang,
  labelSandi = 'Kata sandi baru',
  labelUlang = 'Ulangi kata sandi baru',
  denganAcak = true,
  disabled = false,
}: Props) {
  const [tampil, setTampil] = useState(false)
  const [infoSalin, setInfoSalin] = useState('')

  function buatAcak() {
    const baru = buatSandiAcak()
    onSandi(baru)
    onUlang(baru)
    setTampil(true)
    setInfoSalin('')
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(sandi)
      setInfoSalin('Kata sandi disalin')
    } catch {
      setInfoSalin('Gagal menyalin; salin secara manual')
    }
  }

  const tipe = tampil ? 'text' : 'password'

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idDasar}-sandi`}>{labelSandi}</Label>
          <Input
            id={`${idDasar}-sandi`}
            type={tipe}
            required
            minLength={KATA_SANDI_MINIMAL}
            autoComplete="new-password"
            placeholder={`Minimal ${KATA_SANDI_MINIMAL} karakter`}
            value={sandi}
            disabled={disabled}
            onChange={(e) => {
              onSandi(e.target.value)
              setInfoSalin('')
            }}
            className="min-h-11 bg-background"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idDasar}-ulang`}>{labelUlang}</Label>
          <Input
            id={`${idDasar}-ulang`}
            type={tipe}
            required
            minLength={KATA_SANDI_MINIMAL}
            autoComplete="new-password"
            value={ulang}
            disabled={disabled}
            onChange={(e) => onUlang(e.target.value)}
            className="min-h-11 bg-background"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          aria-pressed={tampil}
          disabled={disabled}
          onClick={() => setTampil((t) => !t)}
        >
          {tampil ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
          <span>{tampil ? 'Sembunyikan sandi' : 'Tampilkan sandi'}</span>
        </Button>
        {denganAcak && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={disabled}
              onClick={buatAcak}
            >
              <Dices className="size-4" aria-hidden="true" />
              <span>Buat acak</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={disabled || sandi.length === 0}
              onClick={() => void salin()}
            >
              <Copy className="size-4" aria-hidden="true" />
              <span>Salin</span>
            </Button>
          </>
        )}
        <span
          role="status"
          aria-live="polite"
          className="text-xs text-muted-foreground"
        >
          {infoSalin}
        </span>
      </div>
    </div>
  )
}
