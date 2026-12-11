import { describe, expect, it } from 'vitest'
import { IQAMAH_DEFAULT, type JadwalHari } from '#/lib/jadwal/types'
import { hitungKeadaan, JENDELA_MENJELANG_MENIT } from '#/lib/tv/keadaan'
import { keEpoch, type ZonaWaktu } from '#/lib/waktu/zona'

const ZONA: ZonaWaktu = 'Asia/Makassar'

function buatHari(tanggal: string): JadwalHari {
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
  }
}

const KEMARIN = buatHari('2026-12-09')
const KAMIS = buatHari('2026-12-10')
const JUMAT = buatHari('2026-12-11')
const SABTU = buatHari('2026-12-12')

function keadaanPada(
  hariIni: JadwalHari,
  besok: JadwalHari,
  jam: string,
  opsi?: {
    kemarin?: JadwalHari
    iqamahMenit?: typeof IQAMAH_DEFAULT
    ramadan?: boolean
  },
) {
  return hitungKeadaan({
    nowMs: keEpoch(hariIni.tanggal, jam, ZONA),
    kemarin: opsi?.kemarin ?? KEMARIN,
    hariIni,
    besok,
    zona: ZONA,
    iqamahMenit: opsi?.iqamahMenit ?? IQAMAH_DEFAULT,
    durasiSalatMenit: 10,
    durasiJumatMenit: 45,
    ramadan: opsi?.ramadan ?? false,
  })
}

