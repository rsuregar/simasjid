/**
 * Mesin tombol remote untuk overlay kontrol murottal (layar TV). Murni:
 * menerima keadaan dan perintah, mengembalikan keadaan baru beserta efek yang
 * harus dijalankan pemutar. Hook `useKontrolMurottal` yang menyambungkannya
 * ke papan tombol dan audio.
 */

export type FaseKontrol = 'tutup' | 'kontrol' | 'daftar'
export type TombolKontrol = 'sebelumnya' | 'putar' | 'berikutnya' | 'daftar'

/** Urutan tombol di overlay, kiri ke kanan. */
export const URUTAN_TOMBOL: readonly TombolKontrol[] = [
  'sebelumnya',
  'putar',
  'berikutnya',
  'daftar',
]

export type KeadaanKontrol = {
  fase: FaseKontrol
  /** Tombol yang sedang difokus pada fase `kontrol`. */
  fokus: TombolKontrol
  /** Baris yang disorot pada fase `daftar`. */
  pilih: number
}

export const KEADAAN_KONTROL_AWAL: KeadaanKontrol = {
  fase: 'tutup',
  fokus: 'putar',
  pilih: 0,
}

export type PerintahRemote =
  | 'ok'
  | 'kiri'
  | 'kanan'
  | 'atas'
  | 'bawah'
  | 'kembali'
  | 'putarJeda'
  | 'berikutnya'
  | 'sebelumnya'
  | 'bisu'

export type EfekKontrol =
  | { jenis: 'putarJeda' }
  | { jenis: 'berikutnya' }
  | { jenis: 'sebelumnya' }
  | { jenis: 'bisu' }
  | { jenis: 'lompat'; indeks: number }

export type KonteksKontrol = {
  /** Banyaknya surat di antrean. */
  jumlah: number
  /** Indeks surat yang sedang diputar. */
  indeksAktif: number
}

export type HasilKontrol = {
  keadaan: KeadaanKontrol
  efek: EfekKontrol | null
  /** Bila true, tombolnya dipakai overlay dan tidak boleh diteruskan peramban. */
  ditangani: boolean
}

/** Overlay menutup sendiri bila tak ada tombol yang ditekan selama ini. */
export const JEDA_TUTUP_KONTROL_MS = 5_000
/** Daftar surat dibaca lebih lama sebelum menutup sendiri. */
export const JEDA_TUTUP_DAFTAR_MS = 15_000

export function jedaTutupMs(fase: FaseKontrol): number | null {
  if (fase === 'kontrol') return JEDA_TUTUP_KONTROL_MS
  if (fase === 'daftar') return JEDA_TUTUP_DAFTAR_MS
  return null
}

const PETA_KEY = new Map<string, PerintahRemote>([
  ['Enter', 'ok'],
  [' ', 'ok'],
  ['ArrowLeft', 'kiri'],
  ['ArrowRight', 'kanan'],
  ['ArrowUp', 'atas'],
  ['ArrowDown', 'bawah'],
  ['Escape', 'kembali'],
  ['Backspace', 'kembali'],
  ['BrowserBack', 'kembali'],
  ['GoBack', 'kembali'],
  ['XF86Back', 'kembali'],
  ['MediaPlayPause', 'putarJeda'],
  ['MediaPlay', 'putarJeda'],
  ['MediaPause', 'putarJeda'],
  ['AudioPlay', 'putarJeda'],
  ['p', 'putarJeda'],
  ['P', 'putarJeda'],
  ['MediaTrackNext', 'berikutnya'],
  ['PageDown', 'berikutnya'],
  ['MediaTrackPrevious', 'sebelumnya'],
  ['PageUp', 'sebelumnya'],
  ['m', 'bisu'],
  ['M', 'bisu'],
  ['AudioVolumeMute', 'bisu'],
])

/** Remote Tizen dan webOS tidak mengisi `key` untuk tombol Back, hanya `keyCode`. */
const PETA_KODE = new Map<number, PerintahRemote>([
  [10009, 'kembali'],
  [461, 'kembali'],
])

