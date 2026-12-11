'use client'

import { useState } from 'react'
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
import { Menghubungkan } from './Menghubungkan'
import { PosterSorotan } from './PosterSorotan'
import { TvKanvas } from './TvKanvas'

export type LayarTvProps = {
  snapshot: TvSnapshot
  nowMs: number
  basi: { sejak: string } | null
}

export function LayarTv({ snapshot, nowMs, basi }: LayarTvProps) {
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
    </TvKanvas>
  )
}
