export type PayloadQrPairing = {
  kode: string
  serverUrl?: string
}

const POLA_KODE_PAIRING = /^[A-Z0-9]{6}$/

/**
 * Membaca hasil pindai QR pairing dari kamera HP pada `/remote` PWA.
 * Mendukung payload JSON (`{"v":1,"serverUrl":"...","kode":"A7K9M2"}`),
 * tautan `?kode=A7K9M2`, maupun kode polos 6 karakter.
 */
export function parsePayloadQrPairing(teks: string): PayloadQrPairing | null {
  const bersih = teks.trim()
  if (!bersih) return null

  if (bersih.startsWith('{')) {
    try {
      const obj = JSON.parse(bersih) as {
        kode?: unknown
        serverUrl?: unknown
      }
      if (typeof obj.kode === 'string') {
        const kode = obj.kode.trim().toUpperCase()
        if (POLA_KODE_PAIRING.test(kode)) {
          const serverUrl =
            typeof obj.serverUrl === 'string' &&
            /^https?:\/\//i.test(obj.serverUrl.trim())
              ? obj.serverUrl.trim().replace(/\/+$/, '')
              : undefined
          return { kode, ...(serverUrl ? { serverUrl } : {}) }
        }
      }
    } catch {
      return null
    }
    return null
  }

  if (bersih.startsWith('http://') || bersih.startsWith('https://')) {
    try {
      const u = new URL(bersih)
      const qKode = (u.searchParams.get('kode') ?? '').trim().toUpperCase()
      if (POLA_KODE_PAIRING.test(qKode)) {
        return {
          kode: qKode,
          serverUrl: `${u.protocol}//${u.host}`,
        }
      }
    } catch {
      return null
    }
    return null
  }

  const kandidat = bersih.toUpperCase()
  if (POLA_KODE_PAIRING.test(kandidat)) {
    return { kode: kandidat }
  }
  return null
}
