export type NamaWaktu =
  | 'imsak'
  | 'subuh'
  | 'terbit'
  | 'dhuha'
  | 'dzuhur'
  | 'ashar'
  | 'maghrib'
  | 'isya'

export type WaktuSalatWajib = 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya'

export type JadwalHari = { tanggal: string } & Record<NamaWaktu, string> & {
    sumber: 'kemenag' | 'hitung'
  }

export type KoreksiMenit = Partial<Record<NamaWaktu, number>>

export type IqamahMenit = Record<WaktuSalatWajib, number>

export const IQAMAH_DEFAULT: IqamahMenit = {
  subuh: 10,
  dzuhur: 10,
  ashar: 10,
  maghrib: 7,
  isya: 10,
}
