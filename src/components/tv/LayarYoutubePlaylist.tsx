'use client'

import { useEffect, useState } from 'react'
import { usePemutarYoutube } from '#/hooks/tv/usePemutarYoutube'
import {
  formatDurasi,
  jendelaPlaylist,
  statusItem,
  teksMetaItem,
  urlThumbnailYoutube,
  type ItemVideo,
  type StatusItemPlaylist,
} from '#/lib/tv/playlist'
import { cn } from '#/lib/utils'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { BilahProgres } from './BilahProgres'
import { IkonEqualizer } from './IkonEqualizer'
import { hitungInfoWaktuYoutube } from './info-waktu'
import { StatusSinkron } from './StatusSinkron'
import { Ticker } from './Ticker'
import type { LayarYoutubeProps } from './LayarYoutube'

/** Jumlah baris yang muat di kartu playlist (tinggi kartu tetap). */
const BARIS_TAMPIL = 5
/** Durasi tampil overlay judul di bawah video sebelum memudar (Opsi A). */
export const DURASI_OVERLAY_JUDUL_YOUTUBE_MS = 5_000

function IkonCentang() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}

function BarisPlaylist({
  nomor,
  judul,
  videoId,
  status,
  sedangPutar,
  meta,
}: {
  nomor: number
  judul: string
  videoId: string
  status: StatusItemPlaylist
  sedangPutar: boolean
  meta: string
}) {
  const aktif = status === 'aktif'
  const selesai = status === 'selesai'
  return (
    <li
      data-testid={`baris-playlist-${nomor}`}
      data-status={status}
      aria-current={aktif ? 'true' : undefined}
      className={cn(
        'flex items-center gap-3.5 py-1.75 px-3 rounded-[14px]',
        aktif && 'bg-tv-fill',
      )}
    >
      <span
        className={cn(
          'w-7.5 shrink-0 flex justify-center text-[22px] font-extrabold',
          aktif
            ? 'text-tv-on-fill'
            : selesai
              ? 'text-tv-past'
              : 'text-tv-muted',
        )}
      >
        {aktif ? (
          <IkonEqualizer
            size="sm"
            aktif={sedangPutar}
            className="text-tv-on-fill"
          />
        ) : selesai ? (
          <IkonCentang />
        ) : (
          <span>{nomor}</span>
        )}
      </span>
      <div
        aria-hidden="true"
        className={cn(
          'w-24 h-13.5 shrink-0 rounded-lg overflow-hidden bg-neutral-800',
          selesai && 'opacity-55',
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urlThumbnailYoutube(videoId)}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'm-0 text-2xl leading-[1.2] font-bold truncate',
            aktif
              ? 'text-tv-on-fill'
              : selesai
                ? 'text-tv-past'
                : 'text-tv-text',
          )}
        >
          {judul}
        </p>
        {meta !== '' && (
          <p
            className={cn(
              'mt-0.5 mb-0 text-lg leading-[1.3] font-medium truncate',
              aktif
                ? 'text-tv-on-fill'
                : selesai
                  ? 'text-tv-past'
                  : 'text-tv-muted',
            )}
          >
            {meta}
          </p>
        )}
      </div>
    </li>
  )
}

