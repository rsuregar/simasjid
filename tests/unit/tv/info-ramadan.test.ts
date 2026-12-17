import { describe, expect, it } from 'vitest'
import { hitungInfoRamadanTv } from '#/components/tv/info-ramadan'
import type { JadwalHari } from '#/lib/jadwal/types'
import { keEpoch } from '#/lib/waktu/zona'

const HARI_INI: JadwalHari = {
  tanggal: '2026-03-05',
  imsak: '04:30',
  subuh: '04:40',
  terbit: '05:55',
  dhuha: '06:22',
  dzuhur: '12:04',
  ashar: '15:10',
  maghrib: '18:10',
  isya: '19:20',
  sumber: 'kemenag',
}

const BESOK: JadwalHari = {
  ...HARI_INI,
  tanggal: '2026-03-06',
  imsak: '04:29',
  subuh: '04:39',
}

describe('hitungInfoRamadanTv', () => {
  it('menghitung mundur menuju Imsak sebelum waktu imsak hari ini', () => {
    const nowMs = keEpoch('2026-03-05', '03:45', 'Asia/Jakarta')
    const info = hitungInfoRamadanTv(HARI_INI, BESOK, nowMs, 'Asia/Jakarta')

    expect(info.jenis).toBe('imsak')
    expect(info.label).toBe('Menuju Imsak')
    expect(info.jam).toBe('04:30')
    expect(info.sisa).toBe('45:00')
  })

  it('menghitung mundur menuju Berbuka di antara Imsak dan Maghrib', () => {
    const nowMs = keEpoch('2026-03-05', '17:00', 'Asia/Jakarta')
    const info = hitungInfoRamadanTv(HARI_INI, BESOK, nowMs, 'Asia/Jakarta')

    expect(info.jenis).toBe('buka')
    expect(info.label).toBe('Menuju Berbuka')
    expect(info.jam).toBe('18:10')
    expect(info.sisa).toBe('01:10:00')
  })

  it('beralih ke Imsak Besok setelah waktu Maghrib lewat', () => {
    const nowMs = keEpoch('2026-03-05', '20:29', 'Asia/Jakarta')
    const info = hitungInfoRamadanTv(HARI_INI, BESOK, nowMs, 'Asia/Jakarta')

    expect(info.jenis).toBe('imsak')
    expect(info.label).toBe('Imsak Besok')
    expect(info.jam).toBe('04:29')
    expect(info.sisa).toBe('08:00:00')
  })
})
