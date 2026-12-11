import { describe, expect, it } from 'vitest'
import {
  hariDiZona,
  jamDiZona,
  keEpoch,
  tambahHari,
  tanggalDiZona,
  zonaDariProvinsi,
} from '#/lib/waktu/zona'

describe('zonaDariProvinsi', () => {
  it.each([
    ['Sulawesi Selatan', 'Asia/Makassar'],
    ['Bali', 'Asia/Makassar'],
    ['Nusa Tenggara Timur', 'Asia/Makassar'],
    ['Kalimantan Timur', 'Asia/Makassar'],
    ['Gorontalo', 'Asia/Makassar'],
    ['Papua Barat Daya', 'Asia/Jayapura'],
    ['Maluku Utara', 'Asia/Jayapura'],
    ['Kalimantan Barat', 'Asia/Jakarta'],
    ['Jawa Barat', 'Asia/Jakarta'],
    ['DKI Jakarta', 'Asia/Jakarta'],
  ])('%s → %s', (provinsi, zona) => {
    expect(zonaDariProvinsi(provinsi)).toBe(zona)
  })

  it('tidak peka huruf besar/kecil', () => {
    expect(zonaDariProvinsi('SULAWESI SELATAN')).toBe('Asia/Makassar')
    expect(zonaDariProvinsi('papua')).toBe('Asia/Jayapura')
  })
})

describe('waktu di zona masjid', () => {
  const utc = Date.parse('2026-12-10T16:30:00Z')

  it('tanggal memakai zona masjid, bukan UTC', () => {
    expect(tanggalDiZona(utc, 'Asia/Makassar')).toBe('2026-12-11')
    expect(tanggalDiZona(utc, 'Asia/Jakarta')).toBe('2026-12-10')
  })

  it('jam di zona', () => {
    expect(jamDiZona(utc, 'Asia/Makassar')).toBe('00:30:00')
  })

  it('hari di zona (0 = Minggu)', () => {
    expect(hariDiZona(utc, 'Asia/Makassar')).toBe(5)
    expect(hariDiZona(utc, 'Asia/Jakarta')).toBe(4)
  })

  it('keEpoch', () => {
    expect(keEpoch('2026-12-11', '18:12', 'Asia/Makassar')).toBe(
      Date.parse('2026-12-11T10:12:00Z'),
    )
  })

  it('tambahHari melewati batas bulan dan tahun', () => {
    expect(tambahHari('2026-12-31', 1)).toBe('2027-01-01')
    expect(tambahHari('2027-03-01', -1)).toBe('2027-02-28')
  })
})
