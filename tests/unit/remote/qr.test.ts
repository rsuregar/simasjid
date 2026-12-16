import { describe, expect, it } from 'vitest'
import { parsePayloadQrPairing } from '#/lib/remote/qr'

describe('parsePayloadQrPairing (/remote PWA)', () => {
  it('memparse payload JSON QR dari Android TV', () => {
    const raw = JSON.stringify({
      v: 1,
      serverUrl: 'https://masjid.vercel.app/',
      kode: 'a7k9m2',
    })
    expect(parsePayloadQrPairing(raw)).toEqual({
      kode: 'A7K9M2',
      serverUrl: 'https://masjid.vercel.app',
    })
  })

  it('memparse tautan ?kode= dan kode polos 6 karakter', () => {
    expect(
      parsePayloadQrPairing('https://masjid.vercel.app/remote?kode=X9Y8Z7'),
    ).toEqual({
      kode: 'X9Y8Z7',
      serverUrl: 'https://masjid.vercel.app',
    })
    expect(parsePayloadQrPairing('m2n3p4')).toEqual({ kode: 'M2N3P4' })
  })

  it('menolak payload tidak valid', () => {
    expect(parsePayloadQrPairing('')).toBeNull()
    expect(parsePayloadQrPairing('ABC')).toBeNull()
    expect(parsePayloadQrPairing('{"kode":"BAD!@#"}')).toBeNull()
  })
})
