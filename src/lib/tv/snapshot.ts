import { NAMA_TEMA } from './tema'
import type { NamaTema } from './tema'
import { and, asc, desc, eq, gt, gte, isNull, lte, or } from 'drizzle-orm'
import { agendaDalam7Hari } from '#/lib/admin/aksi-m2'
import { siaranDalamJendela } from '#/lib/admin/aksi-m3'
import { apakahTanggalJumat } from '#/lib/admin/skema-m2'
import type { Db } from '#/lib/db/types'
import { geserPeriodeRamadan, hariAntara } from '#/lib/jadwal/ramadan'
import { bacaRamadanTerdekat } from '#/lib/jadwal/ramadan-db'
import {
  agenda,
  jadwalSalat,
  pengumuman,
  petugasJumat,
  ramadan,
  siaran,
  tayangan,
} from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { IqamahMenit, JadwalHari, KoreksiMenit } from '#/lib/jadwal/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { ringkasanKasTv } from '#/lib/kas/publik'
import type { TvKas } from '#/lib/kas/publik'
import { ringkasanZiswafTv } from '#/lib/ziswaf/publik'
import type {
  TvRingkasanKurban,
  TvRingkasanZakat,
  TvZiswaf,
} from '#/lib/ziswaf/publik'
import { ringkasanPetugasHarianTv } from '#/lib/dkm/publik'
import type { TvPetugasHarian } from '#/lib/dkm/publik'
import { ringkasanDonasiTv } from '#/lib/donasi/publik'
import type { TvProgramDonasi } from '#/lib/donasi/publik'
import { ringkasanAcaraTv } from '#/lib/kajian/publik'
import type { TvAcaraDaftar } from '#/lib/kajian/publik'
import { cariHariBesarTerdekat } from '#/lib/waktu/hari-besar'
import type { HariBesarIslam } from '#/lib/waktu/hari-besar'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export { NAMA_TEMA }
export type {
  NamaTema,
  TvAcaraDaftar,
  TvKas,
  TvPetugasHarian,
  TvProgramDonasi,
  TvRingkasanKurban,
  TvRingkasanZakat,
  TvZiswaf,
}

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

export type BunyiPengingat = 'mati' | 'bip' | 'nada'
export type KecepatanTicker = 'lambat' | 'sedang' | 'cepat'
export type TvHariBesar = HariBesarIslam

export type TvItemPlaylist = {
  suratNomor: number | null
  suratNama: string | null
  audioUrl: string | null
  videoId: string | null
  judul: string | null
}

export type TvSiaranItem = {
  id: number
  jenis: 'youtube' | 'murottal'
  judul: string
  pemateri: string | null
  videoId: string | null
  audioUrl: string | null
  isSiaranLangsung: boolean
  qari: string | null
  qariNama: string | null
  suratNomor: number | null
  suratNama: string | null
  /** Tidak ada pada snapshot lama yang masih tersimpan di cache. */
  daftar?: TvItemPlaylist[]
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
    /** Koreksi menit per waktu; dipakai TV saat menghitung jadwal lokal. */
    koreksiMenit?: KoreksiMenit
    tema: NamaTema
    fotoLatarUrl?: string | null
    bunyiPengingat?: BunyiPengingat
    suaraPengumuman?: boolean
    audioTarhimUrl?: string | null
    audioTarhimMenitSebelum?: number
    audioTarhimWaktu?: string[]
  }
  pengaturan: {
    iqamahMenit: IqamahMenit
    durasiSalatMenit: number
    durasiJumatMenit: number
    runningText: string
    kecepatanTicker?: KecepatanTicker
    tampilkanTerjemahanMurottal?: boolean
    murottalPutarKarousel?: boolean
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
  siaran?: TvSiaranItem[]
  hariBesar?: TvHariBesar | null
  kas?: TvKas | null
  ziswaf?: TvZiswaf | null
  petugasHarian?: TvPetugasHarian | null
  programDonasi?: TvProgramDonasi[]
  acaraDaftar?: TvAcaraDaftar[]
}

const jadiTema = (v: string): NamaTema =>
  (NAMA_TEMA as readonly string[]).includes(v) ? (v as NamaTema) : 'zaitun'

