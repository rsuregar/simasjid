import type { KeadaanTv } from './keadaan'
import type {
  TvAcaraDaftar,
  TvAgendaItem,
  TvHariBesar,
  TvKas,
  TvPengumumanDarurat,
  TvPengumumanDuka,
  TvPetugasHarian,
  TvPetugasJumat,
  TvProgramDonasi,
  TvQris,
  TvRingkasanKurban,
  TvRingkasanZakat,
  TvSiaranItem,
  TvSnapshot,
  TvTayanganItem,
} from './snapshot'

export const DURASI_SLIDE_MS = 12_000
export const DURASI_SOROTAN_MS = 15_000
export const PUTARAN_SOROTAN = 3
export const INTERVAL_DUKA_MS = 120_000
export const DURASI_DUKA_MS = 20_000

export type SlidePanel =
  | { id: string; jenis: 'jumat'; data: TvPetugasJumat }
  | { id: 'petugas-harian'; jenis: 'petugasHarian'; data: TvPetugasHarian }
  | { id: string; jenis: 'tayangan'; data: TvTayanganItem }
  | { id: string; jenis: 'agenda'; items: TvAgendaItem[] }
  | { id: string; jenis: 'kas'; data: TvKas }
  | { id: 'zakat'; jenis: 'zakat'; data: TvRingkasanZakat }
  | { id: 'kurban'; jenis: 'kurban'; data: TvRingkasanKurban }
  | { id: string; jenis: 'donasi'; data: TvProgramDonasi }
  | { id: string; jenis: 'acaraDaftar'; data: TvAcaraDaftar }
  | { id: string; jenis: 'qris'; data: TvQris }
  | { id: 'haribesar'; jenis: 'haribesar'; data: TvHariBesar }
  | { id: string; jenis: 'murottal'; data: TvSiaranItem }

export type TampilanNormal =
  | {
      mode: 'darurat'
      darurat: TvPengumumanDarurat
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'duka'
      duka: TvPengumumanDuka
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'posterSorotan'
      poster: TvTayanganItem
      murottalAktif?: TvSiaranItem | null
      progresSorotan?: number
      indeksSorotan?: number
      totalSorotan?: number
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'kasSorotan'
      kas: TvKas
      murottalAktif?: TvSiaranItem | null
      progresSorotan: number
      indeksSorotan: number
      totalSorotan: number
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'donasiSorotan'
      donasi: TvProgramDonasi
      murottalAktif?: TvSiaranItem | null
      progresSorotan: number
      indeksSorotan: number
      totalSorotan: number
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'youtube'
      siaran: TvSiaranItem
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'murottal'
      siaran: TvSiaranItem
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }
  | {
      mode: 'normal'
      slides: SlidePanel[]
      slideIndex: number
      dukaTicker: string | null
    }

export function kumpulkanSlide(snapshot: TvSnapshot): SlidePanel[] {
  const slides: SlidePanel[] = []

  if (snapshot.petugasJumat) {
    slides.push({
      id: 'jumat',
      jenis: 'jumat',
      data: snapshot.petugasJumat,
    })
  }

  if (snapshot.petugasHarian) {
    slides.push({
      id: 'petugas-harian',
      jenis: 'petugasHarian',
      data: snapshot.petugasHarian,
    })
  }

  for (const item of snapshot.tayangan ?? []) {
    slides.push({
      id: `tayangan-${item.id}`,
      jenis: 'tayangan',
      data: item,
    })
  }

  if (snapshot.agenda && snapshot.agenda.length > 0) {
    slides.push({
      id: 'agenda',
      jenis: 'agenda',
      items: snapshot.agenda,
    })
  }

  if (snapshot.kas) {
    slides.push({
      id: 'kas',
      jenis: 'kas',
      data: snapshot.kas,
    })
  }

  if (snapshot.ziswaf?.zakat) {
    slides.push({
      id: 'zakat',
      jenis: 'zakat',
      data: snapshot.ziswaf.zakat,
    })
  }

  if (snapshot.ziswaf?.kurban) {
    slides.push({
      id: 'kurban',
      jenis: 'kurban',
      data: snapshot.ziswaf.kurban,
    })
  }

  for (const prog of snapshot.programDonasi ?? []) {
    slides.push({
      id: `donasi-${prog.id}`,
      jenis: 'donasi',
      data: prog,
    })
  }

  for (const ac of snapshot.acaraDaftar ?? []) {
    slides.push({
      id: `acara-${ac.id}`,
      jenis: 'acaraDaftar',
      data: ac,
    })
  }

  if (snapshot.qris) {
    slides.push({
      id: 'qris',
      jenis: 'qris',
      data: snapshot.qris,
    })
  }

  if (snapshot.hariBesar) {
    slides.push({
      id: 'haribesar',
      jenis: 'haribesar',
      data: snapshot.hariBesar,
    })
  }

  return slides
}

