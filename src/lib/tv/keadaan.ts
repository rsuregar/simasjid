import type {
  IqamahMenit,
  JadwalHari,
  NamaWaktu,
  WaktuSalatWajib,
} from '#/lib/jadwal/types'
import { hariDiZona, keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export type Target = { waktu: NamaWaktu; jam: string; ms: number }

export type KeadaanTv =
  | { jenis: 'normal'; berikutnya: Target; sebelumnyaMs: number }
  | { jenis: 'menjelang'; berikutnya: Target; sebelumnyaMs: number }
  | {
      jenis: 'iqamah'
      waktu: WaktuSalatWajib
      adzanMs: number
      iqamahMs: number
    }
  | { jenis: 'salat'; waktu: WaktuSalatWajib; selesaiMs: number }
  | { jenis: 'jumat'; selesaiMs: number }

export const JENDELA_MENJELANG_MENIT = 10

const MENIT_MS = 60000
const HARI_MS = 86400000
const JENDELA_MENJELANG_MS = JENDELA_MENJELANG_MENIT * MENIT_MS

const WAKTU_WAJIB: readonly WaktuSalatWajib[] = [
  'subuh',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

const WAKTU_BATAS: readonly NamaWaktu[] = [
  'subuh',
  'terbit',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

function keTarget(hari: JadwalHari, waktu: NamaWaktu, zona: ZonaWaktu): Target {
  const jam = hari[waktu]
  return { waktu, jam, ms: keEpoch(hari.tanggal, jam, zona) }
}

function cariTargetBerikutnya(
  nowMs: number,
  hariIni: JadwalHari,
  besok: JadwalHari,
  zona: ZonaWaktu,
  ramadan: boolean,
): Target {
  const kandidat: readonly NamaWaktu[] = ramadan
    ? ['imsak', ...WAKTU_WAJIB]
    : WAKTU_WAJIB

  for (const w of kandidat) {
    const t = keTarget(hariIni, w, zona)
    if (t.ms > nowMs) return t
  }

  return keTarget(besok, ramadan ? 'imsak' : 'subuh', zona)
}

function cariSebelumnyaMs(
  nowMs: number,
  hariIni: JadwalHari,
  kemarin: JadwalHari | undefined,
  zona: ZonaWaktu,
): number {
  let sebelumnyaMs = kemarin
    ? keEpoch(kemarin.tanggal, kemarin.isya, zona)
    : keEpoch(hariIni.tanggal, hariIni.isya, zona) - HARI_MS

  for (const w of WAKTU_BATAS) {
    const ms = keEpoch(hariIni.tanggal, hariIni[w], zona)
    if (ms <= nowMs) {
      sebelumnyaMs = ms
    }
  }

  return sebelumnyaMs
}

export function hitungKeadaan(i: {
  nowMs: number
  kemarin?: JadwalHari
  hariIni: JadwalHari
  besok: JadwalHari
  zona: ZonaWaktu
  iqamahMenit: IqamahMenit
  durasiSalatMenit: number
  durasiJumatMenit: number
  ramadan: boolean
}): KeadaanTv {
  const {
    nowMs,
    kemarin,
    hariIni,
    besok,
    zona,
    iqamahMenit,
    durasiSalatMenit,
    durasiJumatMenit,
    ramadan,
  } = i

  const isJumat = hariDiZona(nowMs, zona) === 5
  if (isJumat) {
    const dzuhurMs = keEpoch(hariIni.tanggal, hariIni.dzuhur, zona)
    const selesaiMs = dzuhurMs + durasiJumatMenit * MENIT_MS
    if (dzuhurMs <= nowMs && nowMs < selesaiMs) {
      return { jenis: 'jumat', selesaiMs }
    }
  }

  for (const w of WAKTU_WAJIB) {
    if (isJumat && w === 'dzuhur') continue
    const adzanMs = keEpoch(hariIni.tanggal, hariIni[w], zona)
    const iqamahMs = adzanMs + iqamahMenit[w] * MENIT_MS
    const selesaiMs = iqamahMs + durasiSalatMenit * MENIT_MS

    if (adzanMs <= nowMs && nowMs < iqamahMs) {
      return { jenis: 'iqamah', waktu: w, adzanMs, iqamahMs }
    }
    if (iqamahMs <= nowMs && nowMs < selesaiMs) {
      return { jenis: 'salat', waktu: w, selesaiMs }
    }
  }

  const berikutnya = cariTargetBerikutnya(nowMs, hariIni, besok, zona, ramadan)
  const sebelumnyaMs = cariSebelumnyaMs(nowMs, hariIni, kemarin, zona)
  const jenis =
    berikutnya.ms - nowMs <= JENDELA_MENJELANG_MS ? 'menjelang' : 'normal'

  return { jenis, berikutnya, sebelumnyaMs }
}
