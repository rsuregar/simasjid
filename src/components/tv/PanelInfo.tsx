'use client'

import type { AyatMurottalAktif, StatusMurottal } from '#/hooks/tv/useSuaraTv'
import { IkonEqualizer } from './IkonEqualizer'
import type { SlidePanel } from '#/lib/tv/siklus'
import type {
  TvAcaraDaftar,
  TvAgendaItem,
  TvHariBesar,
  TvKas,
  TvPetugasHarian,
  TvPetugasJumat,
  TvProgramDonasi,
  TvQris,
  TvRingkasanKurban,
  TvRingkasanZakat,
  TvSiaranItem,
  TvTayanganItem,
} from '#/lib/tv/snapshot'
import { formatRupiah } from '#/lib/kas/format'
import { LABEL_WAKTU_HARIAN, NAMA_HARI } from '#/lib/dkm/skema'
import { formatKgDariGram } from '#/lib/ziswaf/skema'
import {
  ambilItemMurottal,
  namaItemMurottal,
  teksSuratAyat,
  type ItemMurottal,
} from '#/lib/tv/playlist'
import { namaSuratArab } from '#/lib/tv/surat-arab'
import type { TokenTema } from '#/lib/tv/tema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { cn } from '#/lib/utils'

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
]

const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function formatTanggalPendek(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  if (!y || !m || !d) return tanggal
  return `${d} ${BULAN_PENDEK[m - 1] ?? ''} ${y}`
}

function formatWaktuAgenda(
  mulaiIso: string,
  selesaiIso: string | null,
  zona: ZonaWaktu,
): string {
  const mulaiMs = Date.parse(mulaiIso)
  if (Number.isNaN(mulaiMs)) return ''
  const tgl = tanggalDiZona(mulaiMs, zona)
  const [, m, d] = tgl.split('-').map(Number)
  const hari = HARI_PENDEK[hariDiZona(mulaiMs, zona)] ?? ''
  const jamMulai = jamDiZona(mulaiMs, zona).slice(0, 5)
  const selesaiMs = selesaiIso ? Date.parse(selesaiIso) : Number.NaN
  const jamSelesai = !Number.isNaN(selesaiMs)
    ? `–${jamDiZona(selesaiMs, zona).slice(0, 5)}`
    : ''
  return `${hari}, ${d} ${BULAN_PENDEK[(m ?? 1) - 1] ?? ''} · ${jamMulai}${jamSelesai}`
}

/** Keadaan pemutar murottal yang ditampilkan panel (bukan kontrolnya). */
export type InfoMurottal = {
  status: StatusMurottal
  bisu: boolean
  daftar: ItemMurottal[]
  /** Indeks surat yang sedang diputar. */
  indeks: number
  /** Ayat yang sedang dilantunkan saat pemutaran per-ayat aktif. */
  ayatAktif?: AyatMurottalAktif | null
  /** Tampilkan terjemahan bahasa Indonesia di bawah teks Arab ayat. */
  tampilkanTerjemahan?: boolean
}

export type PanelInfoProps = {
  slides?: SlidePanel[]
  activeIndex?: number
  nama: string
  alamat: string
  t: TokenTema
  zonaWaktu?: ZonaWaktu
  murottal?: InfoMurottal
  waktuBerikutnya?: string
  className?: string
}

function LabelBadge({ teks }: { teks: string }) {
  return (
    <span className="inline-block self-start text-base leading-none font-extrabold tracking-[0.12em] uppercase py-2 px-3.5 rounded-full bg-tv-fill text-tv-on-fill">
      {teks}
    </span>
  )
}

function SlideJumat({ data }: { data: TvPetugasJumat }) {
  return (
    <div className="flex flex-col justify-between gap-4.5 flex-1 min-h-0">
      <LabelBadge teks={`Info Jumat · ${formatTanggalPendek(data.tanggal)}`} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-4">
        <div>
          <p className="m-0 text-lg text-tv-muted font-semibold">Khatib</p>
          <p className="mt-1 mx-0 mb-0 text-3xl leading-[1.2] font-extrabold text-tv-text">
            {data.khatib}
          </p>
        </div>
        <div>
          <p className="m-0 text-lg text-tv-muted font-semibold">Imam</p>
          <p className="mt-1 mx-0 mb-0 text-3xl leading-[1.2] font-bold text-tv-text">
            {data.imam}
          </p>
        </div>
        {data.muadzin && (
          <div>
            <p className="m-0 text-lg text-tv-muted font-semibold">Muadzin</p>
            <p className="mt-1 mx-0 mb-0 text-2xl leading-tight font-semibold text-tv-text">
              {data.muadzin}
            </p>
          </div>
        )}
      </div>
      {data.tema && (
        <div className="pt-3.5 border-t border-tv-border">
          <p className="m-0 text-[17px] text-tv-muted font-semibold">
            Tema Khutbah
          </p>
          <p className="mt-1 mx-0 mb-0 text-2xl leading-[1.3] font-bold text-tv-accent line-clamp-2">
            {data.tema}
          </p>
        </div>
      )}
    </div>
  )
}

