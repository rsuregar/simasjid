import { describe, expect, it } from 'vitest'
import {
  bangunPayload,
  idKolomTransaksi,
  LABEL_JENIS,
  periksaTransaksi,
  type IsianTransaksi,
} from '#/lib/kas/form'

const ID = '3f1c2a52-8c9b-4f57-9d0e-0a6a0a1b2c3d'

function isian(sebagian: Partial<IsianTransaksi> = {}): IsianTransaksi {
  return {
    id: ID,
    jenis: 'masuk',
    tanggal: '2026-12-11',
    jumlah: '1.500.000',
    posId: '1',
    posTujuanId: '',
    kategoriId: '4',
    keterangan: '',
    ...sebagian,
  }
}

describe('idKolomTransaksi', () => {
  it('memetakan path zod ke id kolom form', () => {
    expect(idKolomTransaksi(['jenis'])).toBe('kas-jenis')
    expect(idKolomTransaksi(['tanggal'])).toBe('kas-tanggal')
    expect(idKolomTransaksi(['jumlah'])).toBe('kas-jumlah')
    expect(idKolomTransaksi(['posId'])).toBe('kas-pos')
    expect(idKolomTransaksi(['posTujuanId'])).toBe('kas-pos-tujuan')
    expect(idKolomTransaksi(['kategoriId'])).toBe('kas-kategori')
    expect(idKolomTransaksi(['keterangan'])).toBe('kas-keterangan')
  })

  it('path lain (id, kosong) jatuh ke form-kas', () => {
    expect(idKolomTransaksi(['id'])).toBe('form-kas')
    expect(idKolomTransaksi([])).toBe('form-kas')
  })
})

describe('bangunPayload', () => {
  it('masuk: mengubah teks menjadi angka dan membuang pos tujuan', () => {
    expect(
      bangunPayload(isian({ posTujuanId: '2', keterangan: 'Kotak amal' })),
    ).toEqual({
      id: ID,
      jenis: 'masuk',
      tanggal: '2026-12-11',
      jumlah: 1500000,
      posId: 1,
      posTujuanId: null,
      kategoriId: 4,
      keterangan: 'Kotak amal',
    })
  })

  it('keluar: pos tujuan tetap null walau terisi', () => {
    const p = bangunPayload(isian({ jenis: 'keluar', posTujuanId: '2' }))
    expect(p.jenis).toBe('keluar')
    expect(p.posTujuanId).toBeNull()
    expect(p.kategoriId).toBe(4)
  })

  it('pindah: kategori selalu null, pos tujuan terbawa', () => {
    const p = bangunPayload(isian({ jenis: 'pindah', posTujuanId: '2' }))
    expect(p.jenis).toBe('pindah')
    expect(p.kategoriId).toBeNull()
    expect(p.posTujuanId).toBe(2)
  })

  it('pindah tanpa pos tujuan: null', () => {
    expect(bangunPayload(isian({ jenis: 'pindah' })).posTujuanId).toBeNull()
  })

  it('jumlah kosong atau tidak terbaca menjadi undefined; pos kosong menjadi undefined', () => {
    expect(bangunPayload(isian({ jumlah: '' })).jumlah).toBeUndefined()
    expect(bangunPayload(isian({ jumlah: 'abc' })).jumlah).toBeUndefined()
    expect(bangunPayload(isian({ jumlah: '1500,50' })).jumlah).toBeUndefined()
    expect(bangunPayload(isian({ posId: '' })).posId).toBeUndefined()
  })

  it('keterangan kosong atau spasi menjadi null', () => {
    expect(bangunPayload(isian({ keterangan: '   ' })).keterangan).toBeNull()
  })
})

