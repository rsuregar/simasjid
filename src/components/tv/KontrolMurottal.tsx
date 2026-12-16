'use client'

import type { ReactNode } from 'react'

import type {
  AyatMurottalAktif,
  StatusMurottal,
} from '#/hooks/tv/useSuaraTv'
import { IkonEqualizer } from './IkonEqualizer'
import { jumlahAyatSurat } from '#/lib/tv/jumlah-ayat'
import {
  JEDA_TUTUP_KONTROL_MS,
  tombolTersedia,
  type KeadaanKontrol,
  type TombolKontrol,
} from '#/lib/tv/kontrol-murottal'
import {
  formatDurasi,
  jendelaPlaylist,
  namaItemMurottal,
  teksSuratAyat,
  type ItemMurottal,
} from '#/lib/tv/playlist'
import { namaSuratArab } from '#/lib/tv/surat-arab'
import { cn } from '#/lib/utils'

const BARIS_DAFTAR = 5

export type KontrolMurottalProps = {
  keadaan: KeadaanKontrol
  daftar: ItemMurottal[]
  /** Indeks surat yang sedang diputar. */
  indeks: number
  qari: string | null
  status: StatusMurottal
  bisu?: boolean
  ayatAktif?: AyatMurottalAktif | null
  /** Posisi dan panjang surat yang diputar, dalam detik (durasi 0 = belum diketahui). */
  posisi: number
  durasi: number
  onTombol: (tombol: TombolKontrol) => void
  onPilih: (indeks: number) => void
}

const IKON_KELAS = 'shrink-0'

function IkonSebelumnya() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={IKON_KELAS}
    >
      <rect x="4" y="5" width="2.6" height="14" rx="1" />
      <path d="M20 5.6v12.8a.8.8 0 0 1-1.25.66L9.4 12.66a.8.8 0 0 1 0-1.32l9.35-6.4A.8.8 0 0 1 20 5.6z" />
    </svg>
  )
}

function IkonBerikutnya() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={IKON_KELAS}
    >
      <rect x="17.4" y="5" width="2.6" height="14" rx="1" />
      <path d="M4 5.6v12.8a.8.8 0 0 0 1.25.66l9.35-6.4a.8.8 0 0 0 0-1.32l-9.35-6.4A.8.8 0 0 0 4 5.6z" />
    </svg>
  )
}

function IkonJeda() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={IKON_KELAS}
    >
      <rect x="5" y="4" width="5" height="16" rx="1.4" />
      <rect x="14" y="4" width="5" height="16" rx="1.4" />
    </svg>
  )
}

function IkonPutar() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={IKON_KELAS}
    >
      <path d="M7 4.6v14.8a.9.9 0 0 0 1.38.76l11.2-7.4a.9.9 0 0 0 0-1.5L8.38 3.84A.9.9 0 0 0 7 4.6z" />
    </svg>
  )
}

function IkonDaftar() {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
      className={IKON_KELAS}
    >
      <path d="M4 6h16M4 12h16M4 18h10" />
    </svg>
  )
}

function TombolBulat({
  id,
  aria,
  label,
  utama = false,
  fokus,
  nonaktif,
  onKlik,
  children,
}: {
  id: TombolKontrol
  aria: string
  label: string
  utama?: boolean
  fokus: boolean
  nonaktif: boolean
  onKlik: () => void
  children: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        data-testid={`tombol-kontrol-${id}`}
        data-fokus={fokus}
        aria-label={aria}
        disabled={nonaktif}
        onClick={onKlik}
        className={cn(
          'flex items-center justify-center rounded-full border-0 cursor-pointer',
          utama ? 'size-34' : 'size-26',
          utama
            ? 'bg-tv-accent-solid text-tv-on-fill'
            : 'bg-tv-tombol text-tv-text',
          fokus && 'outline-6 outline-tv-text outline-offset-8',
          nonaktif && 'opacity-35 cursor-default',
        )}
      >
        {children}
      </button>
      <span
        className={cn(
          'text-[22px]',
          utama ? 'mt-2 font-bold' : 'font-semibold text-tv-muted',
        )}
      >
        {label}
      </span>
    </div>
  )
}

