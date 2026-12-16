'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import type { TransaksiAdmin } from '#/lib/kas/baca'
import { formatRupiah } from '#/lib/kas/format'
import { LABEL_JENIS } from '#/lib/kas/form'
import { SkemaBatalkanTransaksi } from '#/lib/kas/skema'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { batalkanTransaksiAction } from '../actions-m4'
import { formatTanggalPendek } from '../format'

export type PropsDialogBatal = {
  transaksi: TransaksiAdmin | null
  onTutup: () => void
  /** Dipanggil setelah pembatalan berhasil, sebelum `onTutup`. */
  onBerhasil?: () => void
}

function IsiDialog({
  transaksi,
  onTutup,
  onBerhasil,
}: {
  transaksi: TransaksiAdmin
  onTutup: () => void
  onBerhasil?: () => void
}) {
  const router = useRouter()
  const [alasan, setAlasan] = useState('')
  const [galatAlasan, setGalatAlasan] = useState('')
  const [galatAksi, setGalatAksi] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const sedangKirim = useRef(false)
  const alasanRef = useRef<HTMLTextAreaElement>(null)

  async function kirim(e: React.FormEvent) {
    e.preventDefault()
    if (sedangKirim.current) return
    setGalatAksi('')

    const hasil = SkemaBatalkanTransaksi.safeParse({
      id: transaksi.id,
      alasan,
    })
    if (alasan.trim() === '' || !hasil.success) {
      setGalatAlasan(
        alasan.trim() === ''
          ? 'Alasan wajib diisi'
          : (hasil.error?.issues[0]?.message ?? 'Alasan tidak valid'),
      )
      alasanRef.current?.focus()
      return
    }
    setGalatAlasan('')

    sedangKirim.current = true
    setMenyimpan(true)
    try {
      const res = await batalkanTransaksiAction(hasil.data)
      if (!res.ok) {
        setGalatAksi(res.error)
        return
      }
      router.refresh()
      onBerhasil?.()
      onTutup()
    } catch {
      setGalatAksi('Koneksi terputus. Coba lagi.')
    } finally {
      sedangKirim.current = false
      setMenyimpan(false)
    }
  }

  const pos = transaksi.posTujuanNama
    ? `${transaksi.posNama} → ${transaksi.posTujuanNama}`
    : transaksi.posNama

  return (
    <DialogContent
      showCloseButton={false}
      // Selama permintaan berjalan dialog tetap terbuka: hasilnya, entah galat
      // atau sukses, harus bisa dibaca di sini dan tidak boleh hilang diam-diam.
      onEscapeKeyDown={(e) => {
        if (sedangKirim.current) e.preventDefault()
      }}
      onInteractOutside={(e) => {
        if (sedangKirim.current) e.preventDefault()
      }}
    >
      <form onSubmit={kirim} noValidate className="grid gap-4">
        <DialogHeader>
          <DialogTitle>Batalkan transaksi</DialogTitle>
          <DialogDescription>
            {LABEL_JENIS[transaksi.jenis]} {formatRupiah(transaksi.jumlah)},{' '}
            {formatTanggalPendek(transaksi.tanggal)}, {pos}. Transaksi tidak
            dihapus, hanya ditandai batal beserta alasannya.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-1.5">
          <Label htmlFor="alasan-batal">Alasan pembatalan</Label>
          <Textarea
            ref={alasanRef}
            id="alasan-batal"
            maxLength={200}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            aria-invalid={Boolean(galatAlasan)}
            aria-describedby={galatAlasan ? 'alasan-batal-galat' : undefined}
          />
          {galatAlasan && (
            <p id="alasan-batal-galat" className="text-xs text-destructive">
              {galatAlasan}
            </p>
          )}
        </div>

        {galatAksi && (
          <p role="alert" className="text-sm text-destructive">
            {galatAksi}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={menyimpan}
            onClick={onTutup}
          >
            Tutup
          </Button>
          <Button
            type="submit"
            variant="destructive"
            className="min-h-11"
            aria-busy={menyimpan}
          >
            Batalkan transaksi
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}

export function DialogBatal({
  transaksi,
  onTutup,
  onBerhasil,
}: PropsDialogBatal) {
  return (
    <Dialog
      open={transaksi !== null}
      onOpenChange={(buka) => {
        if (!buka) onTutup()
      }}
    >
      {transaksi && (
        <IsiDialog
          key={transaksi.id}
          transaksi={transaksi}
          onTutup={onTutup}
          onBerhasil={onBerhasil}
        />
      )}
    </Dialog>
  )
}
