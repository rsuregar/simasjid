'use client'

export type MenghubungkanProps = {
  tampilkanPetunjuk?: boolean
  url?: string
}

export function Menghubungkan({ tampilkanPetunjuk, url }: MenghubungkanProps) {
  return (
    <div className="h-full w-full box-border py-16 px-20 flex flex-col items-center justify-center gap-6 text-center text-tv-text">
      <p className="m-0 text-[52px] font-bold">Menghubungkan ke server…</p>
      {tampilkanPetunjuk && (
        <div className="flex flex-col gap-2.5 text-[28px] text-tv-muted max-w-275">
          <p className="m-0">
            Perangkat belum menerima data jadwal. Pastikan masjid sudah selesai
            di-setup dan perangkat terhubung ke jaringan.
          </p>
          {url && (
            <p className="m-0 text-3xl font-bold text-tv-accent">{url}</p>
          )}
        </div>
      )}
    </div>
  )
}
