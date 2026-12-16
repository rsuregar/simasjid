import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ValidasiAyatError,
  ambilAyatMurottal,
  ambilDaftarDoa,
  ambilDaftarQari,
  ambilDaftarSurat,
  ambilInfoMurottal,
  ambilRentangAyat,
  bersihkanCacheDoa,
} from '#/lib/equran/ayat-doa'

beforeEach(() => {
  bersihkanCacheDoa()
})

describe('ambilDaftarSurat', () => {
  it('memetakan daftar surat dari SDK equran ke struktur ringan', async () => {
    const sdk = {
      getAllSurat: vi.fn(async () => [
        {
          nomor: 1,
          nama: 'الفاتحة',
          namaLatin: 'Al-Fatihah',
          jumlahAyat: 7,
          tempatTurun: 'Mekah' as const,
          arti: 'Pembukaan',
          deskripsi: '...',
          audioFull: {
            '01': '',
            '02': '',
            '03': '',
            '04': '',
            '05': '',
            '06': '',
          },
        },
      ]),
      getAyatRange: vi.fn(),
    }

    const daftar = await ambilDaftarSurat({ sdk })
    expect(daftar).toEqual([
      {
        nomor: 1,
        nama: 'الفاتحة',
        namaLatin: 'Al-Fatihah',
        jumlahAyat: 7,
        arti: 'Pembukaan',
      },
    ])
  })

  it('membungkus galat SDK dengan pesan Indonesia yang jelas', async () => {
    const sdk = {
      getAllSurat: vi.fn(async () => {
        throw new Error('network error')
      }),
      getAyatRange: vi.fn(),
    }
    await expect(ambilDaftarSurat({ sdk })).rejects.toThrow(/equran\.id/)
  })
})

