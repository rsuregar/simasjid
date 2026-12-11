export const JUMLAH_MAKS = 9_999_999_999_999

function kelompok(digit: string): string {
  return digit.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Rupiah itu bulat: bagian desimal setelah koma (format id-ID, mis. tempelan
 * mutasi bank "1.500.000,00") dibuang, supaya tidak menjadi 100 kali lipat.
 */
function digitBulat(teks: string): string {
  const koma = teks.indexOf(',')
  return (koma === -1 ? teks : teks.slice(0, koma)).replace(/\D/g, '')
}

export function formatRupiah(n: number): string {
  const mutlak = Math.abs(Math.trunc(n))
  return `${n < 0 ? '-' : ''}Rp ${kelompok(String(mutlak))}`
}

export function formatRibuan(teks: string): string {
  return kelompok(digitBulat(teks).replace(/^0+(?=\d)/, ''))
}

export function parseJumlah(teks: string): number | null {
  const digit = digitBulat(teks)
  if (digit.length === 0) return null
  const n = Number(digit)
  return n > JUMLAH_MAKS ? null : n
}
