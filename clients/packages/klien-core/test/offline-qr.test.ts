import { describe, expect, it } from 'vitest'
import { hitungJadwalKemenagLokal, terapkanKoreksiOffline } from '../src/jadwal'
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
    expect(siang.perkiraanLokal).toBe(false)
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
    expect(malam.perkiraanLokal).toBe(false)
    expect(malam.berikutnya).toEqual({
      nama: 'Subuh',
      jam: '04:31',
      hitungMundur: '06:31:00',
    })
  })

  it('menghitung jadwal Kemenag lokal + koreksiMenit saat cache >36 hari habis dan tidak memakai daftar[0]', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: 'Asia/Makassar',
        koreksiMenit: { subuh: 2, maghrib: -1 },
      },
      jadwal: [
        {
          tanggal: '2026-11-01',
          subuh: '01:01',
          terbit: '02:02',
          dzuhur: '03:03',
          ashar: '04:04',
          maghrib: '05:05',
          isya: '06:06',
        },
      ],
    }

    const r = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2027-01-25T10:00:00+08:00'),
    )
    const harap = terapkanKoreksiOffline(
      hitungJadwalKemenagLokal(
        '2027-01-25',
        -5.147665,
        119.432732,
        'Asia/Makassar',
      ),
      { subuh: 2, maghrib: -1 },
    )

    expect(r.perkiraanLokal).toBe(true)
    expect(r.jadwalHariIni).toEqual(harap)
    expect(r.jadwalHariIni?.subuh).not.toBe('01:01')
    expect(r.berikutnya?.nama).toBe('Dzuhur')
  })

  it('menolak fallback daftar[0] dan mengembalikan jadwalHariIni null bila cache habis tanpa koordinat', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Lama',
        zonaWaktu: 'Asia/Makassar',
      },
      jadwal: [
        {
          tanggal: '2026-11-01',
          subuh: '01:01',
          terbit: '02:02',
          dzuhur: '03:03',
          ashar: '04:04',
          maghrib: '05:05',
          isya: '06:06',
        },
      ],
    }

    const r = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-20T10:00:00+08:00'),
    )

    expect(r.jadwalHariIni).toBeNull()
    expect(r.perkiraanLokal).toBe(false)
    expect(r.berikutnya).toBeNull()
  })

  it('hitungJadwalKemenagLokal tidak bergantung pada TZ runtime perangkat', () => {
    const tzAwal = process.env.TZ
    try {
      process.env.TZ = 'UTC'
      const utc = hitungJadwalKemenagLokal(
        '2026-12-19',
        -6.2088,
        106.8456,
        'Asia/Jakarta',
      )
      process.env.TZ = 'America/Los_Angeles'
      const la = hitungJadwalKemenagLokal(
        '2026-12-19',
        -6.2088,
        106.8456,
        'Asia/Jakarta',
      )
      expect(la).toEqual(utc)
    } finally {
      if (tzAwal === undefined) delete process.env.TZ
      else process.env.TZ = tzAwal
    }
  })

  it('perkiraanLokal tetap false di hari terakhir cache bila koordinat belum tersimpan', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Lama',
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
      ],
    }

    const r = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-16T22:00:00+08:00'),
    )
    expect(r.perkiraanLokal).toBe(false)
    expect(r.jadwalHariIni?.tanggal).toBe('2026-12-16')
    expect(r.berikutnya).toBeNull()
  })

  it('hari terakhir cache dengan koordinat menghitung Subuh besok setelah Isya', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Al Akhyar',
        lat: -5.147665,
        lng: 119.432732,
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
      ],
    }

    const besok = hitungJadwalKemenagLokal(
      '2026-12-17',
      -5.147665,
      119.432732,
      'Asia/Makassar',
    )
    const r = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-16T22:00:00+08:00'),
    )
    expect(r.perkiraanLokal).toBe(true)
    expect(r.berikutnya?.nama).toBe('Subuh')
    expect(r.berikutnya?.jam).toBe(besok.subuh)
  })

  it('terapkanKoreksiOffline merambatkan koreksi terbit ke dhuha dan imsak=0 ke subuh', () => {
    const dasar = hitungJadwalKemenagLokal(
      '2026-12-19',
      -6.2088,
      106.8456,
      'Asia/Jakarta',
    )
    const dikoreksi = terapkanKoreksiOffline(dasar, {
      subuh: 3,
      terbit: -2,
      imsak: 0,
    })

    const keMenit = (s: string) => {
      const [h, m] = s.split(':').map(Number)
      return h * 60 + m
    }
    expect(keMenit(dikoreksi.subuh) - keMenit(dasar.subuh)).toBe(3)
    expect(keMenit(dikoreksi.imsak!) - keMenit(dasar.imsak!)).toBe(3)
    expect(keMenit(dikoreksi.terbit) - keMenit(dasar.terbit)).toBe(-2)
    expect(keMenit(dikoreksi.dhuha!) - keMenit(dasar.dhuha!)).toBe(-2)
  })

  it('zonaWaktu tak valid di snapshot jatuh ke Asia/Jakarta tanpa error', () => {
    const snapshot = {
      masjid: {
        nama: 'Masjid Test',
        zonaWaktu: 'Invalid/Zone',
      },
      jadwal: [],
    }
    const r = hitungRingkasanOfflineTv(
      snapshot,
      Date.parse('2026-12-19T17:00:00Z'),
    )
    expect(r.jamTeks).toBe('00:00')
  })
})
