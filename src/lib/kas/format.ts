export const JUMLAH_MAKS = 9_999_999_999_999

function kelompok(digit: string): string {
  return digit.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

function ambilDigit(teks: string): string {
  return teks.replace(/\D/g, '')
}

/**
 * Koma (format id-ID) memisahkan pecahan: "1.500.000,00". Digit sebelum koma
 * pertama adalah bagian bulat; digit sesudahnya adalah pecahan.
 */
function pecah(teks: string): { bulat: string; pecahan: string | null } {
  const koma = teks.indexOf(',')
  if (koma === -1) return { bulat: ambilDigit(teks), pecahan: null }
  return {
    bulat: ambilDigit(teks.slice(0, koma)),
    pecahan: ambilDigit(teks.slice(koma + 1)),
  }
}

export function formatRupiah(n: number): string {
  const mutlak = Math.abs(Math.trunc(n))
  return `${n < 0 ? '-' : ''}Rp ${kelompok(String(mutlak))}`
}

/**
 * Untuk kolom jumlah yang diformat saat mengetik. Pecahan sengaja tidak dibuang:
 * ketikan "1500,50" tampil apa adanya dan ditolak `parseJumlah`, bukan diam-diam
 * menjadi 150.050.
 */
export function formatRibuan(teks: string): string {
  const { bulat, pecahan } = pecah(teks)
  const hasil = kelompok(bulat.replace(/^0+(?=\d)/, ''))
  return pecahan === null ? hasil : `${hasil},${pecahan}`
}

/** Bagian bulat bila teks adalah angka bulat (pecahan nol diterima), selain itu null. */
function bacaBulat(teks: string): number | null {
  const { bulat, pecahan } = pecah(teks)
  if (bulat.length === 0) return null
  if (pecahan !== null && /[1-9]/.test(pecahan)) return null
  return Number(bulat)
}

/**
 * Rupiah itu bulat: pecahan nol ("1.500.000,00", hasil tempelan mutasi bank)
 * diterima, pecahan bukan nol atau format Inggris ("1,500,000.00") ditolak.
 */
export function parseJumlah(teks: string): number | null {
  const n = bacaBulat(teks)
  return n === null || n > JUMLAH_MAKS ? null : n
}

const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

/** Format "YYYY-MM" menjadi "Desember 2026". */
export function formatBulanPanjang(bulan: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(bulan)
  if (!m) return bulan
  const indeks = Number(m[2]) - 1
  const nama = BULAN_PANJANG[indeks]
  return nama ? `${nama} ${m[1]}` : bulan
}

/** Angka bulat yang valid tetapi melewati `JUMLAH_MAKS` (mis. 14 digit). */
export function jumlahMelebihiBatas(teks: string): boolean {
  const n = bacaBulat(teks)
  return n !== null && n > JUMLAH_MAKS
}
