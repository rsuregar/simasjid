'use client'

export type StatusSinkronProps = {
  basi: { sejak: string } | null
}

export function StatusSinkron({ basi }: StatusSinkronProps) {
  if (!basi) return null

  return (
    <span className="shrink-0 flex items-center gap-2.5 text-[22px] font-semibold text-tv-muted">
      <span className="size-3.5 rounded-full bg-[#F5A623]" aria-hidden="true" />
      Offline · data per {basi.sejak}
    </span>
  )
}
