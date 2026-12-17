/**
 * Protokol LAN Direct Fase TV-4 (mDNS/NSD `_simasjid-tv._tcp.` + HMAC-SHA256).
 * Mencegah pihak tak berwenang di Wi-Fi jamaah mengirim perintah palsu atau replay attack.
 */

export const PORT_LAN_DIRECT_DEFAULT = 48910
export const TIPE_LAYANAN_MDNS = '_simasjid-tv._tcp.'
export const JENDELA_WAKTU_LAN_MS = 30_000

export type PerangkatLanTerdeteksi = {
  deviceId: string
  nama: string
  host: string
  port: number
}

export function formatStringTandatanganLan(
  timestampMs: number,
  nonce: string,
  bodyJson: string,
): string {
  return `${timestampMs}.${nonce}.${bodyJson}`
}

function bytesKeHex(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, '0')
  }
  return out
}

export function cocokHexKonstan(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export async function hitungHmacSha256Hex(
  secret: string,
  pesan: string,
): Promise<string> {
  const enc = new TextEncoder()
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(pesan),
  )
  return bytesKeHex(new Uint8Array(sig))
}

export class PelacakNonceLan {
  private readonly seen = new Map<string, number>()

  constructor(
    private readonly jendelaMs: number = JENDELA_WAKTU_LAN_MS,
    private readonly maksEntri: number = 256,
  ) {}

  cekDanCatat(nonce: string, nowMs: number = Date.now()): boolean {
    for (const [k, exp] of this.seen) {
      if (exp <= nowMs) this.seen.delete(k)
    }
    if (this.seen.has(nonce)) return false
    if (this.seen.size >= this.maksEntri) {
      const oldest = this.seen.keys().next().value
      if (oldest !== undefined) this.seen.delete(oldest)
    }
    this.seen.set(nonce, nowMs + this.jendelaMs * 2)
    return true
  }
}

export async function verifikasiPermintaanLan(opsi: {
  secret: string
  timestampMs: number
  nonce: string
  signatureHex: string
  bodyJson: string
  pelacakNonce?: PelacakNonceLan
  nowMs?: number
}): Promise<{ sah: true } | { sah: false; alasan: string }> {
  const nowMs = opsi.nowMs ?? Date.now()
  if (
    !Number.isFinite(opsi.timestampMs) ||
    Math.abs(nowMs - opsi.timestampMs) > JENDELA_WAKTU_LAN_MS
  ) {
    return { sah: false, alasan: 'timestamp_kedaluwarsa' }
  }
  if (!opsi.nonce || opsi.nonce.length < 8 || opsi.nonce.length > 128) {
    return { sah: false, alasan: 'nonce_tidak_sah' }
  }
  const pesan = formatStringTandatanganLan(
    opsi.timestampMs,
    opsi.nonce,
    opsi.bodyJson,
  )
  const harapan = await hitungHmacSha256Hex(opsi.secret, pesan)
  if (!cocokHexKonstan(harapan, opsi.signatureHex.toLowerCase())) {
    return { sah: false, alasan: 'tanda_tangan_tidak_cocok' }
  }
  if (opsi.pelacakNonce && !opsi.pelacakNonce.cekDanCatat(opsi.nonce, nowMs)) {
    return { sah: false, alasan: 'replay_nonce' }
  }
  return { sah: true }
}
