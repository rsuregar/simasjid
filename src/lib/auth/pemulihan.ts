import { createHash, timingSafeEqual } from 'node:crypto'
import { KATA_SANDI_MINIMAL, punyaPeran } from './peran'

export type DepsPemulihan = {
  /** Nilai `PEMULIHAN_TOKEN`; kosong berarti fitur dimatikan. */
  tokenEnv: string | undefined
  /** Peran pengguna, atau `null` bila pengguna tidak ada. */
  cariPeran: (userId: string) => Promise<string[] | null>
  aturKataSandi: (userId: string, kataSandi: string) => Promise<void>
}

// Digest dulu supaya timingSafeEqual tidak melempar (panjang beda) dan tidak
// membocorkan panjang token.
function samaAman(a: string, b: string): boolean {
  const h = (s: string) => createHash('sha256').update(s).digest()
  return timingSafeEqual(h(a), h(b))
}

export async function jalankanPemulihan(
  {
    token,
    userId,
    kataSandi,
  }: { token: string; userId: string; kataSandi: string },
  deps: DepsPemulihan,
): Promise<void> {
  if (!deps.tokenEnv) throw new Error('Pemulihan tidak aktif')
  if (!samaAman(token, deps.tokenEnv)) throw new Error('Token pemulihan salah')
  if (kataSandi.length < KATA_SANDI_MINIMAL)
    throw new Error(`Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`)
  const peran = await deps.cariPeran(userId)
  // Pemulihan hanya untuk admin; status nonaktif tidak relevan untuk reset.
  if (!peran || !punyaPeran({ peran, nonaktifPada: null }, 'admin'))
    throw new Error('Pengguna bukan admin')
  await deps.aturKataSandi(userId, kataSandi)
  console.warn('[pemulihan] kata sandi admin diatur ulang', userId)
}
