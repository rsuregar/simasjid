'use client'

import type { JadwalHari } from '#/lib/jadwal/types'
import { formatRupiah } from '#/lib/kas/format'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { formatHitungMundur, namaWaktuLabel } from '#/lib/tv/progres'
import type { TvKas, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatHijriah, formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import { BarisJadwal } from './BarisJadwal'
import { IndikatorSorotan } from './IndikatorSorotan'
import { StatusSinkron } from './StatusSinkron'
import { cn } from '#/lib/utils'

const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

const BULAN_PENDEK = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

function formatBulanLabel(bulan: string | undefined): string {
  if (!bulan) return ''
  const [y, m] = bulan.split('-').map(Number)
  if (!y || !m || m < 1 || m > 12) return bulan
  return `${BULAN_PANJANG[m - 1]} ${y}`
}

function formatTanggalPendek(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  if (!y || !m || !d) return tanggal
  return `${d} ${BULAN_PENDEK[m - 1] ?? ''} ${y}`
}

export type KasSorotanProps = {
  snapshot: TvSnapshot
  kas: TvKas
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  basi: { sejak: string } | null
  t: TokenTema
  progresSorotan?: number
  indeksSorotan?: number
  totalSorotan?: number
}

export function KasSorotan({
  snapshot,
  kas,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  basi,
  t,
  progresSorotan = 0,
  indeksSorotan = 0,
  totalSorotan = 1,
}: KasSorotanProps) {
  const zona = snapshot.masjid.zonaWaktu
  const jamPenuh = jamDiZona(nowMs, zona)
  const jam = jamPenuh.slice(0, 5)
  const detik = jamPenuh.slice(6, 8)
  const hijri = formatHijriah(hariIni.tanggal, snapshot.masjid.koreksiHijriah)
  const isJumat = hariDiZona(nowMs, zona) === 5
  const isBesok = tanggalDiZona(keadaan.berikutnya.ms, zona) === besok.tanggal
  const namaTarget = namaWaktuLabel(
    keadaan.berikutnya.waktu,
    isJumat && !isBesok,
  )
  const hitungMundur = formatHitungMundur(keadaan.berikutnya.ms - nowMs)

  const saldoTeks = formatRupiah(kas.saldo)
  const saldoUkuran =
    saldoTeks.length > 16
      ? 'text-[64px]'
      : saldoTeks.length > 13
        ? 'text-[76px]'
        : 'text-[88px]'

  const daftarPos = (kas.perPos ?? []).slice(0, 5)
  const totalPosPositif = daftarPos.reduce(
    (sum, p) => sum + Math.max(p.saldo, 0),
    0,
  )
  const bulanLabel = formatBulanLabel(kas.bulan)
  const punyaRingkasanBulan =
    typeof kas.masukBulanIni === 'number' &&
    typeof kas.keluarBulanIni === 'number'
  const qris = snapshot.qris ?? null

  return (
    <div
      data-testid="layar-kas-sorotan"
      className="relative h-full box-border py-11 px-18 flex flex-col gap-6"
    >
      <header className="flex justify-between items-center gap-8">
        <div className="min-w-0">
          <div className="flex items-center gap-4">
            <h1 className="m-0 text-4xl leading-[1.15] font-extrabold whitespace-nowrap overflow-hidden text-ellipsis">
              {snapshot.masjid.nama}
            </h1>
            <span className="shrink-0 rounded-full bg-tv-fill text-tv-on-fill px-4 py-1.5 text-base font-extrabold tracking-[0.1em] uppercase">
              Laporan Kas
            </span>
          </div>
          <p className="mt-1 mx-0 mb-0 text-[22px] text-tv-muted">
            {formatTanggalPanjang(hariIni.tanggal)}
            {hijri !== '' ? ` · ${hijri}` : ''}
            {bulanLabel ? ` · Periode ${bulanLabel}` : ''}
          </p>
        </div>

        <div className="flex items-baseline gap-7 shrink-0">
          <StatusSinkron basi={basi} />
          <p className="m-0 text-[28px] font-semibold text-tv-muted">
            Menuju {namaTarget}{' '}
            <span className="font-extrabold text-tv-accent">
              {hitungMundur}
            </span>
          </p>
          <p className="m-0 text-6xl font-extrabold tracking-[-0.03em] text-tv-clock tabular-nums">
            {jam}
            <span className="text-3xl font-semibold text-tv-muted">
              :{detik}
            </span>
          </p>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex gap-8">
        <section
          aria-label="Ringkasan saldo kas masjid"
          className="flex-1 min-w-0 rounded-[28px] bg-tv-panel border border-tv-border p-10 flex flex-col justify-between gap-6"
        >
          <div>
            <p className="m-0 text-[22px] font-bold tracking-[0.12em] uppercase text-tv-accent">
              Total Saldo Kas Masjid
            </p>
            <p
              data-testid="kas-sorotan-saldo"
              className={cn(
                'mt-3 mb-0 leading-none font-extrabold tracking-[-0.03em] text-tv-text tabular-nums',
                saldoUkuran,
              )}
            >
              {saldoTeks}
            </p>
          </div>

          {punyaRingkasanBulan && (
            <div className="grid grid-cols-2 gap-5">
              <div className="rounded-2xl bg-tv-cell border border-tv-border px-6 py-5">
                <p className="m-0 text-xl font-semibold text-tv-muted">
                  Pemasukan {bulanLabel || 'bulan ini'}
                </p>
                <p
                  data-testid="kas-sorotan-masuk"
                  className="mt-2 mb-0 text-[38px] leading-tight font-extrabold text-tv-text tabular-nums"
                >
                  +{formatRupiah(kas.masukBulanIni ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl bg-tv-cell border border-tv-border px-6 py-5">
                <p className="m-0 text-xl font-semibold text-tv-muted">
                  Pengeluaran {bulanLabel || 'bulan ini'}
                </p>
                <p
                  data-testid="kas-sorotan-keluar"
                  className="mt-2 mb-0 text-[38px] leading-tight font-extrabold text-tv-text tabular-nums"
                >
                  −{formatRupiah(kas.keluarBulanIni ?? 0)}
                </p>
              </div>
            </div>
          )}

          <div className="pt-5 border-t border-tv-border flex items-baseline justify-between gap-6">
            <div>
              <p className="m-0 text-[22px] font-semibold text-tv-muted">
                Infaq Jumat terakhir
              </p>
              <p className="mt-1 mb-0 text-xl text-tv-muted">
                {formatTanggalPendek(kas.infaqJumat.tanggal)}
              </p>
            </div>
            <p
              data-testid="kas-sorotan-infaq-jumat"
              className="m-0 text-[48px] leading-none font-extrabold tracking-[-0.02em] text-tv-accent tabular-nums"
            >
              {formatRupiah(kas.infaqJumat.jumlah)}
            </p>
          </div>
        </section>

        {(daftarPos.length > 0 || qris) && (
          <aside className="w-160 shrink-0 flex flex-col gap-6 min-h-0">
            {daftarPos.length > 0 && (
              <section
                aria-label="Rincian saldo per pos"
                className="flex-1 min-h-0 rounded-[28px] bg-tv-panel border border-tv-border p-8 flex flex-col gap-5 overflow-hidden"
              >
                <p className="m-0 text-[22px] font-bold tracking-[0.12em] uppercase text-tv-accent">
                  Rincian per Pos
                </p>
                <div className="flex-1 flex flex-col justify-center gap-4">
                  {daftarPos.map((pos) => {
                    const rasio =
                      totalPosPositif > 0
                        ? Math.max(
                            4,
                            Math.round(
                              (Math.max(pos.saldo, 0) / totalPosPositif) * 100,
                            ),
                          )
                        : 0
                    return (
                      <div key={pos.nama} className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between gap-4">
                          <span className="truncate text-[26px] font-bold text-tv-text">
                            {pos.nama}
                          </span>
                          <span className="shrink-0 text-[28px] font-extrabold text-tv-text tabular-nums">
                            {formatRupiah(pos.saldo)}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-tv-track overflow-hidden">
                          <div
                            className="h-full rounded-full bg-tv-accent-solid"
                            style={{ width: `${rasio}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {qris && (
              <div className="shrink-0 rounded-[28px] bg-tv-panel border border-tv-border px-7 py-5 flex items-center gap-6">
                <div className="size-30 shrink-0 rounded-2xl bg-white p-2 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qris.url}
                    alt={`QRIS ${qris.penerima}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="m-0 text-lg font-extrabold tracking-[0.1em] uppercase text-tv-accent">
                    Infak via QRIS
                  </p>
                  <p className="mt-1 mb-0 truncate text-[26px] font-bold text-tv-text">
                    {qris.penerima}
                  </p>
                  {qris.ajakan && (
                    <p className="mt-1 mb-0 line-clamp-2 text-lg text-tv-muted">
                      {qris.ajakan}
                    </p>
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </main>

      <IndikatorSorotan
        label="Laporan Kas"
        progres={progresSorotan}
        indeks={indeksSorotan}
        total={totalSorotan}
      />

      <BarisJadwal
        hariIni={hariIni}
        besok={besok}
        berikutnyaWaktu={keadaan.berikutnya.waktu}
        isBesok={isBesok}
        isJumat={isJumat}
        ramadan={ramadan}
        iqamahMenit={snapshot.pengaturan.iqamahMenit}
        t={t}
      />
    </div>
  )
}