describe('hitungKeadaan', () => {
  it('mengekspor konstanta JENDELA_MENJELANG_MENIT = 10', () => {
    expect(JENDELA_MENJELANG_MENIT).toBe(10)
  })

  it('transisi isya: menjelang -> iqamah -> salat -> normal (subuh besok)', () => {
    const menjelang = keadaanPada(KAMIS, JUMAT, '19:17')
    expect(menjelang.jenis).toBe('menjelang')
    if (menjelang.jenis === 'menjelang') {
      expect(menjelang.berikutnya).toEqual({
        waktu: 'isya',
        jam: '19:27',
        ms: keEpoch(KAMIS.tanggal, '19:27', ZONA),
      })
      expect(menjelang.sebelumnyaMs).toBe(keEpoch(KAMIS.tanggal, '18:12', ZONA))
    }

    const iqamah = keadaanPada(KAMIS, JUMAT, '19:27')
    expect(iqamah).toEqual({
      jenis: 'iqamah',
      waktu: 'isya',
      adzanMs: keEpoch(KAMIS.tanggal, '19:27', ZONA),
      iqamahMs: keEpoch(KAMIS.tanggal, '19:37', ZONA),
    })

    const salat = keadaanPada(KAMIS, JUMAT, '19:37')
    expect(salat).toEqual({
      jenis: 'salat',
      waktu: 'isya',
      selesaiMs: keEpoch(KAMIS.tanggal, '19:47', ZONA),
    })

    const normal = keadaanPada(KAMIS, JUMAT, '19:47')
    expect(normal.jenis).toBe('normal')
    if (normal.jenis === 'normal') {
      expect(normal.berikutnya).toEqual({
        waktu: 'subuh',
        jam: '04:22',
        ms: keEpoch(JUMAT.tanggal, '04:22', ZONA),
      })
      expect(normal.sebelumnyaMs).toBe(keEpoch(KAMIS.tanggal, '19:27', ZONA))
    }
  })

  it('batas tepat milidetik untuk iqamah dan salat (half-open)', () => {
    const adzanMs = keEpoch(KAMIS.tanggal, '19:27:00', ZONA)
    const iqamahMs = keEpoch(KAMIS.tanggal, '19:37:00', ZONA)

    const tepatAdzan = hitungKeadaan({
      nowMs: adzanMs,
      kemarin: KEMARIN,
      hariIni: KAMIS,
      besok: JUMAT,
      zona: ZONA,
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      ramadan: false,
    })
    expect(tepatAdzan.jenis).toBe('iqamah')

    const sebelumIqamahHabis = hitungKeadaan({
      nowMs: iqamahMs - 1,
      kemarin: KEMARIN,
      hariIni: KAMIS,
      besok: JUMAT,
      zona: ZONA,
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      ramadan: false,
    })
    expect(sebelumIqamahHabis.jenis).toBe('iqamah')

    const tepatIqamahHabis = hitungKeadaan({
      nowMs: iqamahMs,
      kemarin: KEMARIN,
      hariIni: KAMIS,
      besok: JUMAT,
      zona: ZONA,
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      ramadan: false,
    })
    expect(tepatIqamahHabis.jenis).toBe('salat')
  })

  it('iqamah = 0 langsung masuk salat tanpa keadaan iqamah', () => {
    const hasil = keadaanPada(KAMIS, JUMAT, '19:27', {
      iqamahMenit: { ...IQAMAH_DEFAULT, isya: 0 },
    })
    expect(hasil).toEqual({
      jenis: 'salat',
      waktu: 'isya',
      selesaiMs: keEpoch(KAMIS.tanggal, '19:37', ZONA),
    })
  })

  it('hari Jumat: 11:50 menjelang dzuhur, 11:58 jumat, 12:43 normal (ashar); Kamis 11:58 iqamah dzuhur', () => {
    const jumatMenjelang = keadaanPada(JUMAT, SABTU, '11:50')
    expect(jumatMenjelang.jenis).toBe('menjelang')
    if (jumatMenjelang.jenis === 'menjelang') {
      expect(jumatMenjelang.berikutnya.waktu).toBe('dzuhur')
    }

    const jumatSaatAdzan = keadaanPada(JUMAT, SABTU, '11:58')
    expect(jumatSaatAdzan).toEqual({
      jenis: 'jumat',
      selesaiMs: keEpoch(JUMAT.tanggal, '12:43', ZONA),
    })

    const jumatSelesai = keadaanPada(JUMAT, SABTU, '12:43')
    expect(jumatSelesai.jenis).toBe('normal')
    if (jumatSelesai.jenis === 'normal') {
      expect(jumatSelesai.berikutnya.waktu).toBe('ashar')
    }

    const kamisDzuhur = keadaanPada(KAMIS, JUMAT, '11:58')
    expect(kamisDzuhur.jenis).toBe('iqamah')
    if (kamisDzuhur.jenis === 'iqamah') {
      expect(kamisDzuhur.waktu).toBe('dzuhur')
    }
  })

  it('terbit tidak memicu iqamah', () => {
    const hasil = keadaanPada(KAMIS, JUMAT, '05:40')
    expect(hasil.jenis).toBe('normal')
    if (hasil.jenis === 'normal') {
      expect(hasil.berikutnya.waktu).toBe('dzuhur')
      expect(hasil.sebelumnyaMs).toBe(keEpoch(KAMIS.tanggal, '05:40', ZONA))
    }
  })

  it('imsak hanya saat ramadan', () => {
    const saatRamadan = keadaanPada(KAMIS, JUMAT, '04:05', { ramadan: true })
    expect(saatRamadan.jenis).toBe('menjelang')
    if (saatRamadan.jenis === 'menjelang') {
      expect(saatRamadan.berikutnya).toEqual({
        waktu: 'imsak',
        jam: '04:12',
        ms: keEpoch(KAMIS.tanggal, '04:12', ZONA),
      })
    }

    const bukanRamadan = keadaanPada(KAMIS, JUMAT, '04:05', { ramadan: false })
    expect(bukanRamadan.jenis).toBe('normal')
    if (bukanRamadan.jenis === 'normal') {
      expect(bukanRamadan.berikutnya.waktu).toBe('subuh')
    }
  })

  it('progres sebelum subuh memakai isya kemarin', () => {
    const hasil = keadaanPada(KAMIS, JUMAT, '02:00', { kemarin: KEMARIN })
    expect(hasil.jenis).toBe('normal')
    if (hasil.jenis === 'normal') {
      expect(hasil.berikutnya.waktu).toBe('subuh')
      expect(hasil.sebelumnyaMs).toBe(keEpoch(KEMARIN.tanggal, '19:27', ZONA))
    }
  })
})
