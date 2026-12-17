'use client'

import { Printer, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export type ItemQrPortal = {
  id: string
  judul: string
  keterangan: string
  path: string
}

export function susunTautanQrPortal(opsi: {
  slugMasjid?: string
  tampilkanKasPublik: boolean
}): ItemQrPortal[] {
  const prefix = opsi.slugMasjid ? `/m/${opsi.slugMasjid}` : ''
  const daftar: ItemQrPortal[] = [
    {
      id: 'beranda',
      judul: 'Portal Jamaah & Jadwal Salat',
      keterangan:
        'Jadwal salat harian, petugas Jumat, agenda, & program donasi',
      path: prefix || '/',
    },
    {
      id: 'kajian',
      judul: 'Arsip Kajian & Daftar Acara',
      keterangan: 'Rekaman kajian YouTube, materi PDF, & pendaftaran kegiatan',
      path: `${prefix}/kajian`,
    },
  ]
  if (opsi.tampilkanKasPublik) {
    daftar.push({
      id: 'kas',
      judul: 'Transparansi Laporan Kas',
      keterangan: 'Rekap saldo bulanan per pos kas masjid secara terbuka',
      path: `${prefix}/kas`,
    })
  }
  return daftar
}

function LembarPosterQr({
  namaMasjid,
  alamatMasjid,
  origin,
  items,
  svgMap,
}: {
  namaMasjid: string
  alamatMasjid?: string
  origin: string
  items: ItemQrPortal[]
  svgMap: Record<string, string>
}) {
  return (
    <article
      aria-label="Poster QR Code Portal Masjid"
      className="mx-auto max-w-3xl rounded-2xl border-2 border-[#185C3E] bg-white p-6 text-[#15201B] print:max-w-none print:rounded-none print:border-2"
    >
      <header className="border-b-2 border-[#185C3E] pb-4 text-center">
        <p className="text-xs font-bold tracking-widest text-[#185C3E] uppercase">
          Portal Digital Jamaah · Pindai dengan Kamera HP
        </p>
        <h2 className="mt-1 font-serif text-2xl font-bold">{namaMasjid}</h2>
        {alamatMasjid && (
          <p className="mt-0.5 text-xs text-neutral-600">{alamatMasjid}</p>
        )}
      </header>

      <div
        className={`mt-6 grid gap-4 ${
          items.length === 3
            ? 'grid-cols-1 sm:grid-cols-3 print:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
        }`}
      >
        {items.map((item) => {
          const urlPenuh = `${origin}${item.path}`
          const svg = svgMap[item.id]
          return (
            <div
              key={item.id}
              className="flex flex-col items-center rounded-xl border border-neutral-300 bg-[#FAF9F5] p-4 text-center"
            >
              <div className="flex size-40 items-center justify-center rounded-lg border border-neutral-200 bg-white p-2">
                {svg ? (
                  <div
                    className="size-full [&>svg]:size-full"
                    dangerouslySetInnerHTML={{ __html: svg }}
                  />
                ) : (
                  <span className="text-xs text-neutral-400">
                    Menyiapkan QR…
                  </span>
                )}
              </div>
              <h3 className="mt-3 font-serif text-sm font-bold text-[#15201B]">
                {item.judul}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
                {item.keterangan}
              </p>
              <p className="mt-2 break-all font-mono text-[10px] font-semibold text-[#185C3E]">
                {urlPenuh}
              </p>
            </div>
          )
        })}
      </div>

      <p className="mt-5 border-t border-neutral-200 pt-3 text-center text-[11px] text-neutral-500">
        Arahkan kamera HP ke kode QR di atas untuk membuka halaman resmi{' '}
        {namaMasjid} tanpa perlu memasang aplikasi.
      </p>
    </article>
  )
}

export function PosterQrPortal({
  namaMasjid,
  alamatMasjid,
  slugMasjid,
  tampilkanKasPublik,
}: {
  namaMasjid: string
  alamatMasjid?: string
  slugMasjid?: string
  tampilkanKasPublik: boolean
}) {
  const [terbuka, setTerbuka] = useState(false)
  const [origin, setOrigin] = useState('')
  const [svgMap, setSvgMap] = useState<Record<string, string>>({})

  const items = useMemo(
    () => susunTautanQrPortal({ slugMasjid, tampilkanKasPublik }),
    [slugMasjid, tampilkanKasPublik],
  )

  useEffect(() => {
    if (!terbuka) return
    const asal =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://simasjid.id'
    let aktif = true
    const t0 = window.setTimeout(() => {
      if (!aktif) return
      setOrigin(asal)
      void Promise.all(
        items.map(async (it) => {
          const svg = await QRCode.toString(`${asal}${it.path}`, {
            type: 'svg',
            margin: 1,
            width: 180,
            color: { dark: '#15201B', light: '#FFFFFF' },
          })
          return [it.id, svg] as const
        }),
      ).then((entries) => {
        if (!aktif) return
        setSvgMap(Object.fromEntries(entries))
      })
    }, 0)
    return () => {
      aktif = false
      window.clearTimeout(t0)
    }
  }, [terbuka, items])

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 print:hidden"
        onClick={() => setTerbuka(true)}
      >
        <QrCode className="size-4" aria-hidden="true" />
        <span>Poster QR Portal</span>
      </Button>

      {terbuka && (
        <div className="hidden print:fixed print:inset-0 print:z-50 print:block print:bg-white print:p-6">
          <LembarPosterQr
            namaMasjid={namaMasjid}
            alamatMasjid={alamatMasjid}
            origin={origin}
            items={items}
            svgMap={svgMap}
          />
        </div>
      )}

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl print:hidden">
          <DialogHeader>
            <DialogTitle>Poster QR Portal Jamaah Siap Cetak</DialogTitle>
            <DialogDescription>
              Cetak dan tempel di pintu masuk atau mading masjid agar jamaah
              mudah memindai jadwal salat, kajian, dan laporan kas.
            </DialogDescription>
          </DialogHeader>

          <LembarPosterQr
            namaMasjid={namaMasjid}
            alamatMasjid={alamatMasjid}
            origin={origin}
            items={items}
            svgMap={svgMap}
          />

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTerbuka(false)}
            >
              Tutup
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" />
              <span>Cetak Poster QR</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