export function petakanTombol(
  key: string,
  keyCode?: number,
): PerintahRemote | null {
  return (
    PETA_KEY.get(key) ??
    (keyCode === undefined ? undefined : PETA_KODE.get(keyCode)) ??
    null
  )
}

/**
 * Tombol yang bisa difokus. Ganti surat dan daftar baru berarti bila antrean
 * punya lebih dari satu surat.
 */
export function tombolTersedia(jumlah: number): readonly TombolKontrol[] {
  return jumlah > 1 ? URUTAN_TOMBOL : ['putar']
}

const diabaikan = (keadaan: KeadaanKontrol): HasilKontrol => ({
  keadaan,
  efek: null,
  ditangani: false,
})

const ditangani = (
  keadaan: KeadaanKontrol,
  efek: EfekKontrol | null = null,
): HasilKontrol => ({ keadaan, efek, ditangani: true })

const bukaKontrol = (k: KeadaanKontrol): KeadaanKontrol => ({
  fase: 'kontrol',
  fokus: 'putar',
  pilih: k.pilih,
})

export function reduksiKontrol(
  k: KeadaanKontrol,
  perintah: PerintahRemote,
  { jumlah, indeksAktif }: KonteksKontrol,
): HasilKontrol {
  // Tombol media dan pintasan bekerja di fase apa pun, dan memunculkan
  // overlay supaya hasilnya terlihat.
  if (perintah === 'bisu') return ditangani(k, { jenis: 'bisu' })
  if (perintah === 'putarJeda') {
    return ditangani(k.fase === 'tutup' ? bukaKontrol(k) : k, {
      jenis: 'putarJeda',
    })
  }
  if (perintah === 'berikutnya' || perintah === 'sebelumnya') {
    return ditangani(
      k.fase === 'tutup' ? bukaKontrol(k) : k,
      jumlah > 1 ? { jenis: perintah } : null,
    )
  }

  if (k.fase === 'tutup') {
    return perintah === 'kembali' ? diabaikan(k) : ditangani(bukaKontrol(k))
  }

  if (k.fase === 'daftar') {
    switch (perintah) {
      case 'atas':
        return ditangani({ ...k, pilih: Math.max(0, k.pilih - 1) })
      case 'bawah':
        return ditangani({
          ...k,
          pilih: Math.max(0, Math.min(jumlah - 1, k.pilih + 1)),
        })
      case 'ok':
        return ditangani(
          { fase: 'kontrol', fokus: 'putar', pilih: k.pilih },
          { jenis: 'lompat', indeks: k.pilih },
        )
      case 'kembali':
      case 'kiri':
        return ditangani({ ...k, fase: 'kontrol', fokus: 'daftar' })
      default:
        return ditangani(k)
    }
  }

  const tersedia = tombolTersedia(jumlah)
  const fokus = tersedia.includes(k.fokus) ? k.fokus : 'putar'
  switch (perintah) {
    case 'kiri':
    case 'kanan': {
      const ke = tersedia.indexOf(fokus) + (perintah === 'kanan' ? 1 : -1)
      const baru = tersedia[Math.min(Math.max(ke, 0), tersedia.length - 1)]
      return ditangani({ ...k, fokus: baru ?? 'putar' })
    }
    case 'ok':
      return aktifkanTombol({ ...k, fokus }, indeksAktif)
    case 'kembali':
      return ditangani({ ...k, fase: 'tutup' })
    default:
      return diabaikan(k)
  }
}

/** Menekan tombol yang sedang difokus pada fase `kontrol`. */
function aktifkanTombol(k: KeadaanKontrol, indeksAktif: number): HasilKontrol {
  switch (k.fokus) {
    case 'sebelumnya':
      return ditangani(k, { jenis: 'sebelumnya' })
    case 'berikutnya':
      return ditangani(k, { jenis: 'berikutnya' })
    case 'daftar':
      return ditangani({ fase: 'daftar', fokus: 'daftar', pilih: indeksAktif })
    default:
      return ditangani(k, { jenis: 'putarJeda' })
  }
}
