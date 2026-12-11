import { describe, expect, it } from 'vitest'
import {
  ambilItemMurottal,
  ambilItemVideo,
  bacaPosisiYoutube,
  formatDurasi,
  indeksBerikutnya,
  indeksSebelumnya,
  jendelaPlaylist,
  MAKS_UMUR_POSISI_MS,
  namaItemMurottal,
  simpanPosisiYoutube,
  statusItem,
  teksMetaItem,
  urlThumbnailYoutube,
} from '#/lib/tv/playlist'

function storagePalsu() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  }
}

describe('ambilItemVideo', () => {
  it('memakai daftar bila ada item ber-videoId dan membuang yang tanpa videoId', () => {
    const hasil = ambilItemVideo({
      videoId: 'AAAAAAAAAAA',
      judul: 'Judul siaran',
      daftar: [
        {
          suratNomor: null,
          suratNama: null,
          audioUrl: null,
          videoId: 'AAAAAAAAAAA',
          judul: 'Bagian 1',
        },
        {
          suratNomor: null,
          suratNama: null,
          audioUrl: null,
          videoId: null,
          judul: 'Rusak',
        },
        {
          suratNomor: null,
          suratNama: null,
          audioUrl: null,
          videoId: 'BBBBBBBBBBB',
          judul: null,
        },
      ],
    })
    expect(hasil).toEqual([
      { videoId: 'AAAAAAAAAAA', judul: 'Bagian 1' },
      { videoId: 'BBBBBBBBBBB', judul: null },
    ])
  })

  it('jatuh ke videoId tunggal bila daftar kosong atau tidak ada (snapshot lama)', () => {
    expect(
      ambilItemVideo({ videoId: 'CCCCCCCCCCC', judul: 'Kajian', daftar: [] }),
    ).toEqual([{ videoId: 'CCCCCCCCCCC', judul: 'Kajian' }])
    expect(ambilItemVideo({ videoId: 'CCCCCCCCCCC', judul: 'Kajian' })).toEqual(
      [{ videoId: 'CCCCCCCCCCC', judul: 'Kajian' }],
    )
  })

  it('mengembalikan daftar kosong bila tidak ada video sama sekali', () => {
    expect(ambilItemVideo({ videoId: null, judul: 'x', daftar: [] })).toEqual(
      [],
    )
  })
})

describe('formatDurasi', () => {
  it.each([
    [0, '00:00'],
    [5, '00:05'],
    [65, '01:05'],
    [1138, '18:58'],
    [3160, '52:40'],
    [3599.9, '59:59'],
    [3600, '1:00:00'],
    [3905, '1:05:05'],
  ])('%s detik → %s', (detik, teks) => {
    expect(formatDurasi(detik)).toBe(teks)
  })

  it('menampilkan tanda kosong untuk nilai yang belum diketahui', () => {
    expect(formatDurasi(null)).toBe('--:--')
    expect(formatDurasi(undefined)).toBe('--:--')
    expect(formatDurasi(Number.NaN)).toBe('--:--')
    expect(formatDurasi(-3)).toBe('--:--')
  })
})

describe('statusItem', () => {
  it('menandai selesai, aktif, berikutnya, dan antrean', () => {
    const status = [0, 1, 2, 3, 4].map((i) => statusItem(i, 1, 5))
    expect(status).toEqual(['selesai', 'aktif', 'berikutnya', 'antri', 'antri'])
  })

  it('item pertama menjadi berikutnya saat item terakhir diputar (daftar berulang)', () => {
    const status = [0, 1, 2].map((i) => statusItem(i, 2, 3))
    expect(status).toEqual(['berikutnya', 'selesai', 'aktif'])
  })

  it('daftar satu item hanya punya item aktif', () => {
    expect(statusItem(0, 0, 1)).toBe('aktif')
  })
})

describe('indeks bergulir', () => {
  it('maju dan mundur dengan putaran', () => {
    expect(indeksBerikutnya(0, 3)).toBe(1)
    expect(indeksBerikutnya(2, 3)).toBe(0)
    expect(indeksSebelumnya(1, 3)).toBe(0)
    expect(indeksSebelumnya(0, 3)).toBe(2)
    expect(indeksBerikutnya(0, 1)).toBe(0)
    expect(indeksSebelumnya(0, 1)).toBe(0)
  })
})

