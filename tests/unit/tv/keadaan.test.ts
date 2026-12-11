import { describe, expect, it } from 'vitest'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import { keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

const ZONA: ZonaWaktu = 'Asia/Makassar'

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

const KAMIS = buatHari('2026-12-10')
const JUMAT = buatHari('2026-12-11')
const SABTU = buatHari('2026-12-12')
const RABU = buatHari('2026-12-09', { isya: '19:25' })

const opsiDasar = {
  hariIni: KAMIS,
  besok: JUMAT,
  zona: ZONA,
  iqamahMenit: IQAMAH_DEFAULT,
  durasiSalatMenit: 10,
  durasiJumatMenit: 45,
  ramadan: false,
}

describe('hitungKeadaan', () => {
  it('siklus lengkap isya: normal → menjelang → iqamah → salat → normal subuh besok', () => {
    const isyaMs = keEpoch('2026-12-10', '19:27', ZONA)
    const maghribMs = keEpoch('2026-12-10', '18:12', ZONA)

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '19:16:59', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'isya', jam: '19:27', ms: isyaMs },
      sebelumnyaMs: maghribMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '19:17:00', ZONA),
      }),
    ).toEqual({
      jenis: 'menjelang',
      berikutnya: { waktu: 'isya', jam: '19:27', ms: isyaMs },
      sebelumnyaMs: maghribMs,
    })

    const iqamahMs = keEpoch('2026-12-10', '19:37:00', ZONA)
    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '19:27:00', ZONA),
      }),
    ).toEqual({
      jenis: 'iqamah',
      waktu: 'isya',
      adzanMs: isyaMs,
      iqamahMs,
    })

    const selesaiMs = keEpoch('2026-12-10', '19:47:00', ZONA)
    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '19:37:00', ZONA),
      }),
    ).toEqual({
      jenis: 'salat',
      waktu: 'isya',
      selesaiMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '19:47:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: {
        waktu: 'subuh',
        jam: '04:22',
        ms: keEpoch('2026-12-11', '04:22', ZONA),
      },
      sebelumnyaMs: isyaMs,
    })
  })

  it('jumat menggantikan iqamah dan salat dzuhur, tapi menjelang tetap berlaku', () => {
    const dzuhurJumatMs = keEpoch('2026-12-11', '11:58', ZONA)
    const terbitJumatMs = keEpoch('2026-12-11', '05:40', ZONA)
    const selesaiJumatMs = keEpoch('2026-12-11', '12:43', ZONA)

    expect(
      hitungKeadaan({
        ...opsiDasar,
        hariIni: JUMAT,
        besok: SABTU,
        nowMs: keEpoch('2026-12-11', '11:48:00', ZONA),
      }),
    ).toEqual({
      jenis: 'menjelang',
      berikutnya: { waktu: 'dzuhur', jam: '11:58', ms: dzuhurJumatMs },
      sebelumnyaMs: terbitJumatMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        hariIni: JUMAT,
        besok: SABTU,
        nowMs: keEpoch('2026-12-11', '11:58:00', ZONA),
      }),
    ).toEqual({
      jenis: 'jumat',
      selesaiMs: selesaiJumatMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        hariIni: JUMAT,
        besok: SABTU,
        nowMs: keEpoch('2026-12-11', '12:43:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: {
        waktu: 'ashar',
        jam: '15:22',
        ms: keEpoch('2026-12-11', '15:22', ZONA),
      },
      sebelumnyaMs: dzuhurJumatMs,
    })

    // Kamis 11:58 tetap iqamah dzuhur
    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '11:58:00', ZONA),
      }),
    ).toEqual({
      jenis: 'iqamah',
      waktu: 'dzuhur',
      adzanMs: keEpoch('2026-12-10', '11:58', ZONA),
      iqamahMs: keEpoch('2026-12-10', '12:08', ZONA),
    })

    // Waktu wajib lain di hari Jumat tetap iqamah seperti biasa
    expect(
      hitungKeadaan({
        ...opsiDasar,
        hariIni: JUMAT,
        besok: SABTU,
        nowMs: keEpoch('2026-12-11', '15:22:00', ZONA),
      }),
    ).toEqual({
      jenis: 'iqamah',
      waktu: 'ashar',
      adzanMs: keEpoch('2026-12-11', '15:22', ZONA),
      iqamahMs: keEpoch('2026-12-11', '15:32', ZONA),
    })
  })

  it('terbit tidak memicu menjelang atau iqamah, tapi menjadi batas sebelumnyaMs', () => {
    const subuhMs = keEpoch('2026-12-10', '04:22', ZONA)
    const terbitMs = keEpoch('2026-12-10', '05:40', ZONA)
    const dzuhurMs = keEpoch('2026-12-10', '11:58', ZONA)

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '05:35:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'dzuhur', jam: '11:58', ms: dzuhurMs },
      sebelumnyaMs: subuhMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: terbitMs,
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'dzuhur', jam: '11:58', ms: dzuhurMs },
      sebelumnyaMs: terbitMs,
    })

    // Dhuha tidak ikut target maupun batas sebelumnyaMs
    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs: keEpoch('2026-12-10', '06:05:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'dzuhur', jam: '11:58', ms: dzuhurMs },
      sebelumnyaMs: terbitMs,
    })
  })

  it('imsak hanya jadi target saat ramadan dan tidak pernah memicu iqamah atau salat', () => {
    const imsakMs = keEpoch('2026-12-10', '04:12', ZONA)
    const subuhMs = keEpoch('2026-12-10', '04:22', ZONA)
    const isyaKemarinMs = keEpoch('2026-12-09', '19:25', ZONA)

    expect(
      hitungKeadaan({
        ...opsiDasar,
        kemarin: RABU,
        ramadan: true,
        nowMs: keEpoch('2026-12-10', '04:05:00', ZONA),
      }),
    ).toEqual({
      jenis: 'menjelang',
      berikutnya: { waktu: 'imsak', jam: '04:12', ms: imsakMs },
      sebelumnyaMs: isyaKemarinMs,
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        kemarin: RABU,
        ramadan: false,
        nowMs: keEpoch('2026-12-10', '04:05:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'subuh', jam: '04:22', ms: subuhMs },
      sebelumnyaMs: isyaKemarinMs,
    })

    // Antara imsak dan subuh saat ramadan: tidak ada iqamah imsak, sebelumnyaMs tetap isya kemarin
    expect(
      hitungKeadaan({
        ...opsiDasar,
        kemarin: RABU,
        ramadan: true,
        nowMs: keEpoch('2026-12-10', '04:15:00', ZONA),
      }),
    ).toEqual({
      jenis: 'menjelang',
      berikutnya: { waktu: 'subuh', jam: '04:22', ms: subuhMs },
      sebelumnyaMs: isyaKemarinMs,
    })

    // Setelah isya saat ramadan: berikutnya imsak besok
    expect(
      hitungKeadaan({
        ...opsiDasar,
        ramadan: true,
        nowMs: keEpoch('2026-12-10', '19:47:00', ZONA),
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: {
        waktu: 'imsak',
        jam: '04:12',
        ms: keEpoch('2026-12-11', '04:12', ZONA),
      },
      sebelumnyaMs: keEpoch('2026-12-10', '19:27', ZONA),
    })
  })

  it('progres sebelum subuh memakai isya kemarin atau fallback isya hari ini minus 24 jam', () => {
    const subuhMs = keEpoch('2026-12-10', '04:22', ZONA)
    const nowMs = keEpoch('2026-12-10', '02:00:00', ZONA)

    expect(
      hitungKeadaan({
        ...opsiDasar,
        kemarin: RABU,
        nowMs,
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'subuh', jam: '04:22', ms: subuhMs },
      sebelumnyaMs: keEpoch('2026-12-09', '19:25', ZONA),
    })

    expect(
      hitungKeadaan({
        ...opsiDasar,
        nowMs,
      }),
    ).toEqual({
      jenis: 'normal',
      berikutnya: { waktu: 'subuh', jam: '04:22', ms: subuhMs },
      sebelumnyaMs: keEpoch('2026-12-10', '19:27', ZONA) - 86_400_000,
    })
  })

  it('iqamahMenit 0 langsung masuk fase salat tanpa fase iqamah', () => {
    expect(
      hitungKeadaan({
        ...opsiDasar,
        iqamahMenit: { ...IQAMAH_DEFAULT, maghrib: 0 },
        nowMs: keEpoch('2026-12-10', '18:12:00', ZONA),
      }),
    ).toEqual({
      jenis: 'salat',
      waktu: 'maghrib',
      selesaiMs: keEpoch('2026-12-10', '18:22:00', ZONA),
    })
  })
})
