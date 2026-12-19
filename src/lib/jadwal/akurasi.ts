import { hitungJadwal } from './hitung'
import type { NamaWaktu } from './types'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export const WAKTU_AKURASI: ReadonlyArray<NamaWaktu> = [
  'imsak',
  'subuh',
  'terbit',
  'dhuha',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
]

export type BarisReferensiJadwal = {
  tanggal: string
} & Record<NamaWaktu, string>

export type FixtureKotaAkurasi = {
  nama: string
  provinsi: string
  kabkota: string
  lat: number
  lng: number
  zonaWaktu: ZonaWaktu
  jadwal: BarisReferensiJadwal[]
}

export type LaporanKotaAkurasi = {
  nama: string
  provinsi: string
  kabkota: string
  zonaWaktu: ZonaWaktu
  jumlahHari: number
  maksSelisihMenit: Record<NamaWaktu, number>
  tepatMenitPersen: Record<NamaWaktu, number>
  hariMelebihiSatuMenit: Record<NamaWaktu, number>
  maksKeseluruhan: number
}

function keMenit(jam: string): number {
  const [h = 0, m = 0] = jam.split(':').map(Number)
  return h * 60 + m
}

/** Hitung laporan selisih per waktu antara `hitungJadwal` dan data Kemenag. */
export function ukurAkurasiKota(
  kota: FixtureKotaAkurasi,
  pembanding: typeof hitungJadwal = hitungJadwal,
): LaporanKotaAkurasi {
  const maksSelisihMenit = {} as Record<NamaWaktu, number>
  const tepatCount = {} as Record<NamaWaktu, number>
  const tepatMenitPersen = {} as Record<NamaWaktu, number>
  const hariMelebihiSatuMenit = {} as Record<NamaWaktu, number>

  for (const w of WAKTU_AKURASI) {
    maksSelisihMenit[w] = 0
    tepatCount[w] = 0
    tepatMenitPersen[w] = 0
    hariMelebihiSatuMenit[w] = 0
  }

  for (const ref of kota.jadwal) {
    const hasil = pembanding(ref.tanggal, kota.lat, kota.lng, kota.zonaWaktu)
    for (const w of WAKTU_AKURASI) {
      const selisih = Math.abs(keMenit(hasil[w]) - keMenit(ref[w]))
      if (selisih > maksSelisihMenit[w]) maksSelisihMenit[w] = selisih
      if (selisih === 0) tepatCount[w] += 1
      if (selisih > 1) hariMelebihiSatuMenit[w] += 1
    }
  }

  const total = kota.jadwal.length || 1
  for (const w of WAKTU_AKURASI) {
    tepatMenitPersen[w] = Math.round((tepatCount[w] / total) * 1000) / 10
  }

  const maksKeseluruhan = Math.max(
    ...WAKTU_AKURASI.map((w) => maksSelisihMenit[w]),
  )

  return {
    nama: kota.nama,
    provinsi: kota.provinsi,
    kabkota: kota.kabkota,
    zonaWaktu: kota.zonaWaktu,
    jumlahHari: kota.jadwal.length,
    maksSelisihMenit,
    tepatMenitPersen,
    hariMelebihiSatuMenit,
    maksKeseluruhan,
  }
}
