'use client'

import { useState } from 'react'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { temaAtauBawaan } from '#/lib/tv/tema'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import { LayarIqamah } from './LayarIqamah'
import { LayarNormal } from './LayarNormal'
import { LayarRedup } from './LayarRedup'
import { Menghubungkan } from './Menghubungkan'
import { TvKanvas } from './TvKanvas'

export type LayarTvProps = {
  snapshot: TvSnapshot
  nowMs: number
  basi: { sejak: string } | null
}

export function LayarTv({ snapshot, nowMs, basi }: LayarTvProps) {
  const t = temaAtauBawaan(snapshot.masjid.tema)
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

  const [jenisSebelumnya, setJenisSebelumnya] = useState<
    KeadaanTv['jenis'] | null
  >(() => keadaan?.jenis ?? null)
  const [pakaiTransisi, setPakaiTransisi] = useState(false)

  if (keadaan && jenisSebelumnya === null) {
    setJenisSebelumnya(keadaan.jenis)
  } else if (
    keadaan &&
    jenisSebelumnya !== null &&
    keadaan.jenis !== jenisSebelumnya
  ) {
    setJenisSebelumnya(keadaan.jenis)
    setPakaiTransisi(true)
  }

  if (!hariIni || !besok || !keadaan) {
    return (
      <TvKanvas bg={t.bg} color={t.text} nowMs={nowMs}>
        <Menghubungkan />
      </TvKanvas>
    )
  }

  return (
    <TvKanvas bg={t.bg} color={t.text} nowMs={nowMs}>
      <div
        key={keadaan.jenis}
        className={pakaiTransisi ? 'tv-layar-transisi' : undefined}
        style={{ height: '100%', width: '100%' }}
      >
        {keadaan.jenis === 'normal' || keadaan.jenis === 'menjelang' ? (
          <LayarNormal
            snapshot={snapshot}
            hariIni={hariIni}
            besok={besok}
            keadaan={keadaan}
            nowMs={nowMs}
            ramadan={ramadanAktif}
            basi={basi}
            t={t}
          />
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
