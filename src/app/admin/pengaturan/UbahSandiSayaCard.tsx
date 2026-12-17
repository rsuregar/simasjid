'use client'

import { KeyRound } from 'lucide-react'
import { useState } from 'react'
import { authClient } from '#/lib/auth/klien'
import { galatKonfirmasiSandi } from '#/lib/auth/sandi-acak'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasanganKolomSandi } from './PasanganKolomSandi'

const PESAN_SALAH = 'Kata sandi saat ini salah'
const PESAN_BATAS = 'Terlalu banyak percobaan. Coba lagi dalam 1 menit'
const PESAN_UMUM = 'Gagal mengubah kata sandi. Coba lagi sebentar lagi'
const PESAN_SUKSES = 'Kata sandi berhasil diubah; perangkat lain dikeluarkan.'

function pesanDariGalat(
  galat: { status?: number; code?: string } | null | undefined,
): string {
  if (galat?.status === 429) return PESAN_BATAS
  if (galat?.code === 'INVALID_PASSWORD') return PESAN_SALAH
  return PESAN_UMUM
}

export function UbahSandiSayaCard() {
  const [saatIni, setSaatIni] = useState('')
  const [baru, setBaru] = useState('')
  const [ulang, setUlang] = useState('')
  const [sedangKirim, setSedangKirim] = useState(false)
  const [pesan, setPesan] = useState<{
    jenis: 'ok' | 'galat'
    teks: string
  } | null>(null)

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    const galatSandi = galatKonfirmasiSandi(baru, ulang)
    if (galatSandi) {
      setPesan({ jenis: 'galat', teks: galatSandi })
      return
    }
    setSedangKirim(true)
    setPesan(null)
    try {
      const { error } = await authClient.changePassword({
        currentPassword: saatIni,
        newPassword: baru,
        revokeOtherSessions: true,
      })
      if (error) {
        setPesan({ jenis: 'galat', teks: pesanDariGalat(error) })
        return
      }
      setSaatIni('')
      setBaru('')
      setUlang('')
      setPesan({ jenis: 'ok', teks: PESAN_SUKSES })
    } catch {
      setPesan({ jenis: 'galat', teks: PESAN_UMUM })
    } finally {
      setSedangKirim(false)
    }
  }

  return (
    <Card id="ubah-sandi-saya" className="scroll-mt-20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <KeyRound className="size-5 text-primary" aria-hidden="true" />
          <CardTitle className="font-serif text-xl">
            Ubah kata sandi saya
          </CardTitle>
        </div>
        <CardDescription>
          Ganti kata sandi akun Anda. Perangkat lain yang sedang masuk akan
          dikeluarkan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={kirim} className="space-y-4">
          <div role="status" aria-live="polite">
            {pesan && (
              <p
                className={cn(
                  'rounded-lg border px-3.5 py-2.5 text-sm',
                  pesan.jenis === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-destructive/40 bg-destructive/10 text-destructive',
                )}
              >
                {pesan.teks}
              </p>
            )}
          </div>
          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="sandi-saat-ini">Kata sandi saat ini</Label>
            <Input
              id="sandi-saat-ini"
              type="password"
              required
              autoComplete="current-password"
              value={saatIni}
              disabled={sedangKirim}
              onChange={(e) => setSaatIni(e.target.value)}
              className="min-h-11 bg-background"
            />
          </div>
          <PasanganKolomSandi
            idDasar="sandi-saya"
            sandi={baru}
            ulang={ulang}
            onSandi={setBaru}
            onUlang={setUlang}
            denganAcak={false}
            disabled={sedangKirim}
          />
          <Button type="submit" className="min-h-11" disabled={sedangKirim}>
            {sedangKirim ? 'Menyimpan…' : 'Ubah kata sandi'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
