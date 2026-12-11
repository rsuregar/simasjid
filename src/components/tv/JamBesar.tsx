'use client'

export type JamBesarProps = {
  jam: string
  detik: string
}

export function JamBesar({ jam, detik }: JamBesarProps) {
  return (
    <p className="m-0 flex items-baseline gap-3.5 leading-[0.88]">
      <span className="text-[300px] font-extrabold tracking-[-0.04em] text-tv-clock">
        {jam}
      </span>
      <span className="text-[104px] font-semibold tracking-[-0.02em] text-tv-muted">
        {detik}
      </span>
    </p>
  )
}
