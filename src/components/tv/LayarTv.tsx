'use client'

import { useEffect, useState } from 'react'
import { useSuaraTv } from '#/hooks/tv/useSuaraTv'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import { hitungTampilanNormal } from '#/lib/tv/siklus'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { temaAtauBawaan } from '#/lib/tv/tema'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import { LayarDarurat } from './LayarDarurat'
import { LayarDuka } from './LayarDuka'
import { LayarIqamah } from './LayarIqamah'
import { LayarNormal } from './LayarNormal'
import { LayarRedup } from './LayarRedup'
import { LayarYoutube } from './LayarYoutube'
import { Menghubungkan } from './Menghubungkan'
import { PosterSorotan } from './PosterSorotan'
import { TvKanvas } from './TvKanvas'

export type LayarTvProps = {
  snapshot: TvSnapshot
  nowMs: number
  basi: { sejak: string } | null
  sebagaiPratinjau?: boolean
}

export function LayarTv({
  snapshot,
  nowMs,
  basi,
  sebagaiPratinjau = false,
}: LayarTvProps) {
  const t = temaAtauBawaan(snapshot.masjid.tema)
  const isFotoTema = snapshot.masjid.tema === 'foto'
  const fotoLatarUrl = snapshot.masjid.fotoLatarUrl ?? null
  const zona = snapshot.masjid.zonaWaktu
  const hariIniTanggal = tanggalDiZona(nowMs, zona)
  const kemarinTanggal = tambahHari(hariIniTanggal, -1)
  const besokTanggal = tambahHari(hariIniTanggal, 1)

  const hariIni = snapshot.jadwal.find((j) => j.tanggal === hariIniTanggal)
  const besok = snapshot.jadwal.find((j) => j.tanggal === besokTanggal)
  const kemarin = snapshot.jadwal.find((j) => j.tanggal === kemarinTanggal)

  const ramadanAktif =
    snapshot.ramadan !== null &&
    hariIniTanggal >= snapshot.ramadan.mulai &&
    hariIniTanggal <= snapshot.ramadan.selesai

  const keadaan =
    hariIni && besok
      ? hitungKeadaan({
          nowMs,
          kemarin,
          hariIni,
          besok,
          zona,
          iqamahMenit: snapshot.pengaturan.iqamahMenit,
          durasiSalatMenit: snapshot.pengaturan.durasiSalatMenit,
          durasiJumatMenit: snapshot.pengaturan.durasiJumatMenit,
          ramadan: ramadanAktif,
        })
      : null

  const tampilan =
    keadaan && (keadaan.jenis === 'normal' || keadaan.jenis === 'menjelang')
      ? hitungTampilanNormal(snapshot, keadaan, nowMs)
      : null

  const {
    perluAktifkan,
    aktifkanSuara,
    statusMurottal,
    murottalBisu,
    togglePlayPauseMurottal,
    toggleBisuMurottal,
  } = useSuaraTv({
    snapshot,
    keadaan,
    tampilan,
    nowMs,
    disabled: sebagaiPratinjau,
  })

  const isMurottalAktif =
    !sebagaiPratinjau &&
    Boolean(
      tampilan?.mode === 'murottal' ||
        (tampilan?.mode === 'posterSorotan' && tampilan.murottalAktif),
    )

  useEffect(() => {
    if (sebagaiPratinjau) return
    if (!perluAktifkan && !isMurottalAktif) return

    const tanganiTombol = (e: KeyboardEvent) => {
      if (perluAktifkan) {
        if (
          e.key === 'Enter' ||
          e.key === ' ' ||
          e.key === 'MediaPlayPause' ||
          e.key === 'MediaPlay' ||
          e.key === 'AudioPlay' ||
          e.key.startsWith('Arrow')
        ) {
          e.preventDefault()
          aktifkanSuara()
          return
        }
      }

      if (!isMurottalAktif) return

      if (
        e.key === 'MediaPlayPause' ||
        e.key === 'AudioPlay' ||
        e.key === 'MediaPlay' ||
        e.key === 'MediaPause' ||
        e.key === 'p' ||
        e.key === 'P'
      ) {
        e.preventDefault()
        togglePlayPauseMurottal()
        return
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'AudioVolumeMute') {
        e.preventDefault()
        toggleBisuMurottal()
        return
      }

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const tombolPutar = document.querySelector<HTMLButtonElement>(
          '[data-testid="tombol-murottal-putar"]',
        )
        const tombolBisu = document.querySelector<HTMLButtonElement>(
          '[data-testid="tombol-murottal-bisu"]',
        )
        if (!tombolPutar || !tombolBisu) return
        e.preventDefault()
        if (document.activeElement === tombolPutar && e.key === 'ArrowRight') {
          tombolBisu.focus()
        } else if (
          document.activeElement === tombolBisu &&
          e.key === 'ArrowLeft'
        ) {
          tombolPutar.focus()
        } else {
          tombolPutar.focus()
        }
        return
      }

      if (e.key === 'Enter' || e.key === ' ') {
        const aktif = document.activeElement
        const tombolToolbar =
          aktif instanceof HTMLElement &&
          Boolean(aktif.closest('[data-testid="murottal-toolbar"]'))
        if (!tombolToolbar) {
          e.preventDefault()
          togglePlayPauseMurottal()
        }
      }
    }
    window.addEventListener('keydown', tanganiTombol)
    return () => window.removeEventListener('keydown', tanganiTombol)
  }, [
    perluAktifkan,
    isMurottalAktif,
    sebagaiPratinjau,
    aktifkanSuara,
    togglePlayPauseMurottal,
    toggleBisuMurottal,
  ])

  const kunciLayar = keadaan
    ? tampilan
      ? `${keadaan.jenis}:${tampilan.mode}`
      : keadaan.jenis
    : null

  const [kunciSebelumnya, setKunciSebelumnya] = useState<string | null>(
    () => kunciLayar,
  )
  const [pakaiTransisi, setPakaiTransisi] = useState(false)

  if (kunciLayar !== null && kunciSebelumnya === null) {
    setKunciSebelumnya(kunciLayar)
  } else if (
    kunciLayar !== null &&
    kunciSebelumnya !== null &&
    kunciLayar !== kunciSebelumnya
  ) {
    setKunciSebelumnya(kunciLayar)
    setPakaiTransisi(true)
  }

  if (!hariIni || !besok || !keadaan) {
    return (
      <TvKanvas
        bg={t.bg}
        color={t.text}
        nowMs={nowMs}
        fotoLatarUrl={fotoLatarUrl}
        isFotoTema={isFotoTema}
      >
        <Menghubungkan />
      </TvKanvas>
    )
  }

  return (
    <TvKanvas
      bg={t.bg}
      color={t.text}
      nowMs={nowMs}
      fotoLatarUrl={fotoLatarUrl}
      isFotoTema={isFotoTema}
    >
      <div
        key={kunciLayar ?? undefined}
        className={pakaiTransisi ? 'tv-layar-transisi' : undefined}
        style={{ height: '100%', width: '100%' }}
      >
        {keadaan.jenis === 'normal' || keadaan.jenis === 'menjelang' ? (
          tampilan?.mode === 'darurat' ? (
            <LayarDarurat
              snapshot={snapshot}
              darurat={tampilan.darurat}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              basi={basi}
              t={t}
            />
          ) : tampilan?.mode === 'duka' ? (
            <LayarDuka
              snapshot={snapshot}
              duka={tampilan.duka}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              basi={basi}
              t={t}
            />
          ) : tampilan?.mode === 'posterSorotan' ? (
            <PosterSorotan
              snapshot={snapshot}
              poster={tampilan.poster}
              hariIni={hariIni}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              ramadan={ramadanAktif}
              basi={basi}
              t={t}
            />
          ) : tampilan?.mode === 'youtube' ? (
            <LayarYoutube
              snapshot={snapshot}
              siaran={tampilan.siaran}
              hariIni={hariIni}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              ramadan={ramadanAktif}
              dukaTicker={tampilan.dukaTicker}
              basi={basi}
              t={t}
              sebagaiPratinjau={sebagaiPratinjau}
            />
          ) : (
            <LayarNormal
              snapshot={snapshot}
              hariIni={hariIni}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              ramadan={ramadanAktif}
              basi={basi}
              t={t}
              slides={tampilan?.slides ?? []}
              slideIndex={tampilan?.slideIndex ?? 0}
              dukaTicker={tampilan?.dukaTicker ?? null}
              sebagaiPratinjau={sebagaiPratinjau}
              kontrolMurottal={
                isMurottalAktif
                  ? {
                      status: statusMurottal,
                      bisu: murottalBisu,
                      onTogglePutar: togglePlayPauseMurottal,
                      onToggleBisu: toggleBisuMurottal,
                    }
                  : undefined
              }
            />
          )
        ) : keadaan.jenis === 'iqamah' ? (
          <LayarIqamah
            snapshot={snapshot}
            keadaan={keadaan}
            nowMs={nowMs}
            basi={basi}
            t={t}
          />
        ) : (
          <LayarRedup
            snapshot={snapshot}
            keadaan={keadaan}
            nowMs={nowMs}
            basi={basi}
            t={t}
          />
        )}
      </div>
      {perluAktifkan && !sebagaiPratinjau && (
        <button
          type="button"
          data-testid="aktifkan-suara"
          onClick={aktifkanSuara}
          style={{
            position: 'absolute',
            right: 32,
            bottom: 24,
            zIndex: 20,
            padding: '12px 20px',
            borderRadius: 999,
            border: `1px solid ${t.border}`,
            background: t.fill,
            color: t.onFill,
            fontSize: 18,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
          }}
        >
          Tekan OK untuk mengaktifkan suara
        </button>
      )}
    </TvKanvas>
  )
}
