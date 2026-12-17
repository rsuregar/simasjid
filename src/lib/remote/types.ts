export const DAFTAR_JENIS_PERINTAH_TV = [
  'putar_jeda',
  'berikutnya',
  'sebelumnya',
  'lompat_surat',
  'bisu',
  'atur_volume',
  'segarkan_snapshot',
  'muat_ulang',
  'cek_update',
  'ganti_tema',
] as const

export const TEMA_TV_CEPAT = [
  'zaitun',
  'kobalt',
  'pualam',
  'bata',
  'arang',
  'raudhah',
  'andalusia',
  'nabawi',
  'fajar',
  'qibla',
] as const

export type TemaTvCepat = (typeof TEMA_TV_CEPAT)[number]

export type JenisPerintahTv = (typeof DAFTAR_JENIS_PERINTAH_TV)[number]

export const PERINTAH_TERKUNCI_SAAT_SALAT: ReadonlySet<JenisPerintahTv> =
  new Set([
    'putar_jeda',
    'berikutnya',
    'sebelumnya',
    'lompat_surat',
    'bisu',
    'atur_volume',
  ])

export const DAFTAR_STATUS_PERINTAH_TV = [
  'menunggu',
  'dieksekusi',
  'ditolak_salat',
  'kedaluwarsa',
  'gagal',
] as const

export type StatusPerintahTv = (typeof DAFTAR_STATUS_PERINTAH_TV)[number]

export type StatusTerakhirTv = {
  modeLayar?: string | null
  statusMurottal?: 'memutar' | 'jeda' | 'terblokir' | 'mati' | null
  suratNomor?: number | null
  suratNama?: string | null
  ayatNomor?: number | null
  ayatTotal?: number | null
  qariNama?: string | null
  indeksPlaylist?: number | null
  jumlahPlaylist?: number | null
  posisiDetik?: number | null
  durasiDetik?: number | null
  volume?: number | null
  bisu?: boolean | null
  backendPenyimpanan?: 'sqlite-android' | 'indexeddb' | null
  audioOfflineJumlah?: number | null
  audioOfflineMb?: number | null
  bebasDiskMb?: number | null
  sumberJadwal?: 'kemenag' | 'hitung' | null
}

export type InfoPerangkatTv = {
  model?: string | null
  osVersi?: string | null
  versiApp?: string | null
  platform?: 'android-tv' | 'android' | 'web' | null
}