describe('ambilRentangAyat', () => {
  const audioKosong = {
    '01': '',
    '02': '',
    '03': '',
    '04': '',
    '05': '',
    '06': '',
  }

  it('mengembalikan satu ayat dengan rujukan tunggal', async () => {
    const sdk = {
      getAllSurat: vi.fn(),
      getAyatRange: vi.fn(async () => ({
        suratNomor: 2,
        suratNama: 'البقرة',
        suratNamaLatin: 'Al-Baqarah',
        fromAyat: 255,
        toAyat: 255,
        ayat: [
          {
            nomorAyat: 255,
            teksArab: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ',
            teksLatin: 'Allahu la ilaha illa huwa',
            teksIndonesia: 'Allah, tidak ada tuhan selain Dia.',
            audio: audioKosong,
          },
        ],
      })),
    }

    const hasil = await ambilRentangAyat(2, 255, 255, { sdk })
    expect(hasil).toEqual({
      surat: { nomor: 2, namaLatin: 'Al-Baqarah', nama: 'البقرة' },
      teksArab: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ',
      terjemahan: 'Allah, tidak ada tuhan selain Dia.',
      rujukan: 'QS Al-Baqarah 2:255',
    })
  })

  it('menggabungkan rentang beberapa ayat dengan rujukan rentang', async () => {
    const sdk = {
      getAllSurat: vi.fn(),
      getAyatRange: vi.fn(async () => ({
        suratNomor: 2,
        suratNama: 'البقرة',
        suratNamaLatin: 'Al-Baqarah',
        fromAyat: 1,
        toAyat: 3,
        ayat: [
          {
            nomorAyat: 1,
            teksArab: 'الم',
            teksLatin: 'Alif lam mim',
            teksIndonesia: 'Alif Lam Mim.',
            audio: audioKosong,
          },
          {
            nomorAyat: 2,
            teksArab: 'ذَٰلِكَ الْكِتَابُ',
            teksLatin: 'Dzalikal kitabu',
            teksIndonesia: 'Kitab (Al-Quran) ini tidak ada keraguan padanya.',
            audio: audioKosong,
          },
          {
            nomorAyat: 3,
            teksArab: 'الَّذِينَ يُؤْمِنُونَ',
            teksLatin: 'Alladzina yuminun',
            teksIndonesia: '(yaitu) mereka yang beriman kepada yang gaib.',
            audio: audioKosong,
          },
        ],
      })),
    }

    const hasil = await ambilRentangAyat(2, 1, 3, { sdk })
    expect(hasil.rujukan).toBe('QS Al-Baqarah 2:1-3')
    expect(hasil.teksArab).toContain('الم (1)')
    expect(hasil.teksArab).toContain('الَّذِينَ يُؤْمِنُونَ (3)')
    expect(hasil.terjemahan).toContain('(1) Alif Lam Mim.')
    expect(hasil.terjemahan).toContain('(3) (yaitu) mereka yang beriman')
  })

  it('menolak rentang tidak valid atau melebihi 10 ayat', async () => {
    const sdk = { getAllSurat: vi.fn(), getAyatRange: vi.fn() }

    await expect(ambilRentangAyat(0, 1, 1, { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    await expect(ambilRentangAyat(115, 1, 1, { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    await expect(ambilRentangAyat(1, 0, 1, { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    await expect(ambilRentangAyat(1, 5, 3, { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    await expect(ambilRentangAyat(2, 1, 11, { sdk })).rejects.toThrow(
      /Maksimal 10 ayat/,
    )
    expect(sdk.getAyatRange).not.toHaveBeenCalled()
  })
})

describe('ambilDaftarDoa', () => {
  it('memvalidasi respons API doa dan menyimpannya di cache 24 jam', async () => {
    const fetchFn = vi.fn(async () =>
      new Response(
        JSON.stringify({
          data: [
            {
              id: 1,
              grup: 'Harian',
              nama: 'Doa Masuk Masjid',
              ar: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
              tr: 'Allahummaftah li abwaba rahmatik',
              idn: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
              tentang: 'HR. Muslim',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    ) as unknown as typeof fetch

    let waktu = 1_000_000
    const pertama = await ambilDaftarDoa({ fetchFn, nowMs: () => waktu })
    expect(pertama).toHaveLength(1)
    expect(pertama[0].nama).toBe('Doa Masuk Masjid')

    waktu += 60 * 60 * 1000 // +1 jam masih dalam cache
    const kedua = await ambilDaftarDoa({ fetchFn, nowMs: () => waktu })
    expect(kedua).toEqual(pertama)
    expect(fetchFn).toHaveBeenCalledTimes(1)

    waktu += 24 * 60 * 60 * 1000 // lewat 24 jam
    await ambilDaftarDoa({ fetchFn, nowMs: () => waktu })
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('melempar galat jelas saat respons API doa gagal atau format salah', async () => {
    const gagalHttp = vi.fn(
      async () => new Response('Server error', { status: 500 }),
    ) as unknown as typeof fetch
    await expect(ambilDaftarDoa({ fetchFn: gagalHttp })).rejects.toThrow(
      /HTTP 500/,
    )

    const formatSalah = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: [{ id: 'bukan-angka' }] }), {
          status: 200,
        }),
    ) as unknown as typeof fetch
    await expect(ambilDaftarDoa({ fetchFn: formatSalah })).rejects.toThrow(
      /Format daftar doa/,
    )
  })
})

describe('ambilDaftarQari & ambilInfoMurottal', () => {
  it('mengembalikan 6 qari dari SDK equran', () => {
    const qari = ambilDaftarQari()
    expect(qari).toHaveLength(6)
    expect(qari[4]).toEqual({
      id: '05',
      nama: 'Misyari Rasyid Al-Afasi',
    })
  })

  it('mengembalikan daftarSurat, qariList, dan audioUrl sesuai qari dan surat', async () => {
    const sdk = {
      getAllSurat: vi.fn(async () => [
        {
          nomor: 1,
          nama: 'الفاتحة',
          namaLatin: 'Al-Fatihah',
          jumlahAyat: 7,
          tempatTurun: 'Mekah' as const,
          arti: 'Pembukaan',
          deskripsi: '...',
          audioFull: {
            '01': 'https://cdn.equran.id/01/001.mp3',
            '02': 'https://cdn.equran.id/02/001.mp3',
            '03': 'https://cdn.equran.id/03/001.mp3',
            '04': 'https://cdn.equran.id/04/001.mp3',
            '05': 'https://cdn.equran.id/05/001.mp3',
            '06': 'https://cdn.equran.id/06/001.mp3',
          },
        },
      ]),
      getAyatRange: vi.fn(),
    }

    const tanpaSurat = await ambilInfoMurottal(undefined, '05', { sdk })
    expect(tanpaSurat.audioUrl).toBeNull()
    expect(tanpaSurat.daftarSurat).toHaveLength(1)
    expect(tanpaSurat.qariList).toHaveLength(6)

    const denganSurat = await ambilInfoMurottal(1, '03', { sdk })
    expect(denganSurat.audioUrl).toBe('https://cdn.equran.id/03/001.mp3')
  })

  it('menolak qariId atau suratNomor tidak valid', async () => {
    const sdk = { getAllSurat: vi.fn(), getAyatRange: vi.fn() }
    await expect(ambilInfoMurottal(1, '99', { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    await expect(ambilInfoMurottal(115, '05', { sdk })).rejects.toThrow(
      ValidasiAyatError,
    )
    expect(sdk.getAllSurat).not.toHaveBeenCalled()
  })

  it('ambilAyatMurottal mengembalikan daftar ayat dan audio per ayat untuk qari terpilih', async () => {
    const sdk = {
      getAllSurat: vi.fn(),
      getAyatRange: vi.fn(),
      getSurat: vi.fn(async () => ({
        nomor: 1,
        nama: 'الفاتحة',
        namaLatin: 'Al-Fatihah',
        jumlahAyat: 7,
        tempatTurun: 'Mekah' as const,
        arti: 'Pembukaan',
        deskripsi: '...',
        audioFull: {
          '01': '',
          '02': '',
          '03': '',
          '04': '',
          '05': '',
          '06': '',
        },
        ayat: [
          {
            nomorAyat: 1,
            teksArab: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
            teksLatin: 'Bismillahirrahmanirrahim',
            teksIndonesia: 'Dengan nama Allah Yang Maha Pengasih.',
            audio: {
              '01': 'https://cdn.equran.id/01/001001.mp3',
              '02': 'https://cdn.equran.id/02/001001.mp3',
              '03': 'https://cdn.equran.id/03/001001.mp3',
              '04': 'https://cdn.equran.id/04/001001.mp3',
              '05': 'https://cdn.equran.id/05/001001.mp3',
              '06': 'https://cdn.equran.id/06/001001.mp3',
            },
          },
        ],
        suratSelanjutnya: false as const,
        suratSebelumnya: false as const,
      })),
    }

    const hasil = await ambilAyatMurottal(1, '05', { sdk })
    expect(hasil.suratNomor).toBe(1)
    expect(hasil.ayat).toHaveLength(1)
    expect(hasil.ayat[0]).toEqual({
      nomorAyat: 1,
      teksArab: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      teksIndonesia: 'Dengan nama Allah Yang Maha Pengasih.',
      audioUrl: 'https://cdn.equran.id/05/001001.mp3',
    })

    await expect(ambilAyatMurottal(0, '05', { sdk })).rejects.toBeInstanceOf(
      ValidasiAyatError,
    )
    await expect(ambilAyatMurottal(1, '99', { sdk })).rejects.toBeInstanceOf(
      ValidasiAyatError,
    )
  })
})
