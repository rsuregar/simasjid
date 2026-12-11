import { NAMA_TEMA } from './tema'
import type { NamaTema } from './tema'
import { and, asc, desc, eq, gt, gte, isNull, lte, or } from 'drizzle-orm'
import { agendaDalam7Hari } from '#/lib/admin/aksi-m2'
import { apakahTanggalJumat } from '#/lib/admin/skema-m2'
import type { Db } from '#/lib/db/types'
import {
  agenda,
  jadwalSalat,
  pengumuman,
  petugasJumat,
  ramadan,
  tayangan,
} from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { IqamahMenit, JadwalHari } from '#/lib/jadwal/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export { NAMA_TEMA }
export type { NamaTema }

/** Hari ini + 35 hari. */
export const HARI_SNAPSHOT = 36

export type TvPetugasJumat = {
  tanggal: string
  khatib: string
  imam: string
  muadzin: string | null
  tema: string | null
}

export type TvAgendaItem = {
  id: number
  judul: string
  mulai: string
  selesai: string | null
  pemateri: string | null
  tempat: string | null
}

export type TvTayanganItem = {
  id: number
  jenis: 'teks' | 'poster' | 'ayat' | 'doa'
  judul: string
  isi: string | null
  gambarUrl: string | null
  lebar: number | null
  tinggi: number | null
  sorot: boolean
  teksArab: string | null
  terjemahan: string | null
  rujukan: string | null
  mulaiTanggal: string
  selesaiTanggal: string | null
}

export type TvQris = {
  url: string
  penerima: string
  ajakan: string | null
}

export type TvPengumumanDarurat = {
  id: number
  judul: string
  isi: string
  mulai: string
  selesai: string
}

export type TvPengumumanDuka = {
  namaAlmarhum: string
  keteranganDuka: string | null
  isi: string
  mulai: string
  selesai: string
}

export type TvSnapshot = {
  versi: 1
  generatedAt: string
  masjid: {
    nama: string
    alamat: string
    lat: number
    lng: number
    zonaWaktu: ZonaWaktu
    koreksiHijriah: number
    tema: NamaTema
    fotoLatarUrl?: string | null
  }
  pengaturan: {
    iqamahMenit: IqamahMenit
    durasiSalatMenit: number
    durasiJumatMenit: number
    runningText: string
  }
  jadwal: JadwalHari[]
  ramadan: { mulai: string; selesai: string; perkiraan: boolean } | null
  petugasJumat?: TvPetugasJumat | null
  agenda?: TvAgendaItem[]
  tayangan?: TvTayanganItem[]
  qris?: TvQris | null
  pengumuman?: {
    darurat: TvPengumumanDarurat | null
    duka: TvPengumumanDuka | null
  }
}

const jadiTema = (v: string): NamaTema =>
  (NAMA_TEMA as readonly string[]).includes(v) ? (v as NamaTema) : 'zaitun'

/**
 * Tidak menulis ke DB. `generatedAt` deterministik (waktu data terbaru), bukan
 * jam sekarang, supaya ETag stabil selama data tidak berubah.
 */
