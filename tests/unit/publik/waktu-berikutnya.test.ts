import { describe, expect, it } from 'vitest'
import type { JadwalHari } from '#/lib/jadwal/types'
import { cariWaktuBerikutnya } from '#/lib/publik/waktu-berikutnya'

const ZONA = 'Asia/Makassar' // UTC+8

const JADWAL: JadwalHari[] = [
  {
    tanggal: '2026-12-16',
    imsak: '04:11',
    subuh: '04:21',
    terbit: '05:40',
    dhuha: '06:09',
    dzuhur: '11:59',
    ashar: '15:25',
    maghrib: '18:12',
    isya: '19:27',
    sumber: 'kemenag',
  },
  {
    tanggal: '2026-12-17',
    imsak: '04:12',
    subuh: '04:22',
    terbit: '05:41',
    dhuha: '06:10',
    dzuhur: '12:00',
    ashar: '15:26',
    maghrib: '18:13',
    isya: '19:28',
    sumber: 'kemenag',
  },
]

describe('cariWaktuBerikutnya', () => {
  it('sebelum Subuh mengembalikan Subuh hari ini', () => {
    const now = Date.parse('2026-12-16T03:00:00+08:00')
    expect(cariWaktuBerikutnya(JADWAL, now, ZONA)).toEqual({
      waktu: 'subuh',
      besok: false,
    })
  })

  it('antara Dzuhur dan Ashar mengembalikan Ashar hari ini', () => {
    const now = Date.parse('2026-12-16T14:00:00+08:00')
    expect(cariWaktuBerikutnya(JADWAL, now, ZONA)).toEqual({
      waktu: 'ashar',
      besok: false,
    })
  })

  it('tepat pada detik waktu salat dihitung sudah terlewati', () => {
    const tepatAshar = Date.parse('2026-12-16T15:25:00+08:00')
    expect(cariWaktuBerikutnya(JADWAL, tepatAshar, ZONA)).toEqual({
      waktu: 'maghrib',
      besok: false,
    })
  })

  it('setelah Isya mengembalikan Subuh besok (besok: true)', () => {
    const setelahIsya = Date.parse('2026-12-16T21:00:00+08:00')
    expect(cariWaktuBerikutnya(JADWAL, setelahIsya, ZONA)).toEqual({
      waktu: 'subuh',
      besok: true,
    })
  })
})