export function LayarYoutubePlaylist({
  snapshot,
  siaran,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  dukaTicker = null,
  basi,
  sebagaiPratinjau = false,
  t,
  items,
  online,
}: LayarYoutubeProps & { items: ItemVideo[]; online: boolean }) {
  const { refHost, indeks, posisi, durasi, durasiItem, status, suaraDiblokir } =
    usePemutarYoutube({
      siaranId: siaran.id,
      items,
      langsung: siaran.isSiaranLangsung,
      aktif: online,
    })

  const info = hitungInfoWaktuYoutube({
    snapshot,
    siaran,
    hariIni,
    besok,
    keadaan,
    nowMs,
    ramadan,
  })

  const jumlah = items.length
  const indeksAktif = Math.min(indeks, jumlah - 1)
  const itemAktif = items[indeksAktif]
  const judulAktif = itemAktif?.judul || siaran.judul
  const { mulai, akhir } = jendelaPlaylist(jumlah, indeksAktif, BARIS_TAMPIL)
  const tampilFallback = !online || status === 'gagal'
  const persen = durasi > 0 ? Math.min(100, (posisi / durasi) * 100) : 0
  const subjudul = [siaran.pemateri, `bagian ${indeksAktif + 1} dari ${jumlah}`]
    .filter(Boolean)
    .join(' · ')
  const kunciVideo = `${indeksAktif}:${itemAktif?.videoId ?? ''}`
  const [overlaySembunyiUntuk, setOverlaySembunyiUntuk] = useState<
    string | null
  >(null)
  const tampilOverlayJudul =
    !tampilFallback && overlaySembunyiUntuk !== kunciVideo

  useEffect(() => {
    if (tampilFallback) return
    const timer = window.setTimeout(() => {
      setOverlaySembunyiUntuk(kunciVideo)
    }, DURASI_OVERLAY_JUDUL_YOUTUBE_MS)
    return () => window.clearTimeout(timer)
  }, [kunciVideo, tampilFallback])

  const punyaTicker =
    Boolean(dukaTicker?.trim()) || snapshot.pengaturan.runningText.trim() !== ''
  const TagJudul = sebagaiPratinjau ? 'p' : 'h1'

  return (
    <div
      data-testid="layar-youtube"
      data-tata="playlist"
      className="relative h-full box-border pt-11 px-14 pb-13 flex flex-col gap-6.5"
    >
      <header className="flex justify-between items-baseline gap-8 shrink-0">
        <TagJudul className="m-0 min-w-0 text-[34px] leading-[1.2] font-bold whitespace-nowrap overflow-hidden text-ellipsis">
          {snapshot.masjid.nama}
        </TagJudul>
        <p className="m-0 shrink-0 text-[26px] leading-[1.2] font-semibold">
          {formatTanggalPanjang(hariIni.tanggal)}
          {info.hijri !== '' && (
            <span className="text-tv-accent"> · {info.hijri}</span>
          )}
        </p>
      </header>

      <main className="flex gap-10 h-162 shrink-0">
        <div className="relative w-288 h-162 shrink-0 rounded-[18px] overflow-hidden bg-neutral-950 shadow-[0_24px_60px_rgba(0,0,0,0.4),0_0_0_1px_var(--tv-border)]">
          <div
            ref={refHost}
            data-testid="pemain-youtube"
            className={cn('absolute inset-0', tampilFallback && 'invisible')}
          />

          {tampilFallback && (
            <div
              data-testid="youtube-offline-fallback"
              className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 p-12 text-center"
            >
              <p className="m-0 text-[34px] font-bold text-white">
                {online
                  ? 'Video YouTube belum bisa diputar'
                  : 'Video YouTube memerlukan koneksi internet'}
              </p>
              <p className="m-0 text-2xl text-white/72">{siaran.judul}</p>
            </div>
          )}

          <span
            data-testid="badge-playlist"
            className="absolute left-7 top-6.5 z-2 pointer-events-none inline-flex items-center gap-3 py-2.5 px-4 rounded-[10px] bg-black/65 text-xl leading-normal font-extrabold tracking-[0.12em] text-white backdrop-blur-[2px]"
          >
            <svg
              width="24"
              height="22"
              viewBox="0 0 24 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M2 3h14M2 10h14M2 17h8" />
              <path
                d="M15 14.5v6.5l6-3.25z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <span>
              PLAYLIST · {indeksAktif + 1} / {jumlah}
            </span>
            {!tampilFallback && durasi > 0 && (
              <>
                <span aria-hidden="true" className="text-white/45">
                  •
                </span>
                <span className="font-semibold tracking-normal text-white/92 tabular-nums">
                  {formatDurasi(posisi)} / {formatDurasi(durasi)}
                </span>
              </>
            )}
          </span>

          {suaraDiblokir && !tampilFallback && (
            <span
              data-testid="label-suara-diblokir"
              className="absolute right-7 top-6.5 z-2 pointer-events-none py-2 px-3.5 rounded-[10px] bg-black/65 text-lg font-semibold text-white/85"
            >
              Suara diblokir browser TV · Tekan OK di remote untuk mengaktifkan
            </span>
          )}

          {!tampilFallback && (
            <>
              <div
                data-testid="overlay-judul-video"
                data-tampil={tampilOverlayJudul ? 'true' : 'false'}
                aria-hidden={!tampilOverlayJudul}
                className={cn(
                  'absolute inset-x-0 bottom-0 z-1 pointer-events-none box-border pt-20 px-9 pb-7 bg-linear-to-b from-transparent to-black/78 to-65% text-white transition-all duration-700 ease-out',
                  tampilOverlayJudul
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-2',
                )}
              >
                <p
                  data-testid="judul-video-aktif"
                  className="m-0 text-[34px] leading-[1.2] font-bold truncate"
                >
                  {judulAktif}
                </p>
                <p className="mt-1 mb-0 text-[22px] leading-[1.3] text-white/85 truncate">
                  {subjudul}
                </p>
              </div>

              {durasi > 0 && (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 z-2 pointer-events-none h-1 bg-white/22"
                >
                  <div
                    data-testid="progres-video"
                    className="h-full bg-tv-fill transition-[width] duration-500 ease-linear"
                    style={{ width: `${persen}%` }}
                  />
                </div>
              )}
            </>
          )}
        </div>

        <aside
          aria-label="Jam dan daftar putar"
          className="flex-1 min-w-0 flex flex-col gap-6"
        >
          <div className="shrink-0">
            <p className="m-0 flex items-baseline gap-2.5 leading-[0.9]">
              <span className="text-[104px] font-extrabold tracking-[-0.04em] text-tv-clock">
                {info.jam}
              </span>
              <span className="text-[40px] font-semibold text-tv-muted">
                {info.detik}
              </span>
            </p>
            <p className="mt-3.5 mb-0 flex justify-between items-baseline gap-4">
              <span className="text-[26px] font-medium text-tv-muted">
                {info.labelTarget}
              </span>
              <span className="text-[52px] leading-[1.05] font-extrabold tracking-[-0.03em] text-tv-accent">
                {info.hitungMundur}
              </span>
            </p>
            <div className="mt-3.5">
              <BilahProgres
                progres={info.progres}
                t={t}
                width="100%"
                height={10}
              />
            </div>
          </div>

          <section
            aria-label="Daftar putar"
            data-testid="kartu-playlist"
            className="flex-1 min-h-0 box-border p-4.5 rounded-[20px] bg-tv-panel border border-tv-border flex flex-col overflow-hidden"
          >
            <div className="mx-3 mb-3 flex justify-between items-baseline gap-4">
              <h2 className="m-0 text-[22px] leading-[1.3] font-bold tracking-[0.12em] uppercase text-tv-accent truncate">
                {siaran.judul}
              </h2>
              <p className="m-0 shrink-0 text-xl leading-[1.3] font-semibold text-tv-muted whitespace-nowrap">
                {jumlah} video
                {info.selesaiJam !== '' && ` · sampai ${info.selesaiJam}`}
              </p>
            </div>
            <ol className="m-0 p-0 list-none flex flex-col gap-0.5">
              {items.slice(mulai, akhir).map((it, k) => {
                const i = mulai + k
                const status = statusItem(i, indeksAktif, jumlah)
                const durasiBaris =
                  i === indeksAktif && durasi > 0
                    ? durasi
                    : durasiItem[it.videoId]
                return (
                  <BarisPlaylist
                    key={`${i}-${it.videoId}`}
                    nomor={i + 1}
                    judul={it.judul || `Video ${i + 1}`}
                    videoId={it.videoId}
                    status={status}
                    sedangPutar={!tampilFallback && status === 'aktif'}
                    meta={teksMetaItem(status, durasiBaris, siaran.pemateri)}
                  />
                )
              })}
            </ol>
          </section>
        </aside>
      </main>

      <section
        aria-label="Jadwal salat hari ini"
        className={cn(
          'grid gap-4 shrink-0',
          info.daftarJadwal.length === 7 ? 'grid-cols-7' : 'grid-cols-6',
        )}
      >
        {info.daftarJadwal.map((item) => (
          <div
            key={item.waktu}
            data-testid={`sel-jadwal-${item.waktu}`}
            data-lewat={item.isPast ? 'true' : undefined}
            className={cn(
              'box-border py-4 px-6 rounded-[18px] border',
              item.isNext
                ? 'bg-tv-fill border-transparent shadow-[0_14px_36px_rgba(0,0,0,0.28)]'
                : 'bg-tv-cell border-tv-border',
            )}
          >
            <p
              className={cn(
                'm-0 text-2xl leading-[1.3] font-semibold',
                item.isNext
                  ? 'text-tv-on-fill'
                  : item.isPast
                    ? 'text-tv-past'
                    : 'text-tv-muted',
              )}
            >
              {item.nama}
            </p>
            <p
              className={cn(
                'mt-1 mb-0 text-[56px] leading-none font-extrabold tracking-[-0.035em]',
                item.isNext
                  ? 'text-tv-on-fill'
                  : item.isPast
                    ? 'text-tv-past'
                    : 'text-tv-text',
              )}
            >
              {item.jam}
            </p>
          </div>
        ))}
      </section>

      {punyaTicker ? (
        <Ticker
          runningText={snapshot.pengaturan.runningText}
          dukaTicker={dukaTicker}
          kecepatan={snapshot.pengaturan.kecepatanTicker}
          basi={basi}
          t={t}
        />
      ) : (
        basi && (
          <div className="flex justify-end">
            <StatusSinkron basi={basi} />
          </div>
        )
      )}
    </div>
  )
}
