import { createHash, timingSafeEqual } from 'node:crypto'
import { KATA_SANDI_MINIMAL, punyaPeran } from './peran'
import {
  PESAN_TERLALU_BANYAK,
  PESAN_TOKEN_PENDEK,
  tokenPemulihanValid,
} from './pesan-pemulihan'

export type PembatasPercobaan = {
  /** Apakah masih boleh mencoba (belum melewati batas gagal di jendela). */
  boleh: () => boolean
  catatGagal: () => void
}

/** Pembatas gagal-percobaan per instance, dalam memori. `sekarang` bisa disuntik. */
export function buatPembatas(
  maks = 5,
  jendelaMs = 15 * 60_000,
  sekarang: () => number = Date.now,
): PembatasPercobaan {
  let gagal: number[] = []
  const segarkan = () => {
    const batas = sekarang() - jendelaMs
    gagal = gagal.filter((t) => t > batas)
  }
  return {
    boleh: () => (segarkan(), gagal.length < maks),
    catatGagal: () => {
      segarkan()
      gagal.push(sekarang())
    },
  }
}

export const pembatasPemulihan = buatPembatas()
export const tundaNyata = (ms: number) =>
  new Promise<void>((selesai) => setTimeout(selesai, ms))
export const TUNDA_GAGAL_MS = 500

export type DepsPemulihan = {
  /** Nilai `PEMULIHAN_TOKEN`; kosong berarti fitur dimatikan. */
  tokenEnv: string | undefined
  /** Peran pengguna, atau `null` bila pengguna tidak ada. */
  cariPeran: (userId: string) => Promise<string[] | null>
  aturKataSandi: (userId: string, kataSandi: string) => Promise<void>
  pembatas: PembatasPercobaan
  /** Jeda setelah token salah (memperlambat tebakan). */
  tunda: (ms: number) => Promise<void>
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
  if (!tokenPemulihanValid(deps.tokenEnv)) throw new Error(PESAN_TOKEN_PENDEK)
  if (!deps.pembatas.boleh()) throw new Error(PESAN_TERLALU_BANYAK)
  if (!samaAman(token, deps.tokenEnv)) {
    deps.pembatas.catatGagal()
    await deps.tunda(TUNDA_GAGAL_MS)
    throw new Error('Token pemulihan salah')
  }
  if (kataSandi.length < KATA_SANDI_MINIMAL)
    throw new Error(`Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`)
  const peran = await deps.cariPeran(userId)
  // Pemulihan hanya untuk admin; status nonaktif tidak relevan untuk reset.
  if (!peran || !punyaPeran({ peran, nonaktifPada: null }, 'admin'))
    throw new Error('Pengguna bukan admin')
  await deps.aturKataSandi(userId, kataSandi)
  console.warn('[pemulihan] kata sandi admin diatur ulang', userId)
}
