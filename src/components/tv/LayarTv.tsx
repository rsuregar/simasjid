'use client'

import { useEffect, useRef, useState } from 'react'

import { useKontrolMurottal } from '#/hooks/tv/useKontrolMurottal'
import { useSuaraTv } from '#/hooks/tv/useSuaraTv'
import { cn } from '#/lib/utils'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import { hitungTampilanNormal, siaranMurottalAktif } from '#/lib/tv/siklus'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { temaAtauBawaan } from '#/lib/tv/tema'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import { LayarDarurat } from './LayarDarurat'
import { LayarDuka } from './LayarDuka'
import { DonasiSorotan } from './DonasiSorotan'
import { KasSorotan } from './KasSorotan'
import { KontrolMurottal } from './KontrolMurottal'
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
    daftarMurottal,
    indeksPlaylist,
    ayatAktif,
    posisiMurottal,
    durasiMurottal,
    keSuratBerikutnya,
    keSuratSebelumnya,
    keSuratKe,
  } = useSuaraTv({
    snapshot,
    keadaan,
    tampilan,
    nowMs,
    disabled: sebagaiPratinjau,
  })

  const siaranMurottal = siaranMurottalAktif(tampilan)
  const isMurottalAktif = !sebagaiPratinjau && siaranMurottal !== null

  const kontrolMurottal = useKontrolMurottal({
    aktif: isMurottalAktif && daftarMurottal.length > 0,
    jumlah: daftarMurottal.length,
    indeksAktif: indeksPlaylist,
    perluAktifkan: perluAktifkan && !sebagaiPratinjau,
    aktifkanSuara,
    aksi: {
      putarJeda: togglePlayPauseMurottal,
      berikutnya: keSuratBerikutnya,
      sebelumnya: keSuratSebelumnya,
      bisu: toggleBisuMurottal,
      lompat: keSuratKe,
    },
  })

  // Terima perintah murottal dari shell Android TV SiMasjid (postMessage).
  useEffect(() => {
    if (sebagaiPratinjau) return
    function onPesan(e: MessageEvent) {
      const data = e.data as {
        sumber?: string
        perintah?: { jenis?: string; payload?: Record<string, unknown> }
      } | null
      if (!data || data.sumber !== 'simasjid-tv-shell' || !data.perintah) return
      const { jenis, payload } = data.perintah
      if (jenis === 'putar_jeda') togglePlayPauseMurottal()
      else if (jenis === 'berikutnya') keSuratBerikutnya()
      else if (jenis === 'sebelumnya') keSuratSebelumnya()
      else if (jenis === 'bisu') toggleBisuMurottal()
      else if (
        jenis === 'lompat_surat' &&
        typeof payload?.indeks === 'number'
      ) {
        keSuratKe(payload.indeks)
      }
    }
    window.addEventListener('message', onPesan)
    return () => window.removeEventListener('message', onPesan)
  }, [
    sebagaiPratinjau,
    togglePlayPauseMurottal,
    keSuratBerikutnya,
    keSuratSebelumnya,
    toggleBisuMurottal,
    keSuratKe,
  ])

  const suratAktif = isMurottalAktif
    ? (daftarMurottal[indeksPlaylist] ?? daftarMurottal[0] ?? null)
    : null
  const telemetriRef = useRef<{ kunci: string; dikirimPada: number }>({
    kunci: '',
    dikirimPada: 0,
  })

  // Laporkan status layar & murottal ke shell Android TV (postMessage dua arah).
  useEffect(() => {
    if (sebagaiPratinjau) return
    if (typeof window === 'undefined' || window.parent === window) return
    const modeEfektif =
      keadaan?.jenis === 'normal' && tampilan && tampilan.mode !== 'normal'
        ? tampilan.mode
        : (keadaan?.jenis ?? 'normal')
    const statusPayload = {
      modeLayar: modeEfektif,
      statusMurottal: isMurottalAktif ? statusMurottal : ('berhenti' as const),
      suratNomor: suratAktif?.suratNomor ?? null,
      suratNama: suratAktif?.suratNama ?? suratAktif?.judul ?? null,
      ayatNomor: isMurottalAktif ? (ayatAktif?.nomorAyat ?? null) : null,
      ayatTotal: isMurottalAktif ? (ayatAktif?.jumlahAyat ?? null) : null,
      qariNama: siaranMurottal?.qariNama || siaranMurottal?.qari || null,
      indeksPlaylist: isMurottalAktif ? indeksPlaylist : 0,
      jumlahPlaylist: isMurottalAktif ? daftarMurottal.length : 0,
      posisiDetik: isMurottalAktif ? Math.floor(posisiMurottal) : 0,
      durasiDetik: isMurottalAktif ? Math.floor(durasiMurottal) : 0,
      bisu: murottalBisu,
    }
    const kunciInti = [
      statusPayload.modeLayar,
      statusPayload.statusMurottal,
      statusPayload.suratNomor ?? '',
      statusPayload.ayatNomor ?? '',
      statusPayload.indeksPlaylist,
      statusPayload.jumlahPlaylist,
      statusPayload.bisu ? 1 : 0,
    ].join('|')
    const sekarang = Date.now()
    const posisiBerubah =
      isMurottalAktif &&
      statusPayload.statusMurottal === 'memutar' &&
      sekarang - telemetriRef.current.dikirimPada >= 5_000
    if (kunciInti === telemetriRef.current.kunci && !posisiBerubah) return
    telemetriRef.current = { kunci: kunciInti, dikirimPada: sekarang }
    try {
      window.parent.postMessage(
        { sumber: 'simasjid-tv-layar', status: statusPayload },
        '*',
      )
    } catch {
      // Abaikan bila parent tidak menerima postMessage
    }
  }, [
    sebagaiPratinjau,
    keadaan?.jenis,
    tampilan,
    isMurottalAktif,
    statusMurottal,
    suratAktif?.suratNomor,
    suratAktif?.suratNama,
    suratAktif?.judul,
    ayatAktif?.nomorAyat,
    ayatAktif?.jumlahAyat,
    siaranMurottal?.qariNama,
    siaranMurottal?.qari,
    indeksPlaylist,
    daftarMurottal.length,
    posisiMurottal,
    durasiMurottal,
    murottalBisu,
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
        tema={t}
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
      tema={t}
      nowMs={nowMs}
      fotoLatarUrl={fotoLatarUrl}
      isFotoTema={isFotoTema}
    >
      <div
        key={kunciLayar ?? undefined}
        className={cn('h-full w-full', pakaiTransisi && 'tv-layar-transisi')}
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
              progresSorotan={tampilan.progresSorotan}
              indeksSorotan={tampilan.indeksSorotan}
              totalSorotan={tampilan.totalSorotan}
            />
          ) : tampilan?.mode === 'kasSorotan' ? (
            <KasSorotan
              snapshot={snapshot}
              kas={tampilan.kas}
              hariIni={hariIni}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              ramadan={ramadanAktif}
              basi={basi}
              t={t}
              progresSorotan={tampilan.progresSorotan}
              indeksSorotan={tampilan.indeksSorotan}
              totalSorotan={tampilan.totalSorotan}
            />
          ) : tampilan?.mode === 'donasiSorotan' ? (
            <DonasiSorotan
              snapshot={snapshot}
              donasi={tampilan.donasi}
              hariIni={hariIni}
              besok={besok}
              keadaan={keadaan}
              nowMs={nowMs}
              ramadan={ramadanAktif}
              basi={basi}
              t={t}
              progresSorotan={tampilan.progresSorotan}
              indeksSorotan={tampilan.indeksSorotan}
              totalSorotan={tampilan.totalSorotan}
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
              murottal={
                isMurottalAktif
                  ? {
                      status: statusMurottal,
                      bisu: murottalBisu,
                      daftar: daftarMurottal,
                      indeks: indeksPlaylist,
                      ayatAktif,
                      tampilkanTerjemahan: Boolean(
                        snapshot.pengaturan.tampilkanTerjemahanMurottal,
                      ),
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
          className="absolute right-8 bottom-6 z-20 py-3 px-5 rounded-full bg-tv-fill text-tv-on-fill text-lg font-bold cursor-pointer [box-shadow:0_10px_30px_rgba(0,0,0,0.35)] border border-tv-border"
        >
          Tekan OK untuk mengaktifkan suara
        </button>
      )}
      {isMurottalAktif && (
        <KontrolMurottal
          keadaan={kontrolMurottal.keadaan}
          daftar={daftarMurottal}
          indeks={indeksPlaylist}
          qari={siaranMurottal?.qariNama || siaranMurottal?.qari || null}
          status={statusMurottal}
          bisu={murottalBisu}
          ayatAktif={ayatAktif}
          posisi={posisiMurottal}
          durasi={durasiMurottal}
          onTombol={kontrolMurottal.tekan}
          onPilih={kontrolMurottal.pilihSurat}
        />
      )}
    </TvKanvas>
  )
}
