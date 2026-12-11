'use client'

import { useSyncExternalStore } from 'react'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import { usePemutarYoutube } from '#/hooks/tv/usePemutarYoutube'
import { ambilItemVideo, type ItemVideo } from '#/lib/tv/playlist'
import type { TvSiaranItem, TvSnapshot } from '#/lib/tv/snapshot'
import type { TokenTema } from '#/lib/tv/tema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { BilahProgres } from './BilahProgres'
import { hitungInfoWaktuYoutube } from './info-waktu'
import { LayarYoutubePlaylist } from './LayarYoutubePlaylist'
import { StatusSinkron } from './StatusSinkron'
import { Ticker } from './Ticker'
import { cn } from '#/lib/utils'

export type LayarYoutubeProps = {
  snapshot: TvSnapshot
  siaran: TvSiaranItem
  hariIni: JadwalHari
  besok: JadwalHari
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>
  nowMs: number
  ramadan: boolean
  dukaTicker?: string | null
  basi: { sejak: string } | null
  t: TokenTema
  sebagaiPratinjau?: boolean
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

const getOnline = () =>
  typeof navigator === 'undefined' ? true : navigator.onLine
const getOnlineServer = () => true

export function LayarYoutube(props: LayarYoutubeProps) {
  const online = useSyncExternalStore(
    subscribeOnline,
    getOnline,
    getOnlineServer,
  )
  const items = ambilItemVideo(props.siaran)

  // Dua video atau lebih memakai tata letak playlist. Keduanya diputar lewat
  // pemain IFrame API yang sama (lanjut setelah salat, label suara diblokir).
  if (items.length >= 2) {
    return (
      <LayarYoutubePlaylist
        key={`${props.siaran.id}:${items.map((it) => it.videoId).join(',')}`}
        {...props}
        items={items}
        online={online}
      />
    )
  }
  return <LayarYoutubeTunggal {...props} items={items} online={online} />
}

function LayarYoutubeTunggal({
  snapshot,
  siaran,
  hariIni,
  besok,
  keadaan,
  nowMs,
  ramadan,
  dukaTicker = null,
  basi,
  t,
  sebagaiPratinjau = false,
  items,
  online,
}: LayarYoutubeProps & { items: ItemVideo[]; online: boolean }) {
  const { refHost, status, suaraDiblokir } = usePemutarYoutube({
    siaranId: siaran.id,
    items,
    langsung: siaran.isSiaranLangsung,
    aktif: online,
  })
  const tampilFallback = !online || status === 'gagal' || items.length === 0
  const {
    jam,
    detik,
    hijri,
    labelTarget,
    hitungMundur,
    progres,
    daftarJadwal,
    selesaiJam,
  } = hitungInfoWaktuYoutube({
    snapshot,
    siaran,
    hariIni,
    besok,
    keadaan,
    nowMs,
    ramadan,
  })

  const punyaTicker =
    Boolean(dukaTicker?.trim()) || snapshot.pengaturan.runningText.trim() !== ''

  const TagJudul = sebagaiPratinjau ? 'p' : 'h1'

  return (
    <div
      data-testid="layar-youtube"
      className="relative h-full box-border py-8 px-12 flex flex-col gap-4.5"
    >
      <header className="flex justify-between items-center gap-8 shrink-0">
        <TagJudul className="m-0 text-4xl leading-[1.15] font-bold tracking-[-0.01em] whitespace-nowrap overflow-hidden text-ellipsis min-w-0">
          {snapshot.masjid.nama}
        </TagJudul>
        <div className="flex items-baseline gap-5 shrink-0">
          <span className="text-[28px] font-semibold">
            {formatTanggalPanjang(hariIni.tanggal)}
          </span>
          {hijri !== '' && (
            <span className="text-2xl font-semibold text-tv-accent">
              {hijri}
            </span>
          )}
        </div>
      </header>

      <main className="flex-1 min-h-0 flex gap-9 items-stretch">
        <div className="w-7xl shrink-0 flex flex-col gap-3">
          <div className="relative w-7xl h-180 shrink-0 rounded-[20px] overflow-hidden bg-[#080A08] border border-tv-border">
            <span className="absolute top-4.5 left-4.5 z-2 pointer-events-none inline-flex items-center gap-2 py-2 px-3.5 rounded-full bg-black/85 text-white text-[15px] font-extrabold tracking-widest">
              <span
                aria-hidden="true"
                className={cn(
                  'size-2.5 rounded-full',
                  siaran.isSiaranLangsung ? 'bg-red-500' : 'bg-white/75',
                )}
              />
              {siaran.isSiaranLangsung ? 'SIARAN LANGSUNG' : 'REKAMAN'}
            </span>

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

            {suaraDiblokir && !tampilFallback && (
              <span
                data-testid="label-suara-diblokir"
                className="absolute top-4.5 right-4.5 z-2 pointer-events-none rounded-full bg-black/85 py-2 px-3.5 text-[15px] font-semibold text-white/85"
              >
                Suara diblokir browser TV · Tekan OK di remote untuk
                mengaktifkan
              </span>
            )}
          </div>

          <div className="flex justify-between items-start gap-6 pt-1 px-1 pb-0">
            <div className="min-w-0">
              <p className="m-0 text-[32px] leading-[1.2] font-bold text-tv-text whitespace-nowrap overflow-hidden text-ellipsis">
                {siaran.judul}
              </p>
              {siaran.pemateri && (
                <p className="mt-1 mx-0 mb-0 text-[22px] font-medium text-tv-muted">
                  {siaran.pemateri}
                </p>
              )}
            </div>
          </div>
        </div>

        <aside
          aria-label="Jam dan jadwal salat"
          className="flex-1 min-w-0 flex flex-col justify-start gap-7 py-0 px-2"
        >
          <div className="flex flex-col gap-2.5">
            <p className="m-0 flex items-baseline gap-2 leading-[0.9]">
              <span className="text-[112px] font-extrabold tracking-[-0.04em] text-tv-clock">
                {jam}
              </span>
              <span className="text-[38px] font-semibold text-tv-muted">
                {detik}
              </span>
            </p>
            <p className="mt-1.5 mx-0 mb-0 text-[26px] font-medium text-tv-muted">
              {labelTarget}
            </p>
            <p className="m-0 text-[64px] leading-[1.02] font-extrabold tracking-[-0.03em] text-tv-accent">
              {hitungMundur}
            </p>
            <div className="mt-1.5">
              <BilahProgres progres={progres} t={t} width="100%" height={10} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {daftarJadwal.map((item) => (
              <div
                key={item.waktu}
                data-testid={`sel-jadwal-${item.waktu}`}
                data-lewat={item.isPast ? 'true' : undefined}
                className={cn(
                  'flex justify-between items-center gap-3 py-3 px-4 rounded-[14px]',
                  item.isNext ? 'bg-tv-fill' : 'bg-transparent',
                  item.isNext
                    ? `text-tv-on-fill`
                    : `${item.isPast ? `text-tv-past` : `text-tv-muted`}`,
                )}
              >
                <span className="text-[22px] font-semibold">{item.nama}</span>
                <span
                  className={cn(
                    'text-[32px] leading-[1.1] font-extrabold tracking-[-0.02em]',
                    item.isNext
                      ? `text-tv-on-fill`
                      : `${item.isPast ? `text-tv-past` : `text-tv-text`}`,
                  )}
                >
                  {item.jam}
                </span>
              </div>
            ))}
          </div>
          {selesaiJam && (
            <p className="m-0 text-right text-[22px] font-semibold text-tv-muted">
              Diputar sampai {selesaiJam}
            </p>
          )}
        </aside>
      </main>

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
