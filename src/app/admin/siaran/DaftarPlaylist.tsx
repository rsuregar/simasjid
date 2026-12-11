import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { namaItemPlaylist } from '#/lib/admin/playlist-form'
import type { ItemPlaylist } from '#/lib/siaran/playlist'
import { Button } from '@/components/ui/button'

type Jenis = 'youtube' | 'murottal'
type Aksi = 'naik' | 'turun' | 'hapus'

export function DaftarPlaylist({
  id,
  items,
  jenis,
  jumlahAyat,
  onPindah,
  onHapus,
}: {
  id: string
  items: ItemPlaylist[]
  jenis: Jenis
  /** Murottal: jumlah ayat suatu surat bila datanya sudah dimuat. */
  jumlahAyat?: (nomor: number) => number | undefined
  onPindah: (indeks: number, arah: -1 | 1) => void
  onHapus: (indeks: number) => void
}) {
  const daftarRef = useRef<HTMLOListElement>(null)
  // Tombol yang harus kembali berfokus setelah daftar digambar ulang.
  const fokusBerikut = useRef<{ indeks: number; aksi: Aksi } | null>(null)

  useEffect(() => {
    const target = fokusBerikut.current
    if (!target) return
    fokusBerikut.current = null
    const baris = daftarRef.current?.children[target.indeks]
    baris
      ?.querySelector<HTMLButtonElement>(`[data-aksi="${target.aksi}"]`)
      ?.focus()
  })

  function pindah(indeks: number, arah: -1 | 1) {
    const tujuan = indeks + arah
    const diUjung = arah === -1 ? tujuan === 0 : tujuan === items.length - 1
    // Tombol arah yang sama jadi nonaktif di ujung daftar, jadi fokus beralih ke arah sebaliknya.
    const naik = (arah === -1) !== diUjung
    fokusBerikut.current = { indeks: tujuan, aksi: naik ? 'naik' : 'turun' }
    onPindah(indeks, arah)
  }

  function hapus(indeks: number) {
    const sisa = items.length - 1
    // Item sesudahnya menempati posisi yang sama; bila yang terakhir dihapus, item sebelumnya.
    fokusBerikut.current =
      sisa > 0 ? { indeks: Math.min(indeks, sisa - 1), aksi: 'hapus' } : null
    onHapus(indeks)
  }

  return (
    <ol
      ref={daftarRef}
      id={id}
      role="list"
      tabIndex={-1}
      aria-label={
        jenis === 'youtube' ? 'Daftar video playlist' : 'Daftar surat playlist'
      }
      className="grid gap-2"
    >
      {items.map((item, i) => {
        const nama = namaItemPlaylist(item, jenis)
        const ayat =
          jenis === 'murottal' && item.suratNomor !== undefined
            ? jumlahAyat?.(item.suratNomor)
            : undefined
        return (
          <li
            key={`${item.videoId ?? item.suratNomor ?? ''}#${i}`}
            className="flex items-center gap-3 rounded-lg border bg-muted/30 p-2"
          >
            <span
              aria-hidden="true"
              className="w-6 shrink-0 text-center text-sm font-semibold text-muted-foreground tabular-nums"
            >
              {i + 1}
            </span>
            {jenis === 'youtube' && item.videoId && (
              // eslint-disable-next-line @next/next/no-img-element -- gambar mini dari CDN YouTube
              <img
                src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`}
                alt=""
                width={96}
                height={54}
                loading="lazy"
                className="h-13.5 w-24 shrink-0 rounded object-cover"
              />
            )}
            <div className="grid min-w-0 flex-1">
              <span className="truncate text-sm font-medium text-foreground">
                {jenis === 'murottal' && item.suratNomor !== undefined
                  ? `${item.suratNomor}. ${nama}`
                  : nama}
              </span>
              {ayat !== undefined && (
                <span className="text-xs text-muted-foreground">
                  {ayat} ayat
                </span>
              )}
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                data-aksi="naik"
                aria-label={`Naikkan ${nama}`}
                disabled={i === 0}
                onClick={() => pindah(i, -1)}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-11"
                data-aksi="turun"
                aria-label={`Turunkan ${nama}`}
                disabled={i === items.length - 1}
                onClick={() => pindah(i, 1)}
              >
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="size-11"
                data-aksi="hapus"
                aria-label={`Hapus ${nama} dari playlist`}
                onClick={() => hapus(i)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