export async function buatSnapshot(
  db: Db,
  nowMs: number,
): Promise<TvSnapshot | null> {
  const m = await bacaMasjid(db)
  if (!m) return null
  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const akhir = tambahHari(hariIni, HARI_SNAPSHOT - 1)

  const baris = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(gte(jadwalSalat.tanggal, hariIni), lte(jadwalSalat.tanggal, akhir)),
    )
  const ada = new Map(baris.map((b) => [b.tanggal, b]))

  const jadwal: JadwalHari[] = Array.from({ length: HARI_SNAPSHOT }, (_, i) => {
    const tanggal = tambahHari(hariIni, i)
    const b = ada.get(tanggal)
    const mentah: JadwalHari = b
      ? {
          tanggal,
          imsak: b.imsak,
          subuh: b.subuh,
          terbit: b.terbit,
          dhuha: b.dhuha,
          dzuhur: b.dzuhur,
          ashar: b.ashar,
          maghrib: b.maghrib,
          isya: b.isya,
          sumber: b.sumber as JadwalHari['sumber'],
        }
      : hitungJadwal(tanggal, m.lat, m.lng, zona)
    return terapkanKoreksi(mentah, m.koreksiMenit)
  })

  const periode = await db
    .select()
    .from(ramadan)
    .where(and(gte(ramadan.selesai, hariIni), lte(ramadan.mulai, akhir)))
    .orderBy(asc(ramadan.mulai))
    .limit(1)
  const r = periode.at(0)

  let jumatTanggal: string | null = null
  for (let i = 0; i < 7; i++) {
    const t = tambahHari(hariIni, i)
    if (apakahTanggalJumat(t)) {
      jumatTanggal = t
      break
    }
  }

  const petugasJumatRow = jumatTanggal
    ? (
        await db
          .select()
          .from(petugasJumat)
          .where(eq(petugasJumat.tanggal, jumatTanggal))
          .limit(1)
      ).at(0) ?? null
    : null

  const agendaRows = await db
    .select()
    .from(agenda)
    .where(and(isNull(agenda.dihapusPada), eq(agenda.tayangDiTv, true)))

  const agendaItems: TvAgendaItem[] = agendaDalam7Hari(
    agendaRows,
    hariIni,
    zona,
    nowMs,
  ).map((a) => ({
    id: a.id,
    judul: a.judul,
    mulai: a.mulai.toISOString(),
    selesai: a.selesai ? a.selesai.toISOString() : null,
    pemateri: a.pemateri,
    tempat: a.tempat,
  }))

  const tayanganRows = await db
    .select()
    .from(tayangan)
    .where(
      and(
        isNull(tayangan.dihapusPada),
        eq(tayangan.aktif, true),
        lte(tayangan.mulaiTanggal, hariIni),
        or(
          isNull(tayangan.selesaiTanggal),
          gte(tayangan.selesaiTanggal, hariIni),
        ),
      ),
    )
    .orderBy(asc(tayangan.urutan), asc(tayangan.id))

  const tayanganItems: TvTayanganItem[] = tayanganRows.map((t) => ({
    id: t.id,
    jenis: t.jenis as TvTayanganItem['jenis'],
    judul: t.judul,
    isi: t.isi,
    gambarUrl: t.gambarUrl,
    lebar: t.lebar,
    tinggi: t.tinggi,
    sorot: t.sorot,
    teksArab: t.teksArab,
    terjemahan: t.terjemahan,
    rujukan: t.rujukan,
    mulaiTanggal: t.mulaiTanggal,
    selesaiTanggal: t.selesaiTanggal,
  }))

  const qrisAktif: TvQris | null =
    m.qrisTampil && m.qrisUrl && m.qrisPenerima
      ? {
          url: m.qrisUrl,
          penerima: m.qrisPenerima,
          ajakan: m.qrisAjakan ?? null,
        }
      : null

  const nowDate = new Date(nowMs)
  const pengumumanRows = await db
    .select()
    .from(pengumuman)
    .where(
      and(
        isNull(pengumuman.dihentikanPada),
        lte(pengumuman.mulai, nowDate),
        gt(pengumuman.selesai, nowDate),
      ),
    )
    .orderBy(desc(pengumuman.mulai), desc(pengumuman.id))

  const daruratRow = pengumumanRows.find((p) => p.jenis === 'darurat') ?? null
  const dukaRow = pengumumanRows.find((p) => p.jenis === 'duka') ?? null

  const waktuData = [
    m.dibuatPada,
    m.sinkronBerhasilPada,
    m.qrisDiperbaruiPada,
    r?.diambilPada,
    petugasJumatRow?.diperbaruiPada,
    ...baris.map((b) => b.diambilPada),
    ...agendaRows.map((a) => a.dibuatPada),
    ...tayanganRows.map((t) => t.dibuatPada),
    ...pengumumanRows.flatMap((p) => [p.mulai, p.dibuatPada]),
  ].flatMap((d) => (d ? [d.getTime()] : []))

  return {
    versi: 1,
    generatedAt: new Date(Math.max(...waktuData)).toISOString(),
    masjid: {
      nama: m.nama,
      alamat: m.alamat,
      lat: m.lat,
      lng: m.lng,
      zonaWaktu: zona,
      koreksiHijriah: m.koreksiHijriah,
      tema: jadiTema(m.tema),
      fotoLatarUrl: m.fotoLatarUrl ?? null,
    },
    pengaturan: {
      iqamahMenit: m.iqamahMenit,
      durasiSalatMenit: m.durasiSalatMenit,
      durasiJumatMenit: m.durasiJumatMenit,
      runningText: m.runningText,
    },
    jadwal,
    ramadan: r
      ? { mulai: r.mulai, selesai: r.selesai, perkiraan: r.perkiraan }
      : null,
    petugasJumat: petugasJumatRow
      ? {
          tanggal: petugasJumatRow.tanggal,
          khatib: petugasJumatRow.khatib,
          imam: petugasJumatRow.imam,
          muadzin: petugasJumatRow.muadzin,
          tema: petugasJumatRow.tema,
        }
      : null,
    agenda: agendaItems,
    tayangan: tayanganItems,
    qris: qrisAktif,
    pengumuman: {
      darurat: daruratRow
        ? {
            id: daruratRow.id,
            judul: daruratRow.judul,
            isi: daruratRow.isi,
            mulai: daruratRow.mulai.toISOString(),
            selesai: daruratRow.selesai.toISOString(),
          }
        : null,
      duka: dukaRow
        ? {
            namaAlmarhum: dukaRow.namaAlmarhum ?? '',
            keteranganDuka: dukaRow.keteranganDuka ?? null,
            isi: dukaRow.isi,
            mulai: dukaRow.mulai.toISOString(),
            selesai: dukaRow.selesai.toISOString(),
          }
        : null,
    },
  }
}