describe('jendelaPlaylist', () => {
  it('menampilkan semua item bila muat', () => {
    expect(jendelaPlaylist(3, 1, 5)).toEqual({ mulai: 0, akhir: 3 })
    expect(jendelaPlaylist(5, 4, 5)).toEqual({ mulai: 0, akhir: 5 })
  })

  it('menjaga item aktif terlihat dengan satu item selesai di atasnya', () => {
    expect(jendelaPlaylist(12, 0, 5)).toEqual({ mulai: 0, akhir: 5 })
    expect(jendelaPlaylist(12, 1, 5)).toEqual({ mulai: 0, akhir: 5 })
    expect(jendelaPlaylist(12, 5, 5)).toEqual({ mulai: 4, akhir: 9 })
  })

  it('berhenti di ujung daftar', () => {
    expect(jendelaPlaylist(12, 11, 5)).toEqual({ mulai: 7, akhir: 12 })
    expect(jendelaPlaylist(12, 10, 5)).toEqual({ mulai: 7, akhir: 12 })
  })

  it('menoleransi daftar kosong dan indeks di luar jangkauan', () => {
    expect(jendelaPlaylist(0, 0, 5)).toEqual({ mulai: 0, akhir: 0 })
    expect(jendelaPlaylist(4, 99, 5)).toEqual({ mulai: 0, akhir: 4 })
  })
})

describe('teksMetaItem', () => {
  it('menyusun label status dan durasi seperti pada mockup', () => {
    expect(teksMetaItem('aktif', 3160, 'Ust. A')).toBe('Sedang diputar · 52:40')
    expect(teksMetaItem('berikutnya', 3018, 'Ust. A')).toBe(
      'Berikutnya · 50:18',
    )
    expect(teksMetaItem('selesai', 2892, null)).toBe('Selesai · 48:12')
    expect(teksMetaItem('antri', 2856, 'Ust. Syamsul Bahri')).toBe(
      '47:36 · Ust. Syamsul Bahri',
    )
  })

  it('melewatkan bagian yang belum diketahui', () => {
    expect(teksMetaItem('aktif', 0, null)).toBe('Sedang diputar')
    expect(teksMetaItem('berikutnya', undefined, 'Ust. A')).toBe('Berikutnya')
    expect(teksMetaItem('selesai', null, null)).toBe('Selesai')
    expect(teksMetaItem('antri', undefined, 'Ust. A')).toBe('Ust. A')
    expect(teksMetaItem('antri', undefined, null)).toBe('')
  })
})

describe('urlThumbnailYoutube', () => {
  it('memakai gambar mini mqdefault dari ytimg', () => {
    expect(urlThumbnailYoutube('dQw4w9WgXcQ')).toBe(
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
    )
  })
})

describe('posisi putar YouTube tersimpan', () => {
  const items = [
    { videoId: 'AAAAAAAAAAA', judul: 'satu' },
    { videoId: 'BBBBBBBBBBB', judul: 'dua' },
    { videoId: 'CCCCCCCCCCC', judul: 'tiga' },
  ]
  const sekarang = 1_800_000_000_000

  it('menyimpan lalu membaca kembali indeks dan detik', () => {
    const s = storagePalsu()
    simpanPosisiYoutube(s, 7, items, 1, 1138.7, sekarang)
    expect(bacaPosisiYoutube(s, 7, items, sekarang + 60_000)).toEqual({
      i: 1,
      t: 1138,
    })
  })

  it('mengabaikan posisi yang sudah terlalu lama (hari lain)', () => {
    const s = storagePalsu()
    simpanPosisiYoutube(s, 7, items, 1, 300, sekarang)
    expect(
      bacaPosisiYoutube(s, 7, items, sekarang + MAKS_UMUR_POSISI_MS + 1),
    ).toBeNull()
  })

  it('mengabaikan posisi bila isi playlist berubah', () => {
    const s = storagePalsu()
    simpanPosisiYoutube(s, 7, items, 1, 300, sekarang)
    const berubah = [
      items[0]!,
      { videoId: 'ZZZZZZZZZZZ', judul: 'baru' },
      items[2]!,
    ]
    expect(bacaPosisiYoutube(s, 7, berubah, sekarang)).toBeNull()
  })

  it('membedakan siaran dan menoleransi data rusak atau storage hilang', () => {
    const s = storagePalsu()
    simpanPosisiYoutube(s, 7, items, 0, 10, sekarang)
    expect(bacaPosisiYoutube(s, 8, items, sekarang)).toBeNull()
    s.setItem('simasjid:tv:yt:9', '{bukan json')
    expect(bacaPosisiYoutube(s, 9, items, sekarang)).toBeNull()
    s.setItem(
      'simasjid:tv:yt:9',
      JSON.stringify({ v: 'AAAAAAAAAAA', i: 'x', t: 1, ts: sekarang }),
    )
    expect(bacaPosisiYoutube(s, 9, items, sekarang)).toBeNull()
    expect(bacaPosisiYoutube(null, 7, items, sekarang)).toBeNull()
    expect(() =>
      simpanPosisiYoutube(null, 7, items, 0, 1, sekarang),
    ).not.toThrow()
  })

  it('tidak melempar bila storage menolak menulis', () => {
    const s = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => undefined,
    }
    expect(() => simpanPosisiYoutube(s, 1, items, 0, 5, sekarang)).not.toThrow()
  })
})

