import {
  jamDiZona,
  keEpoch,
  tambahHari,
  tanggalDiZona,
} from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export function zonaAtauBawaan(zona?: string | null): ZonaWaktu {
  if (
    zona === 'Asia/Jakarta' ||
    zona === 'Asia/Makassar' ||
    zona === 'Asia/Jayapura'
  ) {
    return zona
  }
  return 'Asia/Jakarta'
}

export function singkatanZona(zona: ZonaWaktu): string {
  if (zona === 'Asia/Makassar') return 'WITA'
  if (zona === 'Asia/Jayapura') return 'WIT'
  return 'WIB'
}

export function formatTanggalPendek(tanggal: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return tanggal
  const d = new Date(`${tanggal}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return tanggal
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

export function formatTanggalPanjang(tanggal: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return tanggal
  const d = new Date(`${tanggal}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return tanggal
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d)
}

export function formatWaktuZona(
  nilai: Date | string,
  zona: ZonaWaktu,
): string {
  const d = nilai instanceof Date ? nilai : new Date(nilai)
  if (Number.isNaN(d.getTime())) return '-'
  const teks = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: zona,
  }).format(d)
  return `${teks} ${singkatanZona(zona)}`
}

export function formatJamZona(nilai: Date | string, zona: ZonaWaktu): string {
  const d = nilai instanceof Date ? nilai : new Date(nilai)
  if (Number.isNaN(d.getTime())) return '-'
  return `${jamDiZona(d.getTime(), zona).slice(0, 5)} ${singkatanZona(zona)}`
}

export function keNilaiDatetimeLocal(
  nilai: Date | string,
  zona: ZonaWaktu,
): string {
  const d = nilai instanceof Date ? nilai : new Date(nilai)
  if (Number.isNaN(d.getTime())) return ''
  const ms = d.getTime()
  return `${tanggalDiZona(ms, zona)}T${jamDiZona(ms, zona).slice(0, 5)}`
}

export function dariDatetimeLocal(
  nilai: string,
  zona: ZonaWaktu,
): string | null {
  const bersih = nilai.trim()
  if (!bersih) return null
  const [tanggal, jam] = bersih.split('T')
  if (!tanggal || !jam) return null
  const ms = keEpoch(tanggal, jam, zona)
  if (!Number.isFinite(ms)) return null
  return new Date(ms).toISOString()
}

export function empatJumatBerikutnya(
  nowMs: number,
  zona: ZonaWaktu,
): string[] {
  const hariIni = tanggalDiZona(nowMs, zona)
  const hasil: string[] = []
  for (let i = 0; i < 28 && hasil.length < 4; i++) {
    const tgl = tambahHari(hariIni, i)
    if (new Date(`${tgl}T12:00:00Z`).getUTCDay() === 5) {
      hasil.push(tgl)
    }
  }
  return hasil
}

export function formatSisaWaktu(selesaiMs: number, nowMs: number): string {
  const selisihMenit = Math.max(0, Math.ceil((selesaiMs - nowMs) / 60_000))
  if (selisihMenit < 60) return `${selisihMenit} menit lagi`
  const jam = Math.floor(selisihMenit / 60)
  const menit = selisihMenit % 60
  if (menit === 0) return `${jam} jam lagi`
  return `${jam} jam ${menit} menit lagi`
}
