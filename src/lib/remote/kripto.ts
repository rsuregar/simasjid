import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto'

const ALFABET_PAIRING = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const PANJANG_KODE_PAIRING = 6

export function buatKodePairing(): string {
  const bytes = randomBytes(PANJANG_KODE_PAIRING)
  let out = ''
  for (let i = 0; i < PANJANG_KODE_PAIRING; i++) {
    out += ALFABET_PAIRING[bytes[i] % ALFABET_PAIRING.length]
  }
  return out
}

export function buatTokenAcak(jumlahByte = 32): string {
  return randomBytes(jumlahByte).toString('base64url')
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

export function cocokHashToken(token: string, hashHex: string): boolean {
  const aktual = Buffer.from(hashToken(token), 'hex')
  const target = Buffer.from(hashHex, 'hex')
  if (aktual.length !== target.length) return false
  return timingSafeEqual(aktual, target)
}

function kunciEnkripsi(secret = process.env.BETTER_AUTH_SECRET): Buffer {
  const bahan =
    secret && secret.length > 0
      ? secret
      : 'simasjid-dev-fallback-secret-untuk-uji-unit'
  return createHash('sha256')
    .update(`simasjid:remote-token:${bahan}`, 'utf8')
    .digest()
}

export function enkripsiToken(plaintext: string, secret?: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', kunciEnkripsi(secret), iv)
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${enc.toString('base64url')}`
}

export function dekripsiToken(
  ciphertext: string,
  secret?: string,
): string | null {
  const bagian = ciphertext.split('.')
  if (bagian.length !== 3) return null
  try {
    const iv = Buffer.from(bagian[0], 'base64url')
    const tag = Buffer.from(bagian[1], 'base64url')
    const data = Buffer.from(bagian[2], 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', kunciEnkripsi(secret), iv)
    decipher.setAuthTag(tag)
    const dec = Buffer.concat([decipher.update(data), decipher.final()])
    return dec.toString('utf8')
  } catch {
    return null
  }
}
