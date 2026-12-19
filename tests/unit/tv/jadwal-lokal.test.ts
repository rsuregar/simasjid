import { describe, expect, it } from 'vitest'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import { jadwalDenganPerkiraan } from '#/lib/tv/jadwal-lokal'
import type { TvSnapshot } from '#/lib/tv/snapshot'

function buatHari(
  tanggal: string,
  tambahan: Partial<JadwalHari> = {},
): JadwalHari {
  return {
    tanggal,
    imsak: '04:12',
    subuh: '04:22',
    terbit: '05:40',
    dhuha: '06:05',
    dzuhur: '11:58',
    ashar: '15:22',
    maghrib: '18:12',
    isya: '19:27',
    sumber: 'kemenag',
    ...tambahan,
  }
}

function buatSnapshot(tambahan: Partial<TvSnapshot> = {}): TvSnapshot {
  return {
    versi: 1,
    generatedAt: '2026-12-10T00:00:00.000Z',
    masjid: {
      nama: 'Masjid Al Akhyar',
      alamat: 'Kota Makassar',
      lat: -5.147665,
      lng: 119.432732,
      zonaWaktu: 'Asia/Makassar',
      koreksiHijriah: 0,
      tema: 'zaitun',
      ...tambahan.masjid,
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: '',
      ...tambahan.pengaturan,
    },
    jadwal: tambahan.jadwal ?? [buatHari('2026-12-10'), buatHari('2026-12-11')],
    ramadan: null,
  }
}

describe('jadwalDenganPerkiraan', () => {
  it('memakai snapshot dan perkiraanLokal false ketika hariIni dan besok ada (meski kemarin absen)', () => {
    const snap = buatSnapshot()
    const hasil = jadwalDenganPerkiraan(snap, '2026-12-10')

    expect(hasil.perkiraanLokal).toBe(false)
    expect(hasil.hariIni.tanggal).toBe('2026-12-10')
    expect(hasil.hariIni.sumber).toBe('kemenag')
    expect(hasil.besok.tanggal).toBe('2026-12-11')
    expect(hasil.kemarin.tanggal).toBe('2026-12-09')
    expect(hasil.kemarin.sumber).toBe('hitung')
  })

  it('menghitung hari yang hilang beserta koreksiMenit dan tidak pernah memakai jadwal[0]', () => {
    const snap = buatSnapshot({
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Kota Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: 'Asia/Makassar',
        koreksiHijriah: 0,
        koreksiMenit: { subuh: 2, maghrib: -1 },
        tema: 'zaitun',
      },
      jadwal: [buatHari('2026-11-01', { subuh: '01:01', maghrib: '23:23' })],
    })

    const hasil = jadwalDenganPerkiraan(snap, '2026-12-15')
    const harap = terapkanKoreksi(
      hitungJadwal('2026-12-15', -5.147665, 119.432732, 'Asia/Makassar'),
      { subuh: 2, maghrib: -1 },
    )

    expect(hasil.perkiraanLokal).toBe(true)
    expect(hasil.hariIni).toEqual(harap)
    expect(hasil.hariIni.subuh).not.toBe('01:01')
    expect(hasil.besok.tanggal).toBe('2026-12-16')
    expect(hasil.besok.sumber).toBe('hitung')
  })

  it('menandai perkiraanLokal true bila hanya besok yang hilang', () => {
    const snap = buatSnapshot({
      jadwal: [buatHari('2026-12-10')],
    })

    const hasil = jadwalDenganPerkiraan(snap, '2026-12-10')

    expect(hasil.perkiraanLokal).toBe(true)
    expect(hasil.hariIni.sumber).toBe('kemenag')
    expect(hasil.besok.sumber).toBe('hitung')
  })

  it('menandai perkiraanLokal true bila hanya hariIni yang hilang', () => {
    const snap = buatSnapshot({
      jadwal: [buatHari('2026-12-11')],
    })

    const hasil = jadwalDenganPerkiraan(snap, '2026-12-10')

    expect(hasil.perkiraanLokal).toBe(true)
    expect(hasil.hariIni.sumber).toBe('hitung')
    expect(hasil.besok.sumber).toBe('kemenag')
  })
})