const jadiBunyiPengingat = (v: string): BunyiPengingat =>
  v === 'bip' || v === 'nada' ? v : 'mati'

const jadiKecepatanTicker = (v: string): KecepatanTicker =>
  v === 'lambat' || v === 'cepat' ? v : 'sedang'

/**
 * Tidak menulis ke DB. `generatedAt` deterministik (waktu data terbaru), bukan
 * jam sekarang, supaya ETag stabil selama data tidak berubah.
 */
export async function buatSnapshot(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<TvSnapshot | null> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) return null
  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const akhir = tambahHari(hariIni, HARI_SNAPSHOT - 1)

  const baris = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(
        eq(jadwalSalat.masjidId, m.id),
        gte(jadwalSalat.tanggal, hariIni),
        lte(jadwalSalat.tanggal, akhir),
      ),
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
    .where(
      and(
        gte(ramadan.selesai, tambahHari(hariIni, -m.ramadanSelisihHari)),
        lte(ramadan.mulai, tambahHari(akhir, -m.ramadanSelisihHari)),
      ),
    )
    .orderBy(asc(ramadan.mulai))
    .limit(1)
  const r = periode.at(0)
  const rGeser = r ? geserPeriodeRamadan(r, m.ramadanSelisihHari) : undefined

  let jumatTanggal: string | null = null
  for (let i = 0; i < 7; i++) {
    const t = tambahHari(hariIni, i)
    if (apakahTanggalJumat(t)) {
      jumatTanggal = t
      break
    }
  }

  const petugasJumatRow = jumatTanggal
    ? ((
        await db
          .select()
          .from(petugasJumat)
          .where(
            and(
              eq(petugasJumat.masjidId, m.id),
              eq(petugasJumat.tanggal, jumatTanggal),
            ),
          )
          .limit(1)
      ).at(0) ?? null)
    : null

  const agendaRows = await db
    .select()
    .from(agenda)
    .where(
      and(
        eq(agenda.masjidId, m.id),
        isNull(agenda.dihapusPada),
        eq(agenda.tayangDiTv, true),
      ),
    )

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
        eq(tayangan.masjidId, m.id),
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
        eq(pengumuman.masjidId, m.id),
        isNull(pengumuman.dihentikanPada),
        lte(pengumuman.mulai, nowDate),
        gt(pengumuman.selesai, nowDate),
      ),
    )
    .orderBy(desc(pengumuman.mulai), desc(pengumuman.id))

  const daruratRow = pengumumanRows.find((p) => p.jenis === 'darurat') ?? null
  const dukaRow = pengumumanRows.find((p) => p.jenis === 'duka') ?? null

  const siaranRows = await db
    .select()
    .from(siaran)
    .where(
      and(
        eq(siaran.masjidId, m.id),
        isNull(siaran.dihapusPada),
        eq(siaran.aktif, true),
      ),
    )

  const kejadianSiaran = siaranDalamJendela(siaranRows, hariIni, zona, 2)
  const butuhFallbackMurottal = kejadianSiaran.some(
    (k) =>
      k.jenis === 'murottal' &&
      (k.daftar.length > 0 || (!k.url && k.suratNomor)),
  )
  let ambilAudioFallback:
    ((suratNomor: number, qariId: string) => Promise<string | null>) | null =
    null
  if (butuhFallbackMurottal) {
    try {
      const { ambilInfoMurottal } = await import('#/lib/equran/ayat-doa')
      ambilAudioFallback = async (suratNomor, qariId) => {
        try {
          const res = await ambilInfoMurottal(suratNomor, qariId)
          return res.audioUrl
        } catch {
          return null
        }
      }
    } catch {
      ambilAudioFallback = null
    }
  }

  const siaranItems: TvSiaranItem[] = await Promise.all(
    kejadianSiaran.map(async (k) => ({
      id: k.id,
      jenis: k.jenis,
      judul: k.judul,
      pemateri: k.pemateri,
      videoId: k.videoId,
      audioUrl:
        k.url ??
        (k.jenis === 'murottal' && k.suratNomor && ambilAudioFallback
          ? await ambilAudioFallback(k.suratNomor, k.qari ?? '05')
          : null),
      isSiaranLangsung: k.isSiaranLangsung,
      qari: k.qari,
      qariNama: k.qariNama,
      suratNomor: k.suratNomor,
      suratNama: k.suratNama,
      daftar: await Promise.all(
        k.daftar.map(async (it) => ({
          suratNomor: it.suratNomor ?? null,
          suratNama: it.suratNama ?? null,
          videoId: it.videoId ?? null,
          judul: it.judul ?? null,
          audioUrl:
            k.jenis === 'murottal' && it.suratNomor && ambilAudioFallback
              ? await ambilAudioFallback(it.suratNomor, k.qari ?? '05')
              : null,
        })),
      ),
      mulai: k.mulai.toISOString(),
      selesai: k.selesai.toISOString(),
    })),
  )

  const [
    hariBesar,
    hasilKas,
    hasilZiswaf,
    hasilPetugasHarian,
    hasilDonasi,
    hasilAcara,
  ] = await Promise.all([
    Promise.resolve(cariHariBesarTerdekat(hariIni, m.koreksiHijriah)),
    ringkasanKasTv(db, nowMs, m.id),
    ringkasanZiswafTv(db, m.id),
    ringkasanPetugasHarianTv(db, m.id, hariIni, m.tampilkanPetugasHarianTv),
    ringkasanDonasiTv(db, m.id),
    ringkasanAcaraTv(db, m.id, hariIni),
  ])

  // Awal Ramadan mengikuti baris `ramadan` (sudah tergeser), bukan kalender Umm al-Qura.
  if (hariBesar?.id === 'ramadan') {
    const terdekat = await bacaRamadanTerdekat(
      db,
      hariIni,
      m.ramadanSelisihHari,
    )
    if (terdekat && terdekat.mulai >= hariIni) {
      hariBesar.tanggalMasehi = terdekat.mulai
      hariBesar.hariLagi = hariAntara(hariIni, terdekat.mulai)
    }
  }

  const waktuData = [
    m.dibuatPada,
    m.sinkronBerhasilPada,
    m.qrisDiperbaruiPada,
    r?.diambilPada,
    petugasJumatRow?.diperbaruiPada,
    hasilKas.terakhirDiubah,
    hasilZiswaf.terakhirDiubah,
    hasilPetugasHarian.terakhirDiubah,
    hasilDonasi.terakhirDiubah,
    hasilAcara.terakhirDiubah,
    ...baris.map((b) => b.diambilPada),
    ...agendaRows.map((a) => a.dibuatPada),
    ...tayanganRows.map((t) => t.dibuatPada),
    ...pengumumanRows.flatMap((p) => [p.mulai, p.dibuatPada]),
    ...siaranRows.map((s) => s.dibuatPada),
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
      koreksiMenit: m.koreksiMenit,
      tema: jadiTema(m.tema),
      fotoLatarUrl: m.fotoLatarUrl ?? null,
      bunyiPengingat: jadiBunyiPengingat(m.bunyiPengingat),
      suaraPengumuman: m.suaraPengumuman,
      audioTarhimUrl: m.audioTarhimUrl ?? null,
      audioTarhimMenitSebelum: m.audioTarhimMenitSebelum ?? 10,
      audioTarhimWaktu: m.audioTarhimWaktu ?? ['subuh', 'maghrib'],
    },
    pengaturan: {
      iqamahMenit: m.iqamahMenit,
      durasiSalatMenit: m.durasiSalatMenit,
      durasiJumatMenit: m.durasiJumatMenit,
      runningText: m.runningText,
      kecepatanTicker: jadiKecepatanTicker(m.kecepatanTicker),
      tampilkanTerjemahanMurottal: m.tampilkanTerjemahanMurottal,
      murottalPutarKarousel: m.murottalPutarKarousel,
    },
    jadwal,
    ramadan: rGeser
      ? {
          mulai: rGeser.mulai,
          selesai: rGeser.selesai,
          perkiraan: rGeser.perkiraan,
        }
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
    siaran: siaranItems,
    hariBesar,
    kas: hasilKas.kas,
    ziswaf: hasilZiswaf.ziswaf,
    petugasHarian: hasilPetugasHarian.petugasHarian,
    programDonasi: hasilDonasi.programDonasi,
    acaraDaftar: hasilAcara.acaraDaftar,
  }
}
