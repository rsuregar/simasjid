import { KATA_SANDI_MINIMAL } from './peran'

/** Alfanumerik tanpa karakter ambigu (0, O, 1, l, I) agar mudah dibaca/disampaikan. */
export const ABJAD_SANDI_ACAK =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

export const PANJANG_SANDI_ACAK = 14

/**
 * Membuat sandi acak dengan `crypto.getRandomValues` dan rejection sampling
 * agar setiap karakter berpeluang sama (tanpa bias modulo).
 */
export function buatSandiAcak(panjang = PANJANG_SANDI_ACAK): string {
  const batas = 256 - (256 % ABJAD_SANDI_ACAK.length)
  let hasil = ''
  while (hasil.length < panjang) {
    const bufer = new Uint8Array(panjang * 2)
    crypto.getRandomValues(bufer)
    for (const b of bufer) {
      if (b >= batas) continue
      hasil += ABJAD_SANDI_ACAK[b % ABJAD_SANDI_ACAK.length]
      if (hasil.length === panjang) break
    }
  }
  return hasil
}

/** Pesan galat untuk pasangan kata sandi + ulangannya, atau null bila valid. */
export function galatKonfirmasiSandi(
  sandi: string,
  ulang: string,
): string | null {
  if (sandi.length < KATA_SANDI_MINIMAL) {
    return `Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`
  }
  if (sandi !== ulang) return 'Kata sandi dan ulangannya tidak sama'
  return null
}