export function apakahPosterPotret(
  poster: Pick<TvTayanganItem, 'lebar' | 'tinggi'>,
): boolean {
  return (poster.tinggi ?? 1350) >= (poster.lebar ?? 1080)
}

function masihAktif(mulai: string, selesai: string, nowMs: number): boolean {
  const mulaiMs = Date.parse(mulai)
  const selesaiMs = Date.parse(selesai)
  if (Number.isNaN(mulaiMs) || Number.isNaN(selesaiMs)) return false
  return nowMs >= mulaiMs && nowMs < selesaiMs
}

function formatDukaTicker(duka: TvPengumumanDuka): string {
  const keterangan = duka.keteranganDuka ? ` (${duka.keteranganDuka})` : ''
  return `Innalillahi wa inna ilaihi raji'un · Telah berpulang ${duka.namaAlmarhum}${keterangan} · ${duka.isi}`
}

function modPositif(nilai: number, pembagi: number): number {
  return ((nilai % pembagi) + pembagi) % pembagi
}

export function hitungTampilanNormal(
  snapshot: TvSnapshot,
  keadaan: Extract<KeadaanTv, { jenis: 'normal' | 'menjelang' }>,
  nowMs: number,
): TampilanNormal {
  const slides = kumpulkanSlide(snapshot)
  const slideIndex =
    slides.length > 0
      ? modPositif(Math.floor(nowMs / DURASI_SLIDE_MS), slides.length)
      : 0

  const daruratKandidat = snapshot.pengumuman?.darurat ?? null
  const daruratAktif =
    daruratKandidat &&
    masihAktif(daruratKandidat.mulai, daruratKandidat.selesai, nowMs)
      ? daruratKandidat
      : null

  const dukaKandidat = snapshot.pengumuman?.duka ?? null
  const dukaAktif =
    dukaKandidat && masihAktif(dukaKandidat.mulai, dukaKandidat.selesai, nowMs)
      ? dukaKandidat
      : null

  const dukaTicker = dukaAktif ? formatDukaTicker(dukaAktif) : null

  if (keadaan.jenis === 'menjelang') {
    return {
      mode: 'normal',
      slides,
      slideIndex,
      dukaTicker,
    }
  }

  if (daruratAktif) {
    return {
      mode: 'darurat',
      darurat: daruratAktif,
      slides,
      slideIndex,
      dukaTicker,
    }
  }

  if (dukaAktif && modPositif(nowMs, INTERVAL_DUKA_MS) < DURASI_DUKA_MS) {
    return {
      mode: 'duka',
      duka: dukaAktif,
      slides,
      slideIndex,
      dukaTicker,
    }
  }

  const daftarSiaran = snapshot.siaran ?? []
  const youtubeAktif = daftarSiaran.find(
    (s) => s.jenis === 'youtube' && masihAktif(s.mulai, s.selesai, nowMs),
  )
  if (youtubeAktif) {
    return {
      mode: 'youtube',
      siaran: youtubeAktif,
      slides,
      slideIndex,
      dukaTicker,
    }
  }

  const murottalAktif =
    daftarSiaran.find(
      (s) => s.jenis === 'murottal' && masihAktif(s.mulai, s.selesai, nowMs),
    ) ?? null

  const posterSorotan = (snapshot.tayangan ?? []).filter(
    (t) => t.jenis === 'poster' && t.sorot && Boolean(t.gambarUrl),
  )

  type ItemSorotan =
    | { jenis: 'poster'; poster: TvTayanganItem }
    | { jenis: 'kas'; kas: TvKas }
    | { jenis: 'donasi'; donasi: TvProgramDonasi }

  const daftarSorotan: ItemSorotan[] = posterSorotan.map((poster) => ({
    jenis: 'poster',
    poster,
  }))
  if (snapshot.kas?.sorot) {
    daftarSorotan.push({ jenis: 'kas', kas: snapshot.kas })
  }
  for (const prog of snapshot.programDonasi ?? []) {
    if (prog.sorot) {
      daftarSorotan.push({ jenis: 'donasi', donasi: prog })
    }
  }

  if (daftarSorotan.length > 0) {
    const siklusPanelMs =
      Math.max(slides.length, 1) * DURASI_SLIDE_MS * PUTARAN_SOROTAN
    const periode = siklusPanelMs + DURASI_SOROTAN_MS
    const pos = modPositif(nowMs, periode)
    if (pos >= siklusPanelMs) {
      const idx = modPositif(Math.floor(nowMs / periode), daftarSorotan.length)
      const progresSorotan = Math.min(
        1,
        Math.max(0, (pos - siklusPanelMs) / DURASI_SOROTAN_MS),
      )
      const item = daftarSorotan[idx]!
      if (item.jenis === 'kas') {
        return {
          mode: 'kasSorotan',
          kas: item.kas,
          murottalAktif,
          progresSorotan,
          indeksSorotan: idx,
          totalSorotan: daftarSorotan.length,
          slides,
          slideIndex,
          dukaTicker,
        }
      }
      if (item.jenis === 'donasi') {
        return {
          mode: 'donasiSorotan',
          donasi: item.donasi,
          murottalAktif,
          progresSorotan,
          indeksSorotan: idx,
          totalSorotan: daftarSorotan.length,
          slides,
          slideIndex,
          dukaTicker,
        }
      }
      return {
        mode: 'posterSorotan',
        poster: item.poster,
        murottalAktif,
        progresSorotan,
        indeksSorotan: idx,
        totalSorotan: daftarSorotan.length,
        slides,
        slideIndex,
        dukaTicker,
      }
    }
  }

  if (murottalAktif) {
    const slideMurottal: SlidePanel = {
      id: `murottal-${murottalAktif.id}`,
      jenis: 'murottal',
      data: murottalAktif,
    }
    const putarKarousel = snapshot.pengaturan.murottalPutarKarousel !== false
    const slidesMurottal: SlidePanel[] = putarKarousel
      ? [slideMurottal, ...slides]
      : [slideMurottal]
    const slideIndexMurottal =
      slidesMurottal.length > 1
        ? modPositif(Math.floor(nowMs / DURASI_SLIDE_MS), slidesMurottal.length)
        : 0
    return {
      mode: 'murottal',
      siaran: murottalAktif,
      slides: slidesMurottal,
      slideIndex: slideIndexMurottal,
      dukaTicker,
    }
  }

  return {
    mode: 'normal',
    slides,
    slideIndex,
    dukaTicker,
  }
}

/**
 * Siaran murottal yang sedang memutar audio. Saat poster sorotan menutupi
 * layar, murottal tetap berjalan di belakangnya.
 */
export function siaranMurottalAktif(
  tampilan: TampilanNormal | null,
): TvSiaranItem | null {
  if (tampilan?.mode === 'murottal') return tampilan.siaran
  if (
    tampilan?.mode === 'posterSorotan' ||
    tampilan?.mode === 'kasSorotan' ||
    tampilan?.mode === 'donasiSorotan'
  ) {
    return tampilan.murottalAktif ?? null
  }
  return null
}
