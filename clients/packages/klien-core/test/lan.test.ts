import { describe, expect, it } from 'vitest'
import {
  formatStringTandatanganLan,
  hitungHmacSha256Hex,
  PelacakNonceLan,
  verifikasiPermintaanLan,
} from '../src/lan'

describe('Protokol LAN Direct (HMAC-SHA256 + anti-replay)', () => {
  const secret = 'kunci-lan-rahasia-256-bit-simasjid-uji'
  const bodyJson = JSON.stringify({ jenis: 'putar_jeda', payload: {} })
  const nowMs = 1_797_469_000_000

  it('menerima permintaan bertanda tangan sah dalam jendela waktu', async () => {
    const nonce = 'nonce-unik-123456'
    const sig = await hitungHmacSha256Hex(
      secret,
      formatStringTandatanganLan(nowMs, nonce, bodyJson),
    )
    const pelacak = new PelacakNonceLan()

    const hasil = await verifikasiPermintaanLan({
      secret,
      timestampMs: nowMs,
      nonce,
      signatureHex: sig,
      bodyJson,
      pelacakNonce: pelacak,
      nowMs: nowMs + 5_000,
    })
    expect(hasil).toEqual({ sah: true })

    // Replay nonce yang sama wajib ditolak
    const ulang = await verifikasiPermintaanLan({
      secret,
      timestampMs: nowMs,
      nonce,
      signatureHex: sig,
      bodyJson,
      pelacakNonce: pelacak,
      nowMs: nowMs + 6_000,
    })
    expect(ulang).toEqual({ sah: false, alasan: 'replay_nonce' })
  })

  it('menolak payload diubah, kunci salah, atau timestamp kedaluwarsa', async () => {
    const nonce = 'nonce-kedua-789012'
    const sig = await hitungHmacSha256Hex(
      secret,
      formatStringTandatanganLan(nowMs, nonce, bodyJson),
    )

    expect(
      await verifikasiPermintaanLan({
        secret,
        timestampMs: nowMs,
        nonce,
        signatureHex: sig,
        bodyJson: JSON.stringify({ jenis: 'muat_ulang', payload: {} }),
        nowMs,
      }),
    ).toEqual({ sah: false, alasan: 'tanda_tangan_tidak_cocok' })

    expect(
      await verifikasiPermintaanLan({
        secret: 'kunci-salah',
        timestampMs: nowMs,
        nonce,
        signatureHex: sig,
        bodyJson,
        nowMs,
      }),
    ).toEqual({ sah: false, alasan: 'tanda_tangan_tidak_cocok' })

    expect(
      await verifikasiPermintaanLan({
        secret,
        timestampMs: nowMs - 45_000,
        nonce,
        signatureHex: sig,
        bodyJson,
        nowMs,
      }),
    ).toEqual({ sah: false, alasan: 'timestamp_kedaluwarsa' })
  })
})
