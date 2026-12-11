const MAKS = 9_999_999_999_999

function kelompok(digit: string): string {
  return digit.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function formatRupiah(n: number): string {
  const mutlak = Math.abs(Math.trunc(n))
  return `${n < 0 ? '-' : ''}Rp ${kelompok(String(mutlak))}`
}

export function formatRibuan(teks: string): string {
  const digit = teks.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  return kelompok(digit)
}

export function parseJumlah(teks: string): number | null {
  const digit = teks.replace(/\D/g, '')
  if (digit.length === 0) return null
  const n = Number(digit)
  return n > MAKS ? null : n
}
