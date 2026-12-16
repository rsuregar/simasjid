import { describe, expect, it } from 'vitest'
import {
  ekstrakUrlMediaOffline,
  hitungIntervalSinyalMs,
  INTERVAL_SESI_AKTIF_MS,
  INTERVAL_SIAGA_BAWAAN_MS,
  normalisasiUrlServer,
} from '../src/sinyal'

describe('sinyal adaptif & ekstraksi media offline 7 hari', () => {
  it('memakai 2 detik saat sesi remote aktif dan kembali 15 detik saat siaga', () => {
    const now = 1_000_000
    expect(hitungIntervalSinyalMs(null, now)).toBe(INTERVAL_SIAGA_BAWAAN_MS)
    expect(hitungIntervalSinyalMs(now - 1000, now)).toBe(
      INTERVAL_SIAGA_BAWAAN_MS,
    )
    expect(hitungIntervalSinyalMs(now + 60_000, now)).toBe(
      INTERVAL_SESI_AKTIF_MS,
    )
    expect(hitungIntervalSinyalMs(null, now, 30_000)).toBe(30_000)
  })

  it('mengekstrak seluruh URL audio murottal (bebas CORS), poster, QRIS, dan foto latar secara unik', () => {
    const urls = ekstrakUrlMediaOffline(
      {
        masjid: { fotoLatarUrl: '/api/media/latar.webp' },
        qris: { url: 'https://blob.example/qris.png' },
        programDonasi: [
          { qris: { url: 'https://blob.example/qris-donasi.png' } },
          { qris: null },
        ],
        tayangan: [
          { gambarUrl: 'https://blob.example/poster1.webp' },
          { gambarUrl: null },
        ],
        siaran: [
          {
            jenis: 'murottal',
            audioUrl: 'https://cdn.equran.id/audio-full/Misyari/018.mp3',
            daftar: [
              { audioUrl: 'https://cdn.equran.id/audio-full/Misyari/018.mp3' },
              { audioUrl: 'https://cdn.equran.id/audio-full/Misyari/036.mp3' },
            ],
          },
          {
            jenis: 'youtube',
            audioUrl: 'https://ignored.example/x.mp3',
          },
        ],
      },
      'https://masjid.vercel.app/',
    )

    expect(urls).toEqual([
      'https://masjid.vercel.app/api/media/latar.webp',
      'https://blob.example/qris.png',
      'https://blob.example/qris-donasi.png',
      'https://blob.example/poster1.webp',
      'https://cdn.equran.id/audio-full/Misyari/018.mp3',
      'https://cdn.equran.id/audio-full/Misyari/036.mp3',
    ])
  })

  it('menormalisasi URL server masjid dengan aman', () => {
    expect(normalisasiUrlServer('masjid-alakhyar.vercel.app/')).toBe(
      'https://masjid-alakhyar.vercel.app',
    )
    expect(normalisasiUrlServer('http://localhost:3000///')).toBe(
      'http://localhost:3000',
    )
    expect(normalisasiUrlServer('')).toBeNull()
  })
})