function BarisSurat({
  item,
  urutan,
  aktif,
  berbunyi,
  disorot,
  onPilih,
}: {
  item: ItemMurottal
  urutan: number
  aktif: boolean
  berbunyi: boolean
  disorot: boolean
  onPilih: (indeks: number) => void
}) {
  const arab = namaSuratArab(item.suratNomor)
  const ayat = jumlahAyatSurat(item.suratNomor)
  return (
    <li>
      <button
        type="button"
        data-testid={`baris-surat-${urutan}`}
        data-disorot={disorot}
        aria-current={aktif ? 'true' : undefined}
        onClick={() => onPilih(urutan)}
        className={cn(
          'w-full h-18 flex items-center gap-5 px-6 rounded-2xl border-2 text-left cursor-pointer text-tv-text',
          disorot
            ? 'bg-tv-tombol border-tv-text'
            : 'bg-transparent border-transparent',
        )}
      >
        <span className="w-10 text-right text-2xl font-bold text-tv-muted">
          {urutan + 1}
        </span>
        <span className="flex-1 min-w-0 flex items-baseline gap-4">
          <span className="text-[30px] leading-tight font-bold truncate">
            {namaItemMurottal(item)}
          </span>
          {arab && (
            <span
              lang="ar"
              dir="rtl"
              className="font-arab text-[30px] leading-tight text-tv-accent"
            >
              {arab}
            </span>
          )}
        </span>
        {ayat && (
          <span className="shrink-0 text-[22px] text-tv-muted">
            {ayat} ayat
          </span>
        )}
        <span className="w-8 shrink-0 flex justify-end text-tv-accent-solid">
          {aktif && <IkonEqualizer size="md" aktif={berbunyi} />}
        </span>
      </button>
    </li>
  )
}

function Petunjuk({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 pt-5 border-t border-tv-track flex justify-center gap-9 text-[22px] leading-[1.3] text-tv-muted">
      {children}
    </p>
  )
}

function Tombol({ nama, children }: { nama: string; children: ReactNode }) {
  return (
    <span>
      <b className="text-tv-text">{nama}</b> {children}
    </span>
  )
}

