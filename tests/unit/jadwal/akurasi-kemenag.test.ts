import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  WAKTU_AKURASI,
  ukurAkurasiKota,
  type FixtureKotaAkurasi,
} from '#/lib/jadwal/akurasi'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { hitungJadwalKemenagLokal } from '../../../clients/packages/klien-core/src/jadwal'

const fixture = JSON.parse(
  readFileSync('tests/fixtures/equran/kemenag-8-kota-2026.json', 'utf8'),
) as {
  tahun: number
  sumber: string
  kota: FixtureKotaAkurasi[]
}

describe('Fase 0b: uji akurasi hitungJadwal vs Kemenag (equran.id) 8 kota 1 tahun penuh', () => {
  it('memuat tepat 8 kota dengan masing-masing 365 hari pada tahun 2026', () => {
    expect(fixture.tahun).toBe(2026)
    expect(fixture.kota).toHaveLength(8)
    for (const kota of fixture.kota) {
      expect(kota.jadwal).toHaveLength(365)
    }
  })

  it.each(fixture.kota)(
    '$nama ($zonaWaktu): seluruh 8 waktu salat berselisih <= 1 menit sepanjang 365 hari',
    (kota) => {
      const laporan = ukurAkurasiKota(kota, hitungJadwal)
      expect(laporan.jumlahHari).toBe(365)
      expect(laporan.maksKeseluruhan).toBeLessThanOrEqual(1)
      for (const w of WAKTU_AKURASI) {
        expect(laporan.maksSelisihMenit[w]).toBeLessThanOrEqual(1)
        expect(laporan.hariMelebihiSatuMenit[w]).toBe(0)
      }
    },
  )

  it('salinan @simasjid/klien-core identik 100% dengan hitungJadwal di 8 kota', () => {
    const tanggalSampel = [
      '2026-01-15',
      '2026-03-21',
      '2026-06-21',
      '2026-09-23',
      '2026-12-21',
    ]
    for (const kota of fixture.kota) {
      for (const tanggal of tanggalSampel) {
        const web = hitungJadwal(tanggal, kota.lat, kota.lng, kota.zonaWaktu)
        const apk = hitungJadwalKemenagLokal(
          tanggal,
          kota.lat,
          kota.lng,
          kota.zonaWaktu,
        )
        expect(apk).toEqual({
          tanggal: web.tanggal,
          imsak: web.imsak,
          subuh: web.subuh,
          terbit: web.terbit,
          dhuha: web.dhuha,
          dzuhur: web.dzuhur,
          ashar: web.ashar,
          maghrib: web.maghrib,
          isya: web.isya,
        })
      }
    }
  })
})