function SlidePetugasHarian({
  data,
  t,
  waktuBerikutnya,
}: {
  data: TvPetugasHarian
  t: TokenTema
  waktuBerikutnya?: string
}) {
  const namaHari = NAMA_HARI[data.hari] ?? ''
  return (
    <div
      data-testid="slide-petugas-harian"
      className="flex flex-col justify-between gap-3 flex-1 min-h-0"
    >
      <LabelBadge
        teks={`Petugas Salat · ${namaHari}, ${formatTanggalPendek(data.tanggal)}`}
      />
      <div className="grid gap-2">
        {data.slots.map((s) => {
          const aktif = waktuBerikutnya === s.waktu
          return (
            <div
              key={s.waktu}
              data-aktif={aktif ? 'true' : 'false'}
              className={cn(
                'grid grid-cols-[120px_1fr_1fr] items-center gap-3 rounded-xl px-3.5 py-2',
                aktif
                  ? 'bg-tv-fill text-tv-on-fill'
                  : 'bg-tv-cell text-tv-text',
              )}
              style={{ border: `1px solid ${t.border}` }}
            >
              <span
                className={cn(
                  'text-[19px] font-extrabold',
                  aktif ? 'text-tv-on-fill' : 'text-tv-accent',
                )}
              >
                {LABEL_WAKTU_HARIAN[s.waktu]}
              </span>
              <span className="truncate text-[19px] font-semibold">
                {s.imam || '—'}
              </span>
              <span
                className={cn(
                  'truncate text-[18px]',
                  aktif ? 'text-tv-on-fill/90' : 'text-tv-muted',
                )}
              >
                {s.muadzin || '—'}
              </span>
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-[120px_1fr_1fr] gap-3 px-3.5 text-sm font-semibold uppercase tracking-wider text-tv-muted">
        <span>Waktu</span>
        <span>Imam</span>
        <span>Muadzin</span>
      </div>
    </div>
  )
}

function SlideTeks({ data }: { data: TvTayanganItem }) {
  return (
    <div className="flex flex-col gap-4 flex-1 min-h-0">
      <LabelBadge teks="Info Masjid" />
      <h2 className="m-0 text-[34px] leading-[1.2] font-extrabold text-tv-text">
        {data.judul}
      </h2>
      {data.isi && (
        <p className="m-0 text-2xl leading-[1.45] text-tv-muted line-clamp-6">
          {data.isi}
        </p>
      )}
    </div>
  )
}

function SlidePoster({ data, t }: { data: TvTayanganItem; t: TokenTema }) {
  const rentang = data.selesaiTanggal
    ? `${formatTanggalPendek(data.mulaiTanggal)} – ${formatTanggalPendek(data.selesaiTanggal)}`
    : `Mulai ${formatTanggalPendek(data.mulaiTanggal)}`

  return (
    <div className="flex gap-6 items-center flex-1 min-h-0">
      {data.gambarUrl && (
        <div
          className="w-65 h-81.25 max-h-full shrink-0 rounded-2xl overflow-hidden bg-black/22 flex items-center justify-center"
          style={{ border: `1px solid ${t.border}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.gambarUrl}
            alt={data.judul}
            className="w-full h-full object-contain"
          />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <LabelBadge teks="Poster Kegiatan" />
        <h2 className="m-0 text-[28px] leading-[1.2] font-extrabold text-tv-text line-clamp-3">
          {data.judul}
        </h2>
        {data.isi && (
          <p className="m-0 text-xl leading-[1.4] text-tv-muted line-clamp-4">
            {data.isi}
          </p>
        )}
        <p className="mt-1 mx-0 mb-0 text-lg font-semibold text-tv-accent">
          {rentang}
        </p>
      </div>
    </div>
  )
}

function SlideAyatDoa({ data }: { data: TvTayanganItem }) {
  const arabPanjang = (data.teksArab?.length ?? 0) > 150
  const terjemahPanjang = (data.terjemahan?.length ?? 0) > 180

  return (
    <div className="flex flex-col justify-between gap-2.5 flex-1 min-h-0">
      <LabelBadge
        teks={data.jenis === 'ayat' ? 'Ayat Pilihan' : 'Doa Harian'}
      />
      {data.teksArab && (
        <p
          lang="ar"
          dir="rtl"
          className={cn(
            'm-0',
            arabPanjang ? 'text-[25px]' : 'text-[31px]',
            'leading-[1.55] text-right text-tv-text line-clamp-3 font-arab',
          )}
        >
          {data.teksArab}
        </p>
      )}
      {data.terjemahan && (
        <p
          className={cn(
            'm-0',
            terjemahPanjang ? 'text-lg' : 'text-xl',
            'leading-[1.38] text-tv-muted line-clamp-3',
          )}
        >
          {data.terjemahan}
        </p>
      )}
      <p className="m-0 text-[19px] font-bold text-tv-accent whitespace-nowrap overflow-hidden text-ellipsis">
        {data.rujukan || data.judul}
      </p>
    </div>
  )
}

function SlideAgenda({
  items,
  zona,
  t,
}: {
  items: TvAgendaItem[]
  zona: ZonaWaktu
  t: TokenTema
}) {
  const daftar = items.slice(0, 4)

  return (
    <div className="flex flex-col gap-3.5 flex-1 min-h-0">
      <LabelBadge teks="Agenda Masjid (7 Hari)" />
      <div className="flex flex-col gap-3">
        {daftar.map((item) => {
          const detail = [item.pemateri, item.tempat]
            .filter(Boolean)
            .join(' · ')
          return (
            <div
              key={`${item.id}-${item.mulai}`}
              className="pb-2.5"
              style={{ borderBottom: `1px solid ${t.border}` }}
            >
              <div className="flex justify-between items-baseline gap-3">
                <p className="m-0 text-[22px] font-bold text-tv-text whitespace-nowrap overflow-hidden text-ellipsis">
                  {item.judul}
                </p>
                <span className="text-[17px] font-semibold text-tv-accent shrink-0">
                  {formatWaktuAgenda(item.mulai, item.selesai, zona)}
                </span>
              </div>
              {detail && (
                <p className="mt-0.5 mx-0 mb-0 text-[17px] text-tv-muted whitespace-nowrap overflow-hidden text-ellipsis">
                  {detail}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function SlideQris({ data }: { data: TvQris }) {
  return (
    <div className="flex gap-6 items-center flex-1 min-h-0">
      <div className="size-95 shrink-0 p-4 box-border rounded-[20px] bg-white flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.url}
          alt="Kode QRIS"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <LabelBadge teks="INFAQ LEWAT QRIS" />
        <p className="m-0 text-[26px] leading-tight font-extrabold text-tv-text">
          {data.penerima}
        </p>
        {data.ajakan && (
          <p className="m-0 text-xl leading-[1.4] text-tv-muted line-clamp-5">
            {data.ajakan}
          </p>
        )}
      </div>
    </div>
  )
}

function SlideHariBesar({ data, t }: { data: TvHariBesar; t: TokenTema }) {
  return (
    <div
      data-testid="slide-hari-besar"
      className="flex flex-col justify-between gap-3 flex-1 min-h-0"
    >
      <LabelBadge teks="Hari Besar Islam" />
      <div className="flex flex-col gap-1.5">
        <p
          lang="ar"
          dir="rtl"
          className="font-arab m-0 text-[34px] leading-[1.45] text-right text-tv-accent"
        >
          {data.arab}
        </p>
        <h2 className="m-0 text-[34px] leading-[1.15] font-extrabold text-tv-text">
          {data.nama}
        </h2>
        <p className="m-0 text-xl font-semibold text-tv-muted">
          {data.tanggalHijriah} · {formatTanggalPanjang(data.tanggalMasehi)}
        </p>
      </div>
      <div
        className="flex items-baseline gap-3.5 pt-2.5"
        style={{ borderTop: `1px solid ${t.border}` }}
      >
        <span className="text-[64px] leading-none font-extrabold tracking-[-0.03em] text-tv-accent">
          {data.hariLagi}
        </span>
        <span className="text-[26px] font-semibold text-tv-text">
          hari lagi
        </span>
      </div>
      <p className="m-0 text-base leading-[1.35] text-tv-muted">
        Perkiraan. Tanggal pasti mengikuti ketetapan pemerintah.
      </p>
    </div>
  )
}

function SlideKas({ data, t }: { data: TvKas; t: TokenTema }) {
  return (
    <div
      data-testid="slide-kas"
      className="flex flex-col justify-between gap-4 flex-1 min-h-0"
    >
      <LabelBadge teks="Kas masjid" />
      <div className="flex flex-col gap-1.5">
        <p className="m-0 text-lg font-semibold text-tv-muted">
          Infaq Jumat ini · {formatTanggalPanjang(data.infaqJumat.tanggal)}
        </p>
        <p className="m-0 text-[52px] leading-[1.1] font-extrabold tracking-[-0.02em] text-tv-accent tabular-nums">
          {formatRupiah(data.infaqJumat.jumlah)}
        </p>
      </div>
      <div
        className="flex flex-col gap-1 pt-3"
        style={{ borderTop: `1px solid ${t.border}` }}
      >
        <p className="m-0 text-lg font-semibold text-tv-muted">Saldo kas</p>
        <p className="m-0 text-[36px] leading-[1.15] font-extrabold text-tv-text tabular-nums">
          {formatRupiah(data.saldo)}
        </p>
      </div>
    </div>
  )
}

function SlideZakat({ data, t }: { data: TvRingkasanZakat; t: TokenTema }) {
  return (
    <div
      data-testid="slide-zakat"
      className="flex flex-col justify-between gap-4 flex-1 min-h-0"
    >
      <LabelBadge teks={data.periodeNama} />
      <div className="grid grid-cols-2 gap-5">
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Beras Terkumpul
          </p>
          <p className="m-0 text-[42px] leading-[1.1] font-extrabold tracking-[-0.02em] text-tv-accent tabular-nums">
            {formatKgDariGram(data.totalBerasGram)}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Total Muzakki
          </p>
          <p className="m-0 text-[42px] leading-[1.1] font-extrabold tracking-[-0.02em] text-tv-text tabular-nums">
            {data.totalJiwa}{' '}
            <span className="text-2xl font-bold text-tv-muted">jiwa</span>
          </p>
        </div>
      </div>
      <div
        className="grid grid-cols-2 gap-5 pt-3.5"
        style={{ borderTop: `1px solid ${t.border}` }}
      >
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Zakat &amp; Infak Uang
          </p>
          <p className="m-0 text-[30px] leading-[1.15] font-extrabold text-tv-text tabular-nums">
            {formatRupiah(data.totalUangRp)}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">Tersalurkan</p>
          <p className="m-0 text-[26px] leading-[1.2] font-bold text-tv-accent tabular-nums">
            {data.jumlahMustahik} mustahik
          </p>
        </div>
      </div>
    </div>
  )
}

function SlideKurban({ data, t }: { data: TvRingkasanKurban; t: TokenTema }) {
  return (
    <div
      data-testid="slide-kurban"
      className="flex flex-col justify-between gap-4 flex-1 min-h-0"
    >
      <LabelBadge teks={data.periodeNama} />
      <div className="grid grid-cols-2 gap-5">
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Sapi / Kerbau
          </p>
          <p className="m-0 text-[48px] leading-[1.08] font-extrabold tracking-[-0.02em] text-tv-accent tabular-nums">
            {data.jumlahSapiKerbau}{' '}
            <span className="text-2xl font-bold text-tv-muted">ekor</span>
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Kambing / Domba
          </p>
          <p className="m-0 text-[48px] leading-[1.08] font-extrabold tracking-[-0.02em] text-tv-text tabular-nums">
            {data.jumlahKambingDomba}{' '}
            <span className="text-2xl font-bold text-tv-muted">ekor</span>
          </p>
        </div>
      </div>
      <div
        className="grid grid-cols-2 gap-5 pt-3.5"
        style={{ borderTop: `1px solid ${t.border}` }}
      >
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Sisa Slot Patungan
          </p>
          <p className="m-0 text-[30px] leading-[1.15] font-extrabold text-tv-accent tabular-nums">
            {data.slotTersedia > 0 ? `${data.slotTersedia} slot` : 'Terpenuhi'}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Rencana Distribusi
          </p>
          <p className="m-0 text-[30px] leading-[1.15] font-extrabold text-tv-text tabular-nums">
            {data.totalPaketDistribusi} paket
          </p>
        </div>
      </div>
    </div>
  )
}

function SlideDonasi({ data, t }: { data: TvProgramDonasi; t: TokenTema }) {
  return (
    <div
      data-testid="slide-donasi"
      className="flex flex-col justify-between gap-4 flex-1 min-h-0"
    >
      <div className="flex items-center justify-between gap-3">
        <LabelBadge
          teks={
            data.status === 'tercapai'
              ? 'Program Tercapai'
              : 'Program Pembangunan'
          }
        />
        <span className="text-3xl font-extrabold text-tv-accent tabular-nums">
          {data.persenAktual}%
        </span>
      </div>

      <div className="flex gap-5 items-center flex-1 min-h-0">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <h2 className="m-0 text-[30px] leading-[1.18] font-extrabold text-tv-text line-clamp-2">
            {data.judul}
          </h2>
          {data.deskripsi && (
            <p className="m-0 text-lg leading-[1.35] text-tv-muted line-clamp-2">
              {data.deskripsi}
            </p>
          )}
          <div className="flex flex-col gap-2 pt-1">
            <div className="h-4 w-full rounded-full bg-tv-track overflow-hidden">
              <div
                data-testid="slide-donasi-bar"
                className="h-full rounded-full bg-tv-accent-solid"
                style={{ width: `${data.persenBar}%` }}
              />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[26px] font-extrabold text-tv-accent tabular-nums">
                {formatRupiah(data.terkumpulRp)}
              </span>
              <span className="text-lg font-semibold text-tv-muted tabular-nums">
                dari {formatRupiah(data.targetRp)}
              </span>
            </div>
          </div>
        </div>

        {data.qris && (
          <div
            className="size-40 shrink-0 rounded-2xl bg-white p-2.5 flex items-center justify-center"
            style={{ border: `1px solid ${t.border}` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={data.qris.url}
              alt={`QRIS ${data.judul}`}
              className="w-full h-full object-contain"
            />
          </div>
        )}
      </div>
    </div>
  )
}

function SlideAcaraDaftar({ data, t }: { data: TvAcaraDaftar; t: TokenTema }) {
  return (
    <div
      data-testid="slide-acara-daftar"
      className="flex flex-col justify-between gap-4 flex-1 min-h-0"
    >
      <LabelBadge teks="Pendaftaran Kegiatan" />
      <div className="flex flex-col gap-2">
        <h2 className="m-0 text-[32px] leading-[1.18] font-extrabold text-tv-text line-clamp-2">
          {data.judul}
        </h2>
        <p className="m-0 text-xl font-semibold text-tv-accent">
          {formatTanggalPendek(data.tanggal)} · {data.waktuTeks}
        </p>
        <p className="m-0 text-xl text-tv-muted truncate">{data.lokasi}</p>
      </div>
      <div
        className="flex items-baseline justify-between gap-4 pt-3.5"
        style={{ borderTop: `1px solid ${t.border}` }}
      >
        <div>
          <p className="m-0 text-lg font-semibold text-tv-muted">
            Peserta Terdaftar
          </p>
          <p className="m-0 text-[36px] leading-[1.1] font-extrabold text-tv-text tabular-nums">
            {data.terdaftar}
            {data.kuota ? ` / ${data.kuota}` : ''}{' '}
            <span className="text-xl font-bold text-tv-muted">jamaah</span>
          </p>
        </div>
        <span className="rounded-full bg-tv-cell border border-tv-border px-4 py-2 text-lg font-bold text-tv-accent">
          {data.sisaKuota === null
            ? 'Terbuka untuk Umum'
            : data.sisaKuota > 0
              ? `Sisa ${data.sisaKuota} kuota`
              : 'Kuota Penuh'}
        </span>
      </div>
    </div>
  )
}

const ANGKA_ARAB = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const

function angkaArab(n: number): string {
  return String(n).replace(/\d/g, (d) => ANGKA_ARAB[Number(d)] ?? d)
}

function kelasUkuranAyat(
  panjangArab: number,
  denganTerjemahan: boolean,
): {
  arab: string
  terjemah: string
} {
  if (!denganTerjemahan) {
    if (panjangArab <= 90) {
      return {
        arab: 'text-[54px] leading-[1.7] line-clamp-4',
        terjemah: '',
      }
    }
    if (panjangArab <= 185) {
      return {
        arab: 'text-[44px] leading-[1.65] line-clamp-5',
        terjemah: '',
      }
    }
    if (panjangArab <= 320) {
      return {
        arab: 'text-[36px] leading-[1.58] line-clamp-6',
        terjemah: '',
      }
    }
    return {
      arab: 'text-[30px] leading-[1.52] line-clamp-7',
      terjemah: '',
    }
  }
  if (panjangArab <= 90) {
    return {
      arab: 'text-[42px] leading-[1.65] line-clamp-3',
      terjemah: 'text-[22px] leading-[1.42] line-clamp-3',
    }
  }
  if (panjangArab <= 185) {
    return {
      arab: 'text-[34px] leading-[1.6] line-clamp-4',
      terjemah: 'text-[20px] leading-[1.4] line-clamp-3',
    }
  }
  if (panjangArab <= 310) {
    return {
      arab: 'text-[29px] leading-[1.52] line-clamp-4',
      terjemah: 'text-[19px] leading-[1.38] line-clamp-3',
    }
  }
  return {
    arab: 'text-[25px] leading-[1.48] line-clamp-5',
    terjemah: 'text-[18px] leading-[1.35] line-clamp-3',
  }
}

function SlideMurottal({
  data,
  zona,
  murottal,
}: {
  data: TvSiaranItem
  zona: ZonaWaktu
  murottal?: InfoMurottal
}) {
  const selesaiMs = Date.parse(data.selesai)
  const selesaiJam = !Number.isNaN(selesaiMs)
    ? jamDiZona(selesaiMs, zona).slice(0, 5)
    : ''
  const daftar = murottal?.daftar ?? ambilItemMurottal(data)
  const indeks = murottal
    ? Math.min(Math.max(murottal.indeks, 0), Math.max(daftar.length - 1, 0))
    : 0
  // Siaran tanpa audio tetap menampilkan surat yang dipilih, hanya tak ada
  // yang diputar; tanpa surat sama sekali berarti playlist belum diisi.
  const item: ItemMurottal | null =
    daftar[indeks] ??
    (data.suratNomor || data.suratNama
      ? {
          suratNomor: data.suratNomor,
          suratNama: data.suratNama,
          judul: data.judul,
          audioUrl: '',
        }
      : null)
  const berikutnya =
    daftar.length > 1 ? daftar[(indeks + 1) % daftar.length] : null
  const arab = item ? namaSuratArab(item.suratNomor) : null
  const qari = data.qariNama || data.qari
  const berbunyi = murottal?.status === 'memutar' && !murottal.bisu
  const ayatAktif = murottal?.ayatAktif ?? null
  const tampilkanTerjemahan = Boolean(murottal?.tampilkanTerjemahan)
  const ukuranAyat = ayatAktif
    ? kelasUkuranAyat(ayatAktif.teksArab.length, tampilkanTerjemahan)
    : null

  return (
    <div
      data-testid="slide-murottal"
      className="flex flex-col flex-1 min-h-0 gap-0"
    >
      <div className="flex items-center justify-between gap-4">
        <p className="m-0 flex items-center gap-3.5 text-[28px] leading-[1.3] font-bold tracking-[0.12em] uppercase text-tv-accent">
          <IkonEqualizer
            aktif={berbunyi}
            size="lg"
            testId="murottal-equalizer"
          />
          Murottal
        </p>
        <p className="m-0 flex items-center gap-3 text-[22px] font-semibold text-tv-muted">
          {murottal?.status === 'jeda' && (
            <span
              data-testid="murottal-dijeda"
              className="py-1.5 px-3.5 rounded-full bg-tv-fill text-tv-on-fill text-base font-extrabold tracking-[0.08em] uppercase"
            >
              Dijeda
            </span>
          )}
          {murottal?.bisu && (
            <span
              data-testid="murottal-bisu"
              className="py-1.5 px-3.5 rounded-full bg-tv-cell text-tv-text text-base font-bold border border-tv-border"
            >
              Dibisukan
            </span>
          )}
          {selesaiJam && <span>sampai {selesaiJam}</span>}
        </p>
      </div>

      {item ? (
        ayatAktif && ukuranAyat ? (
          <>
            <div className="mt-4 pb-3.5 border-b border-tv-border flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-baseline gap-3">
                  <h2 className="m-0 min-w-0 truncate text-[34px] leading-[1.12] font-extrabold tracking-[-0.02em]">
                    {namaItemMurottal(item)}
                  </h2>
                  {arab && (
                    <span
                      lang="ar"
                      dir="rtl"
                      className="font-arab shrink-0 text-[36px] leading-[1.15] text-tv-accent"
                    >
                      {arab}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[19px] leading-[1.3] text-tv-muted">
                  {qari && <span className="font-semibold">{qari}</span>}
                  {qari && teksSuratAyat(item) && (
                    <span aria-hidden="true" className="px-0.5">
                      ·
                    </span>
                  )}
                  {teksSuratAyat(item) && <span>{teksSuratAyat(item)}</span>}
                </div>
              </div>
              <span
                data-testid="murottal-ayat-badge"
                className="shrink-0 rounded-full bg-tv-cell border border-tv-border px-3.5 py-1.5 text-[19px] leading-none font-bold text-tv-accent tabular-nums"
              >
                Ayat {ayatAktif.nomorAyat} / {ayatAktif.jumlahAyat}
              </span>
            </div>

            <div
              key={ayatAktif.nomorAyat}
              data-testid="murottal-ayat-aktif"
              className="flex-1 min-h-0 py-3 flex flex-col justify-center gap-3 overflow-hidden tv-layar-transisi"
            >
              <p
                lang="ar"
                dir="rtl"
                className={cn(
                  'font-arab m-0 text-right text-tv-text',
                  ukuranAyat.arab,
                )}
              >
                {ayatAktif.teksArab}{' '}
                <span className="text-tv-accent">
                  ﴿{angkaArab(ayatAktif.nomorAyat)}﴾
                </span>
              </p>
              {tampilkanTerjemahan && (
                <p
                  data-testid="murottal-ayat-terjemahan"
                  className={cn('m-0 text-tv-muted', ukuranAyat.terjemah)}
                >
                  {ayatAktif.teksIndonesia}
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="mt-6.5 flex items-center justify-between gap-6">
              <h2 className="m-0 min-w-0 text-6xl leading-[1.05] font-extrabold tracking-[-0.02em]">
                {namaItemMurottal(item)}
              </h2>
              {arab && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="font-arab m-0 shrink-0 text-[64px] leading-[1.2] text-tv-accent"
                >
                  {arab}
                </p>
              )}
            </div>
            {teksSuratAyat(item) && (
              <p className="mt-1.5 mx-0 mb-0 text-2xl leading-[1.35] text-tv-muted">
                {teksSuratAyat(item)}
              </p>
            )}
            {qari && (
              <>
                <p className="mt-6 mx-0 mb-0 text-[22px] leading-[1.3] font-semibold tracking-widest uppercase text-tv-muted">
                  Qari
                </p>
                <p className="mt-1 mx-0 mb-0 text-[38px] leading-[1.2] font-bold">
                  {qari}
                </p>
              </>
            )}
          </>
        )
      ) : (
        <div
          data-testid="murottal-kosong"
          className="mt-6.5 flex-1 flex flex-col justify-center gap-2"
        >
          <p className="m-0 text-4xl leading-[1.2] font-extrabold">
            Playlist murottal belum diatur
          </p>
          <p className="m-0 text-2xl leading-[1.35] text-tv-muted">
            Pilih surat di Admin → Siaran.
          </p>
        </div>
      )}

      {berikutnya && (
        <div className="mt-auto pt-3.5 border-t border-tv-border flex items-baseline justify-between gap-4">
          <p className="m-0 min-w-0 truncate text-2xl font-semibold">
            Berikutnya: {namaItemMurottal(berikutnya)}
          </p>
        </div>
      )}
    </div>
  )
}

export function PanelInfo({
  slides = [],
  activeIndex = 0,
  nama,
  alamat,
  t,
  zonaWaktu = 'Asia/Makassar',
  murottal,
  waktuBerikutnya,
  className,
}: PanelInfoProps) {
  const gaya = t.gaya ?? 'klasik'
  const kelasBingkai = cn(
    'relative box-border bg-tv-panel flex flex-col overflow-hidden',
    gaya === 'qibla' ? 'rounded-[18px]' : 'rounded-[28px]',
    gaya === 'raudhah' &&
      'shadow-[0_14px_34px_rgba(14,77,50,0.14)] ring-1 ring-[#D8AD4C]/50',
    gaya === 'fajar' && 'shadow-[0_12px_30px_rgba(23,37,54,0.08)]',
    className ?? 'w-175 shrink-0',
  )
  const pitaAtas =
    gaya === 'raudhah' ? (
      <div
        aria-hidden="true"
        className="h-2.5 w-full shrink-0"
        style={{
          background:
            'linear-gradient(90deg, #0E4D32 0%, #19744D 52%, #D8AD4C 100%)',
        }}
      />
    ) : null

  if (slides.length === 0) {
    return (
      <aside
        data-testid="panel-info"
        className={kelasBingkai}
        style={{ border: `1px solid ${t.border}` }}
      >
        {pitaAtas}
        <div className="flex-1 box-border py-8.5 px-10 flex flex-col justify-between gap-5">
          <div
            className="pb-4.5"
            style={{ borderBottom: `1px solid ${t.border}` }}
          >
            <p className="m-0 text-4xl leading-[1.18] font-extrabold tracking-[-0.01em]">
              {nama}
            </p>
            <p className="mt-1.5 mx-0 mb-0 text-[22px] leading-[1.35] text-tv-muted">
              {alamat}
            </p>
          </div>

          <div className="flex flex-col gap-3.5">
            <p
              lang="ar"
              dir="rtl"
              className="font-arab m-0 text-4xl leading-[1.65] text-right"
            >
              يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِنْ يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ
              اللَّهِ وَذَرُوا الْبَيْعَ ۚ ذَٰلِكُمْ خَيْرٌ لَكُمْ إِنْ كُنْتُمْ تَعْلَمُونَ
            </p>
            <p className="m-0 text-[22px] leading-[1.4] text-tv-muted">
              “Wahai orang-orang yang beriman, apabila (seruan) untuk
              melaksanakan salat pada hari Jumat telah dikumandangkan, segeralah
              mengingat Allah dan tinggalkanlah jual beli. Yang demikian itu
              lebih baik bagimu jika kamu mengetahui.”
            </p>
            <p className="m-0 text-[22px] font-bold text-tv-accent">
              QS Al-Jumu&apos;ah 62:9
            </p>
          </div>
        </div>
      </aside>
    )
  }

  const indeksAktif =
    ((activeIndex % slides.length) + slides.length) % slides.length

  return (
    <aside
      data-testid="panel-info"
      className={kelasBingkai}
      style={{ border: `1px solid ${t.border}` }}
    >
      {pitaAtas}
      <div className="flex-1 min-h-0 box-border pt-7 px-9 pb-5.5 flex flex-col justify-between gap-3.5">
        <div className="relative flex-1 min-h-0">
          {slides.map((s, i) => {
            const aktif = i === indeksAktif
            return (
              <div
                key={s.id}
                aria-hidden={!aktif}
                className={cn(
                  'absolute inset-0 flex flex-col',
                  aktif ? 'opacity-100' : 'opacity-0',
                  aktif ? 'pointer-events-auto' : 'pointer-events-none',
                  'transition-opacity duration-600 ease-in-out',
                )}
              >
                {s.jenis === 'jumat' ? (
                  <SlideJumat data={s.data} />
                ) : s.jenis === 'petugasHarian' ? (
                  <SlidePetugasHarian
                    data={s.data}
                    t={t}
                    waktuBerikutnya={waktuBerikutnya}
                  />
                ) : s.jenis === 'agenda' ? (
                  <SlideAgenda items={s.items} zona={zonaWaktu} t={t} />
                ) : s.jenis === 'kas' ? (
                  <SlideKas data={s.data} t={t} />
                ) : s.jenis === 'zakat' ? (
                  <SlideZakat data={s.data} t={t} />
                ) : s.jenis === 'kurban' ? (
                  <SlideKurban data={s.data} t={t} />
                ) : s.jenis === 'donasi' ? (
                  <SlideDonasi data={s.data} t={t} />
                ) : s.jenis === 'acaraDaftar' ? (
                  <SlideAcaraDaftar data={s.data} t={t} />
                ) : s.jenis === 'qris' ? (
                  <SlideQris data={s.data} />
                ) : s.jenis === 'haribesar' ? (
                  <SlideHariBesar data={s.data} t={t} />
                ) : s.jenis === 'murottal' ? (
                  <SlideMurottal
                    data={s.data}
                    zona={zonaWaktu}
                    murottal={murottal}
                  />
                ) : s.data.jenis === 'poster' ? (
                  <SlidePoster data={s.data} t={t} />
                ) : s.data.jenis === 'ayat' || s.data.jenis === 'doa' ? (
                  <SlideAyatDoa data={s.data} />
                ) : (
                  <SlideTeks data={s.data} />
                )}
              </div>
            )
          })}
        </div>

        {slides.length > 1 && (
          <div
            data-testid="panel-info-dots"
            aria-hidden="true"
            className="flex items-center gap-2 shrink-0"
          >
            {slides.map((s, i) => {
              const isActive = i === indeksAktif
              return (
                <span
                  key={s.id}
                  className={cn(
                    isActive ? 'w-11' : 'w-2.5',
                    'h-2.5 rounded-full',
                    isActive ? 'bg-tv-accent-solid' : 'bg-tv-track',
                    'transition-[width,background-color] duration-320 ease-[ease]',
                  )}
                />
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