describe('periksaTransaksi', () => {
  it('isian benar: tidak ada galat', () => {
    expect(periksaTransaksi(isian())).toEqual({ kolom: {}, ringkasan: [] })
  })

  it('jumlah kosong memakai pesan skema', () => {
    const h = periksaTransaksi(isian({ jumlah: '' }))
    expect(h.kolom['kas-jumlah']).toBe('Jumlah wajib diisi')
    expect(h.ringkasan).toEqual([
      { id: 'kas-jumlah', pesan: 'Jumlah wajib diisi' },
    ])
  })

  it('jumlah 1.500.000 valid', () => {
    expect(
      periksaTransaksi(isian({ jumlah: '1.500.000' })).kolom['kas-jumlah'],
    ).toBeUndefined()
  })

  it('jumlah berpecahan atau hanya huruf: Jumlah harus berupa angka bulat', () => {
    expect(
      periksaTransaksi(isian({ jumlah: '1500,50' })).kolom['kas-jumlah'],
    ).toBe('Jumlah harus berupa angka bulat')
    expect(periksaTransaksi(isian({ jumlah: 'abc' })).kolom['kas-jumlah']).toBe(
      'Jumlah harus berupa angka bulat',
    )
  })

  it('jumlah nol: pesan skema', () => {
    expect(periksaTransaksi(isian({ jumlah: '0' })).kolom['kas-jumlah']).toBe(
      'Jumlah harus lebih dari 0',
    )
  })

  it('pindah ke pos yang sama ditolak pada kolom pos tujuan', () => {
    const h = periksaTransaksi(
      isian({ jenis: 'pindah', posId: '1', posTujuanId: '1' }),
    )
    expect(h.kolom['kas-pos-tujuan']).toBe(
      'Pos tujuan wajib diisi dan berbeda dari pos asal',
    )
  })

  it('pindah tanpa pos tujuan ditolak', () => {
    const h = periksaTransaksi(isian({ jenis: 'pindah', posTujuanId: '' }))
    expect(h.ringkasan).toEqual([
      {
        id: 'kas-pos-tujuan',
        pesan: 'Pos tujuan wajib diisi dan berbeda dari pos asal',
      },
    ])
  })

  it('pindah ke pos lain valid tanpa kategori', () => {
    expect(
      periksaTransaksi(
        isian({ jenis: 'pindah', posTujuanId: '2', kategoriId: '' }),
      ),
    ).toEqual({ kolom: {}, ringkasan: [] })
  })

  it('kategori wajib untuk masuk', () => {
    const h = periksaTransaksi(isian({ kategoriId: '' }))
    expect(h.kolom['kas-kategori']).toBe('Kategori wajib diisi')
  })

  it('pos kosong: Pos wajib diisi', () => {
    expect(periksaTransaksi(isian({ posId: '' })).kolom['kas-pos']).toBe(
      'Pos wajib diisi',
    )
  })

  it('satu pesan per kolom, ringkasan berurutan seperti tampilan form', () => {
    const h = periksaTransaksi(isian({ jumlah: '', posId: '', tanggal: '' }))
    expect(h.ringkasan.map((g) => g.id)).toEqual([
      'kas-pos',
      'kas-tanggal',
      'kas-jumlah',
    ])
    expect(Object.keys(h.kolom)).toHaveLength(3)
  })
})

describe('periksaTransaksi: galat gabungan', () => {
  it('jumlah kosong tidak menyembunyikan galat kategori', () => {
    const h = periksaTransaksi(isian({ jumlah: '', kategoriId: '' }))
    expect(h.ringkasan).toEqual([
      { id: 'kas-kategori', pesan: 'Kategori wajib diisi' },
      { id: 'kas-jumlah', pesan: 'Jumlah wajib diisi' },
    ])
  })

  it('pos kosong tidak menyembunyikan galat pos tujuan pada pindah', () => {
    const h = periksaTransaksi(isian({ jenis: 'pindah', posId: '' }))
    expect(h.kolom['kas-pos']).toBe('Pos wajib diisi')
    expect(h.kolom['kas-pos-tujuan']).toBe(
      'Pos tujuan wajib diisi dan berbeda dari pos asal',
    )
  })
})

describe('LABEL_JENIS', () => {
  it('label tampilan tiap jenis', () => {
    expect(LABEL_JENIS).toEqual({
      masuk: 'Masuk',
      keluar: 'Keluar',
      pindah: 'Pindah pos',
    })
  })
})
