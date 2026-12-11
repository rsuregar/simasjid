import type { KeadaanTv } from './keadaan'
import type {
  TvAgendaItem,
  TvPengumumanDarurat,
  TvPengumumanDuka,
  TvPetugasJumat,
  TvQris,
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
  | { id: string; jenis: 'tayangan'; data: TvTayanganItem }
  | { id: string; jenis: 'agenda'; items: TvAgendaItem[] }
  | { id: string; jenis: 'qris'; data: TvQris }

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

  if (snapshot.qris) {
    slides.push({
      id: 'qris',
      jenis: 'qris',
      data: snapshot.qris,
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

  const posterSorotan = (snapshot.tayangan ?? []).filter(
    (t) => t.jenis === 'poster' && t.sorot && Boolean(t.gambarUrl),
  )

  if (posterSorotan.length > 0) {
    const siklusPanelMs =
      Math.max(slides.length, 1) * DURASI_SLIDE_MS * PUTARAN_SOROTAN
    const periode = siklusPanelMs + DURASI_SOROTAN_MS
    const pos = modPositif(nowMs, periode)
    if (pos >= siklusPanelMs) {
      const idx = modPositif(Math.floor(nowMs / periode), posterSorotan.length)
      return {
        mode: 'posterSorotan',
        poster: posterSorotan[idx],
        slides,
        slideIndex,
        dukaTicker,
      }
    }
  }

  return {
    mode: 'normal',
    slides,
    slideIndex,
    dukaTicker,
  }
}
