export default function KasLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat halaman kas"
      className="grid gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-44 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-36 animate-pulse rounded-md bg-muted" />
          <div className="h-11 w-32 animate-pulse rounded-md bg-muted" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-xl border border-border bg-card"
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-96 animate-pulse rounded-xl border border-border bg-card lg:col-span-5" />
        <div className="h-96 animate-pulse rounded-xl border border-border bg-card lg:col-span-7" />
      </div>
    </div>
  )
}
