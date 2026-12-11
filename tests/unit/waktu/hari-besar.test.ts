import { afterEach, describe, expect, it, vi } from 'vitest'
import { cariHariBesarTerdekat } from '#/lib/waktu/hari-besar'

describe('cariHariBesarTerdekat', () => {
  it('mengembalikan null bila tidak ada hari besar dalam jendela 45 hari', () => {
    expect(cariHariBesarTerdekat('2026-07-01', 0, 45)).toBeNull()
  })

  it('mendeteksi Isra Miraj dalam jendela 45 hari', () => {
    const hasil = cariHariBesarTerdekat('2026-12-11', 0, 45)
    expect(hasil).toEqual({
      id: 'isra-miraj',
      nama: "Isra Mi'raj",
      arab: 'الإسراء والمعراج',
      tanggalHijriah: '27 Rajab 1448 H',
      tanggalMasehi: '2027-01-05',
      hariLagi: 25,
      perkiraan: true,
    })
  })

  it('mendeteksi Awal Ramadan dan Idul Fitri dengan tepat', () => {
    const ramadan = cariHariBesarTerdekat('2026-02-01', 0, 45)
    expect(ramadan).toMatchObject({
      id: 'ramadan',
      nama: 'Awal Ramadan',
      tanggalHijriah: '1 Ramadan 1447 H',
      tanggalMasehi: '2026-02-18',
      hariLagi: 17,
      perkiraan: true,
    })

    const idulFitri = cariHariBesarTerdekat('2026-03-10', 0, 45)
    expect(idulFitri).toMatchObject({
      id: 'idul-fitri',
      nama: 'Idul Fitri',
      tanggalHijriah: '1 Syawal 1447 H',
      tanggalMasehi: '2026-03-20',
      hariLagi: 10,
      perkiraan: true,
    })
  })

  it('menghormati koreksiHijriah untuk menggeser tanggal deteksi', () => {
    // Pada 2026-02-18: koreksi 0 -> hariLagi 0 (1 Ramadan 1447 H)
    const tanpaKoreksi = cariHariBesarTerdekat('2026-02-18', 0, 45)
    expect(tanpaKoreksi?.hariLagi).toBe(0)
    expect(tanpaKoreksi?.tanggalMasehi).toBe('2026-02-18')

    // Dengan koreksi -1: 2026-02-18 menjadi 29 Syaban, sehingga 1 Ramadan jatuh pada 2026-02-19 (hariLagi 1)
    const koreksiMundur = cariHariBesarTerdekat('2026-02-18', -1, 45)
    expect(koreksiMundur?.id).toBe('ramadan')
    expect(koreksiMundur?.hariLagi).toBe(1)
    expect(koreksiMundur?.tanggalMasehi).toBe('2026-02-19')
  })
})

describe('cariHariBesarTerdekat tanpa kalender umalqura', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('mengembalikan null bila kalender islamic-umalqura tidak tersedia', async () => {
    const Asli = Intl.DateTimeFormat
    vi.stubGlobal('Intl', {
      ...Intl,
      DateTimeFormat: function (_l: string, o: Intl.DateTimeFormatOptions) {
        return new Asli('en-u-ca-gregory', o)
      },
    })
    vi.resetModules()
    const mod = await import('#/lib/waktu/hari-besar')
    expect(mod.cariHariBesarTerdekat('2026-12-11', 0, 45)).toBeNull()
  })
})
