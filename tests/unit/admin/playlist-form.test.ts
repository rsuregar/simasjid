import { describe, expect, it } from 'vitest'
import {
  hapusItem,
  namaItemPlaylist,
  pilihanBelumDitambahkan,
  pindahItem,
  tambahItem,
} from '#/lib/admin/playlist-form'
import type { PilihanForm } from '#/lib/admin/playlist-form'
import { MAKS_ITEM_PLAYLIST } from '#/lib/siaran/playlist'
import type { ItemPlaylist } from '#/lib/siaran/playlist'

const kunciVideo = (it: ItemPlaylist) => it.videoId
const kunciSurat = (it: ItemPlaylist) => it.suratNomor

const A: ItemPlaylist = { videoId: 'aaaaaaaaaaa', judul: 'A' }
const B: ItemPlaylist = { videoId: 'bbbbbbbbbbb', judul: 'B' }
const C: ItemPlaylist = { videoId: 'ccccccccccc', judul: 'C' }

describe('tambahItem', () => {
  it('menambah di akhir tanpa mengubah masukan', () => {
    const awal = [A]
    const hasil = tambahItem(awal, B, { kunci: kunciVideo })
    expect(hasil).toEqual({ ok: true, daftar: [A, B] })
    expect(awal).toEqual([A])
  })

  it('menolak duplikat berdasarkan kunci', () => {
    const hasil = tambahItem(
      [A],
      { ...A, judul: 'lain' },
      { kunci: kunciVideo },
    )
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) expect(hasil.pesan).toMatch(/sudah ada/i)
  })

  it('duplikat surat ditolak lewat kunci suratNomor', () => {
    const kahfi = { suratNomor: 18, suratNama: 'Al-Kahfi' }
    expect(tambahItem([kahfi], kahfi, { kunci: kunciSurat }).ok).toBe(false)
    expect(
      tambahItem(
        [kahfi],
        { suratNomor: 36, suratNama: 'Yasin' },
        {
          kunci: kunciSurat,
        },
      ).ok,
    ).toBe(true)
  })

  it('menolak bila sudah mencapai batas maksimal', () => {
    const penuh = Array.from({ length: MAKS_ITEM_PLAYLIST }, (_, i) => ({
      suratNomor: i + 1,
    }))
    const hasil = tambahItem(penuh, { suratNomor: 99 }, { kunci: kunciSurat })
    expect(hasil.ok).toBe(false)
    if (!hasil.ok) expect(hasil.pesan).toContain(String(MAKS_ITEM_PLAYLIST))
    expect(penuh).toHaveLength(MAKS_ITEM_PLAYLIST)
  })
})

describe('hapusItem', () => {
  it('menghapus indeks tanpa mengubah masukan', () => {
    const awal = [A, B, C]
    expect(hapusItem(awal, 1)).toEqual([A, C])
    expect(awal).toEqual([A, B, C])
  })

  it('indeks di luar rentang tidak mengubah isi', () => {
    expect(hapusItem([A], 5)).toEqual([A])
    expect(hapusItem([A], -1)).toEqual([A])
  })
})

describe('pindahItem', () => {
  it('menaikkan dan menurunkan tanpa mengubah masukan', () => {
    const awal = [A, B, C]
    expect(pindahItem(awal, 1, -1)).toEqual([B, A, C])
    expect(pindahItem(awal, 1, 1)).toEqual([A, C, B])
    expect(awal).toEqual([A, B, C])
  })

  it('di ujung daftar tidak berubah', () => {
    expect(pindahItem([A, B], 0, -1)).toEqual([A, B])
    expect(pindahItem([A, B], 1, 1)).toEqual([A, B])
  })
})

describe('pilihanBelumDitambahkan', () => {
  const dasar: PilihanForm = {
    jenis: 'youtube',
    daftar: [A],
    url: '',
    suratNomor: '',
    suratNama: '',
  }

  it('tidak menghalangi bila playlist masih kosong (siaran tunggal)', () => {
    expect(
      pilihanBelumDitambahkan({
        ...dasar,
        daftar: [],
        url: 'https://youtu.be/dQw4w9WgXcQ',
      }),
    ).toBeNull()
    expect(
      pilihanBelumDitambahkan({
        ...dasar,
        jenis: 'murottal',
        daftar: [],
        suratNomor: '36',
        suratNama: 'Yasin',
      }),
    ).toBeNull()
  })

  it('tidak menghalangi bila pemilih kosong', () => {
    expect(pilihanBelumDitambahkan(dasar)).toBeNull()
    expect(pilihanBelumDitambahkan({ ...dasar, url: '   ' })).toBeNull()
    expect(
      pilihanBelumDitambahkan({ ...dasar, jenis: 'murottal', daftar: [A] }),
    ).toBeNull()
  })

  it('YouTube: tautan di kolom yang belum ditambahkan menghalangi, menunjuk kolom tautan', () => {
    const galat = pilihanBelumDitambahkan({
      ...dasar,
      url: 'https://youtu.be/dQw4w9WgXcQ',
    })
    expect(galat?.id).toBe('siaran-url')
    expect(galat?.pesan).toMatch(/belum ditambahkan ke playlist/i)
  })

  it('murottal: surat terpilih yang belum ditambahkan menghalangi, menyebut namanya', () => {
    const galat = pilihanBelumDitambahkan({
      ...dasar,
      jenis: 'murottal',
      daftar: [{ suratNomor: 18, suratNama: 'Al-Kahfi' }],
      suratNomor: '36',
      suratNama: 'Yasin',
    })
    expect(galat?.id).toBe('siaran-surat')
    expect(galat?.pesan).toContain('Yasin')
  })

  it('murottal tanpa nama surat memakai nomor', () => {
    const galat = pilihanBelumDitambahkan({
      ...dasar,
      jenis: 'murottal',
      suratNomor: '36',
      suratNama: '',
    })
    expect(galat?.pesan).toContain('Surat 36')
  })

  it('hanya memeriksa pemilih tab yang aktif', () => {
    // URL tersisa dari tab YouTube tidak berlaku bagi playlist murottal.
    expect(
      pilihanBelumDitambahkan({
        ...dasar,
        jenis: 'murottal',
        daftar: [{ suratNomor: 18 }],
        url: 'https://youtu.be/dQw4w9WgXcQ',
      }),
    ).toBeNull()
  })
})

describe('namaItemPlaylist', () => {
  it('YouTube: judul, lalu ID video', () => {
    expect(namaItemPlaylist(A, 'youtube')).toBe('A')
    expect(namaItemPlaylist({ videoId: 'abcdefghijk' }, 'youtube')).toBe(
      'abcdefghijk',
    )
    expect(namaItemPlaylist({}, 'youtube')).toBe('Video')
  })

  it('murottal: nama surat, lalu nomor', () => {
    expect(
      namaItemPlaylist({ suratNomor: 18, suratNama: 'Al-Kahfi' }, 'murottal'),
    ).toBe('Al-Kahfi')
    expect(namaItemPlaylist({ suratNomor: 36 }, 'murottal')).toBe('Surat 36')
    expect(namaItemPlaylist({}, 'murottal')).toBe('Surat ?')
  })
})