describe('ambilItemMurottal', () => {
  const kosong = {
    suratNomor: null,
    suratNama: null,
    videoId: null,
    judul: null,
  }

  it('memakai daftar bila ada item beraudio dan membuang yang tanpa audio', () => {
    const hasil = ambilItemMurottal({
      audioUrl: 'https://cdn.equran.id/audio-full/q/018.mp3',
      judul: 'Murottal Sore',
      suratNomor: 18,
      suratNama: 'Al-Kahf',
      daftar: [
        {
          ...kosong,
          suratNomor: 18,
          suratNama: 'Al-Kahf',
          audioUrl: 'https://cdn.equran.id/audio-full/q/018.mp3',
        },
        { ...kosong, suratNomor: 19, suratNama: 'Maryam', audioUrl: null },
        {
          ...kosong,
          suratNomor: 67,
          suratNama: 'Al-Mulk',
          audioUrl: 'https://cdn.equran.id/audio-full/q/067.mp3',
          judul: 'Al-Mulk malam',
        },
      ],
    })
    expect(hasil).toEqual([
      {
        suratNomor: 18,
        suratNama: 'Al-Kahf',
        judul: null,
        audioUrl: 'https://cdn.equran.id/audio-full/q/018.mp3',
      },
      {
        suratNomor: 67,
        suratNama: 'Al-Mulk',
        judul: 'Al-Mulk malam',
        audioUrl: 'https://cdn.equran.id/audio-full/q/067.mp3',
      },
    ])
  })

  it('jatuh ke audioUrl tunggal bila daftar kosong atau tidak ada (snapshot lama)', () => {
    const dasar = {
      audioUrl: 'https://cdn.equran.id/audio-full/q/036.mp3',
      judul: 'Yasin',
      suratNomor: 36,
      suratNama: 'Yasin',
    }
    const diharapkan = [
      {
        suratNomor: 36,
        suratNama: 'Yasin',
        judul: 'Yasin',
        audioUrl: dasar.audioUrl,
      },
    ]
    expect(ambilItemMurottal({ ...dasar, daftar: [] })).toEqual(diharapkan)
    expect(ambilItemMurottal(dasar)).toEqual(diharapkan)
  })

  it('mengembalikan daftar kosong tanpa siaran atau tanpa audio sama sekali', () => {
    expect(ambilItemMurottal(null)).toEqual([])
    expect(ambilItemMurottal(undefined)).toEqual([])
    expect(
      ambilItemMurottal({
        audioUrl: null,
        judul: 'x',
        suratNomor: null,
        suratNama: null,
        daftar: [],
      }),
    ).toEqual([])
  })
})

describe('namaItemMurottal', () => {
  const dasar = {
    suratNomor: null,
    suratNama: null,
    judul: null,
    audioUrl: 'a',
  }

  it('mendahulukan nama surat, lalu judul, lalu nomor, lalu teks bawaan', () => {
    expect(
      namaItemMurottal({ ...dasar, suratNama: 'Al-Kahf', judul: 'x' }),
    ).toBe('Al-Kahf')
    expect(namaItemMurottal({ ...dasar, judul: 'Murottal Sore' })).toBe(
      'Murottal Sore',
    )
    expect(namaItemMurottal({ ...dasar, suratNomor: 18 })).toBe('Surat 18')
    expect(namaItemMurottal(dasar)).toBe('Murottal')
  })
})
