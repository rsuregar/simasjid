import { describe, expect, it } from 'vitest'
import { hitungRingkasanOfflineTv } from '../src/offline'
import { buatPayloadQrPairing, parsePayloadQrPairing } from '../src/sinyal'

describe('QR pairing & layar cadangan offline Android TV', () => {
  it('buatPayloadQrPairing & parsePayloadQrPairing saling kompatibel', () => {
    const raw = buatPayloadQrPairing('https://masjid.vercel.app/', 'a7k9m2')
    const parsed = parsePayloadQrPairing(raw)
    expect(parsed).toEqual({
      kode: 'A7K9M2',
      serverUrl: 'https://masjid.vercel.app',
    })
  })

  it('parsePayloadQrPairing mendukung tautan ?kode= dan kode polos 6 karakter', () => {
    expect(
      parsePayloadQrPairing('https://masjid.id/remote?kode=b8n4p3'),
    ).toEqual({
      kode: 'B8N4P3',
      serverUrl: 'https://masjid.id',
    })
    expect(parsePayloadQrPairing('  c9d2e5  ')).toEqual({ kode: 'C9D2E5' })
    expect(parsePayloadQrPairing('terlalu-panjang')).toBeNull()
    expect(parsePayloadQrPairing('{"kode":"123"}')).toBeNull()
  })

  it('hitungRingkasanOfflineTv menghitung waktu berikutnya di siang hari dan bergulir ke Subuh besok', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Makassar',
        zonaWaktu: 'Asia/Makassar',
      },
      jadwal: [
        {
          tanggal: '2026-12-16',
          subuh: '04:30',
          terbit: '05:50',
          dzuhur: '12:00',
          ashar: '15:20',
          maghrib: '18:10',
          isya: '19:25',
        },
        {
          tanggal: '2026-12-17',
          subuh: '04:31',
          terbit: '05:51',
          dzuhur: '12:01',
          ashar: '15:21',
          maghrib: '18:11',
          isya: '19:26',
        },
      ],
    }

    // 14:20:00 WITA (+08:00) → menuju Ashar 15:20 (01:00:00)
    const siang = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-16T14:20:00+08:00'),
    )
    expect(siang.namaMasjid).toBe('Masjid Al Akhyar')
    expect(siang.jamTeks).toBe('14:20')
    expect(siang.berikutnya).toEqual({
      nama: 'Ashar',
      jam: '15:20',
      hitungMundur: '01:00:00',
    })

    // 22:00:00 WITA → menuju Subuh besok 04:31 (06:31:00)
    const malam = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-16T22:00:00+08:00'),
    )
    expect(malam.berikutnya).toEqual({
      nama: 'Subuh',
      jam: '04:31',
      hitungMundur: '06:31:00',
    })
  })
})