export function KontrolMurottal({
  keadaan,
  daftar,
  indeks,
  qari,
  status,
  bisu = false,
  ayatAktif = null,
  posisi,
  durasi,
  onTombol,
  onPilih,
}: KontrolMurottalProps) {
  if (keadaan.fase === 'tutup' || daftar.length === 0) return null

  const jumlah = daftar.length
  const aktif = Math.min(Math.max(indeks, 0), jumlah - 1)
  const item = daftar[aktif]
  const berikutnya = jumlah > 1 ? daftar[(aktif + 1) % jumlah] : null
  const pilih = Math.min(Math.max(keadaan.pilih, 0), jumlah - 1)
  const jendela = jendelaPlaylist(jumlah, pilih, BARIS_DAFTAR)
  const tersedia = tombolTersedia(jumlah)
  const sedangPutar = status === 'memutar'
  const berbunyi = sedangPutar && !bisu
  const persen =
    durasi > 0 ? Math.min(100, Math.max(0, (posisi / durasi) * 100)) : 0
  const arab = namaSuratArab(item.suratNomor)
  const meta = [
    qari,
    teksSuratAyat(item),
    ayatAktif ? `Ayat ${ayatAktif.nomorAyat}/${ayatAktif.jumlahAyat}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const tombol = (id: TombolKontrol) => ({
    fokus: keadaan.fokus === id,
    nonaktif: !tersedia.includes(id),
    onKlik: () => onTombol(id),
  })

  return (
    <div
      data-testid="kontrol-murottal"
      data-fase={keadaan.fase}
      className="absolute inset-0 z-30"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-b from-black/15 via-black/55 via-45% to-black/78"
      />
      <section
        aria-label="Kontrol murottal"
        className="absolute left-65 bottom-14 w-350 flex flex-col gap-7 px-12 py-9 rounded-[28px] bg-tv-kartu text-tv-text border border-tv-track [box-shadow:0_30px_80px_rgba(0,0,0,0.5)]"
      >
        {keadaan.fase === 'daftar' ? (
          <>
            <p className="m-0 text-[22px] leading-[1.3] font-bold tracking-[0.12em] uppercase text-tv-accent">
              Daftar surat · {jumlah} surat
            </p>
            <ul
              aria-label="Daftar surat"
              className="m-0 p-0 list-none flex flex-col gap-2"
            >
              {daftar.slice(jendela.mulai, jendela.akhir).map((it, k) => {
                const urutan = jendela.mulai + k
                return (
                  <BarisSurat
                    key={urutan}
                    item={it}
                    urutan={urutan}
                    aktif={urutan === aktif}
                    berbunyi={berbunyi}
                    disorot={urutan === pilih}
                    onPilih={onPilih}
                  />
                )
              })}
            </ul>
            <Petunjuk>
              <Tombol nama="▲ ▼">pilih surat</Tombol>
              <Tombol nama="OK">putar surat ini</Tombol>
              <Tombol nama="Back">kembali</Tombol>
            </Petunjuk>
          </>
        ) : (
          <>
            <div className="flex items-end justify-between gap-10">
              <div className="min-w-0">
                <p className="m-0 text-[22px] leading-[1.3] font-bold tracking-[0.12em] uppercase text-tv-accent">
                  Murottal{jumlah > 1 ? ` · ${aktif + 1} dari ${jumlah}` : ''}
                </p>
                <div className="mt-2 flex items-baseline gap-6">
                  <h2 className="m-0 text-[56px] leading-[1.1] font-extrabold tracking-[-0.02em]">
                    {namaItemMurottal(item)}
                  </h2>
                  {arab && (
                    <p
                      lang="ar"
                      dir="rtl"
                      className="font-arab m-0 text-[52px] leading-[1.1] text-tv-accent"
                    >
                      {arab}
                    </p>
                  )}
                </div>
                {meta && (
                  <p className="mt-1.5 mb-0 text-2xl leading-[1.3] text-tv-muted">
                    {meta}
                  </p>
                )}
              </div>
              {berikutnya && (
                <p className="m-0 shrink-0 text-right text-2xl leading-[1.35] text-tv-muted">
                  Berikutnya
                  <br />
                  <b className="text-[30px] text-tv-text">
                    {namaItemMurottal(berikutnya)}
                  </b>
                </p>
              )}
            </div>

            <div>
              <div
                role="progressbar"
                aria-label="Posisi murottal"
                aria-valuemin={0}
                aria-valuemax={durasi}
                aria-valuenow={Math.min(posisi, durasi)}
                className="h-2.5 rounded-full bg-tv-track overflow-hidden"
              >
                <div
                  data-testid="kontrol-posisi"
                  className="h-full rounded-full bg-tv-accent-solid"
                  style={{ width: `${persen}%` }}
                />
              </div>
              <div className="mt-2.5 flex justify-between text-[22px] font-semibold text-tv-muted">
                <span data-testid="kontrol-waktu-lalu">
                  {formatDurasi(posisi)}
                </span>
                <span data-testid="kontrol-waktu-total">
                  {durasi > 0 ? formatDurasi(durasi) : '--:--'}
                </span>
              </div>
            </div>

            <div className="flex items-start justify-center gap-14">
              <TombolBulat
                id="sebelumnya"
                aria="Surat sebelumnya"
                label="Sebelumnya"
                {...tombol('sebelumnya')}
              >
                <IkonSebelumnya />
              </TombolBulat>
              <TombolBulat
                id="putar"
                aria={sedangPutar ? 'Jeda' : 'Putar'}
                label={sedangPutar ? 'Jeda' : 'Putar'}
                utama
                {...tombol('putar')}
              >
                {sedangPutar ? <IkonJeda /> : <IkonPutar />}
              </TombolBulat>
              <TombolBulat
                id="berikutnya"
                aria="Surat berikutnya"
                label="Berikutnya"
                {...tombol('berikutnya')}
              >
                <IkonBerikutnya />
              </TombolBulat>
              <TombolBulat
                id="daftar"
                aria="Daftar surat"
                label="Daftar surat"
                {...tombol('daftar')}
              >
                <IkonDaftar />
              </TombolBulat>
            </div>

            <Petunjuk>
              <Tombol nama="OK">putar / jeda</Tombol>
              {jumlah > 1 && (
                <>
                  <Tombol nama="◀ ▶">pindah tombol</Tombol>
                  <Tombol nama="⏮ ⏭">ganti surat</Tombol>
                </>
              )}
              <Tombol nama="Back">
                tutup · tertutup sendiri dalam {JEDA_TUTUP_KONTROL_MS / 1000}{' '}
                detik
              </Tombol>
            </Petunjuk>
          </>
        )}
      </section>
    </div>
  )
}
