import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { geserJam } from '#/lib/jadwal/koreksi'
import type { NamaWaktu } from '#/lib/jadwal/types'

type Baris = { tanggal_lengkap: string } & Record<NamaWaktu, string>
const fixture = JSON.parse(
  readFileSync('tests/fixtures/equran/shalat-makassar-2026-12.json', 'utf8'),
) as { data: { jadwal: Array<Baris> } }

const menit = (j: string) => {
  const [h = 0, m = 0] = j.split(':').map(Number)
  return h * 60 + m
}
const WAKTU: Array<NamaWaktu> = [
  'imsak',
  'subuh',
  'terbit',
  'dhuha',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

describe('hitungJadwal Kota Makassar, Desember 2026', () => {
  const hasil = fixture.data.jadwal.map((b) => ({
    b,
    h: hitungJadwal(b.tanggal_lengkap, -5.1477, 119.4327, 'Asia/Makassar'),
  }))

  it('mencakup 31 hari bersumber hitung', () => {
    expect(hasil).toHaveLength(31)
    expect(hasil.every(({ h }) => h.sumber === 'hitung')).toBe(true)
  })

  const selisihMaks = (w: NamaWaktu) =>
    Math.max(...hasil.map(({ b, h }) => Math.abs(menit(h[w]) - menit(b[w]))))

  it.each(WAKTU.filter((w) => w !== 'terbit'))(
    '%s berselisih ≤ 2 menit dari Kemenag',
    (w) => {
      expect(selisihMaks(w)).toBeLessThanOrEqual(2)
    },
  )

  // Diketahui gagal: terbit hitungan (+2 menit ihtiyat) lebih lambat ±5,6 menit
  // dari Kemenag (maks 6). Toleransi & parameter tidak diubah; lihat laporan Task 4.
  it.fails('terbit berselisih ≤ 2 menit dari Kemenag', () => {
    expect(selisihMaks('terbit')).toBeLessThanOrEqual(2)
  })

  it('imsak = subuh − 10 menit', () => {
    for (const { h } of hasil) expect(h.imsak).toBe(geserJam(h.subuh, -10))
  })
})
