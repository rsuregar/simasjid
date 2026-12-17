import type { DataKartuRamadan } from '#/lib/jadwal/ramadan-kartu'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatTanggalPanjang } from '../format'

const KOLOM_WAKTU = [
  ['imsak', 'Imsak'],
  ['subuh', 'Subuh'],
  ['terbit', 'Terbit'],
  ['dzuhur', 'Dzuhur'],
  ['ashar', 'Ashar'],
  ['maghrib', 'Maghrib'],
  ['isya', 'Isya'],
] as const

function labelSelisih(n: number): string {
  return `${n > 0 ? '+' : '−'}${Math.abs(n)} hari`
}

function Baris({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

export function RamadanKartu({ data }: { data: DataKartuRamadan | null }) {
  if (!data) {
    return (
      <Card aria-labelledby="ramadan-judul">
        <CardHeader>
          <CardTitle id="ramadan-judul">Perkiraan Ramadan</CardTitle>
          <CardDescription>
            Data Ramadan dari eQuran belum tersedia; sinkron harian akan
            mengambilnya. Selisih berlaku setelah data tersedia.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const adaHitung = data.imsakiyah.some((b) => b.jadwal.sumber === 'hitung')

  return (
    <Card aria-labelledby="ramadan-judul">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle id="ramadan-judul">Perkiraan Ramadan</CardTitle>
          <Badge variant={data.perkiraan ? 'outline' : 'default'}>
            {data.perkiraan ? 'Perkiraan' : 'Ditetapkan'}
          </Badge>
        </div>
        {data.perkiraan && (
          <CardDescription>
            Awal Ramadan masih perkiraan sampai sidang isbat. Atur selisih bila
            keputusan berbeda.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="grid gap-4">
        <dl className="grid gap-2 text-sm">
          <Baris label="Awal menurut eQuran/Kemenag">
            {formatTanggalPanjang(data.mulaiAsli)}
          </Baris>
          <Baris label="Dipakai di TV">
            {formatTanggalPanjang(data.mulai)}
            {data.selisihHari !== 0 && (
              <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                {labelSelisih(data.selisihHari)}
              </span>
            )}
          </Baris>
          <Baris label="Akhir">{formatTanggalPanjang(data.selesai)}</Baris>
          <Baris label="Status">
            {data.hariKe !== null
              ? `Hari ke-${data.hariKe} Ramadan`
              : `${data.hariLagi} hari lagi`}
          </Baris>
        </dl>

        <details className="group rounded-lg border border-border">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
            Jadwal Imsakiyah ({data.imsakiyah.length} hari)
          </summary>
          <div className="overflow-x-auto px-3 pb-3">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">
                Jadwal imsakiyah selama Ramadan
              </caption>
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Hari
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Tanggal
                  </th>
                  {KOLOM_WAKTU.map(([, label]) => (
                    <th
                      key={label}
                      scope="col"
                      className="py-2 pr-3 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.imsakiyah.map(({ hariKe, jadwal }) => (
                  <tr
                    key={jadwal.tanggal}
                    className={cn(
                      'border-b border-border/60 last:border-0',
                      hariKe === data.hariKe && 'bg-secondary/60',
                    )}
                  >
                    <th scope="row" className="py-1.5 pr-3 font-medium">
                      {hariKe}
                    </th>
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      {formatTanggalPanjang(jadwal.tanggal)}
                    </td>
                    {KOLOM_WAKTU.map(([kunci]) => (
                      <td key={kunci} className="py-1.5 pr-3 tabular-nums">
                        {jadwal[kunci]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {adaHitung && (
              <p className="mt-2 text-xs text-muted-foreground">
                Dihitung lokal; diganti jadwal Kemenag saat bulannya tersinkron.
              </p>
            )}
          </div>
        </details>
      </CardContent>
    </Card>
  )
}
