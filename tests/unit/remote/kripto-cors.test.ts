import { beforeEach, describe, expect, it } from 'vitest'
import { headerCorsRemote } from '#/lib/remote/cors'
import {
  buatKodePairing,
  buatTokenAcak,
  cocokHashToken,
  dekripsiToken,
  enkripsiToken,
  hashToken,
} from '#/lib/remote/kripto'
import { periksaBatasLaju, resetBatasLaju } from '#/lib/remote/rate-limit'

describe('remote TV: kripto, rate-limit, dan CORS', () => {
  beforeEach(() => {
    resetBatasLaju()
  })

  it('kode pairing 6 karakter tanpa huruf/angka ambigu 0 O I 1', () => {
    for (let i = 0; i < 40; i++) {
      const kode = buatKodePairing()
      expect(kode).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/)
    }
  })

  it('enkripsi dan dekripsi AES-256-GCM bersifat bolak-balik dan menolak kunci salah', () => {
    const token = buatTokenAcak(32)
    const enc = enkripsiToken(token, 'rahasia-panjang-uji-minimal-32-karakter')
    expect(enc).not.toContain(token)
    expect(dekripsiToken(enc, 'rahasia-panjang-uji-minimal-32-karakter')).toBe(
      token,
    )
    expect(dekripsiToken(enc, 'kunci-berbeda')).toBeNull()
    expect(cocokHashToken(token, hashToken(token))).toBe(true)
    expect(cocokHashToken('salah', hashToken(token))).toBe(false)
  })

  it('rate limiter menahan permintaan berlebih lalu membuka lagi setelah jendela lewat', () => {
    const t0 = 1_000_000
    expect(periksaBatasLaju('k1', 2, 60_000, t0).diizinkan).toBe(true)
    expect(periksaBatasLaju('k1', 2, 60_000, t0 + 1000).diizinkan).toBe(true)
    const blok = periksaBatasLaju('k1', 2, 60_000, t0 + 2000)
    expect(blok.diizinkan).toBe(false)
    expect(blok.ulangSetelahDetik).toBeGreaterThan(0)
    expect(periksaBatasLaju('k1', 2, 60_000, t0 + 61_000).diizinkan).toBe(true)
  })

  it('header CORS mengizinkan capacitor://localhost dan origin terdaftar, menolak origin asing', () => {
    const capReq = new Request('https://masjid.example/api/remote/perangkat', {
      headers: { origin: 'capacitor://localhost' },
    })
    expect(headerCorsRemote(capReq)['Access-Control-Allow-Origin']).toBe(
      'capacitor://localhost',
    )

    const envReq = new Request('https://masjid.example/api/remote/perangkat', {
      headers: { origin: 'https://remote.masjid.id' },
    })
    expect(
      headerCorsRemote(envReq, 'https://remote.masjid.id')[
        'Access-Control-Allow-Origin'
      ],
    ).toBe('https://remote.masjid.id')

    const asingReq = new Request(
      'https://masjid.example/api/remote/perangkat',
      { headers: { origin: 'https://jahat.example' } },
    )
    expect(
      headerCorsRemote(asingReq, 'https://remote.masjid.id')[
        'Access-Control-Allow-Origin'
      ],
    ).toBeUndefined()
  })
})
