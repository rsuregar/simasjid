import { describe, expect, it } from 'vitest'

import {
  JEDA_TUTUP_DAFTAR_MS,
  JEDA_TUTUP_KONTROL_MS,
  KEADAAN_KONTROL_AWAL,
  jedaTutupMs,
  petakanTombol,
  reduksiKontrol,
  tombolTersedia,
  type KeadaanKontrol,
  type KonteksKontrol,
} from '#/lib/tv/kontrol-murottal'

const EMPAT: KonteksKontrol = { jumlah: 4, indeksAktif: 1 }
const SATU: KonteksKontrol = { jumlah: 1, indeksAktif: 0 }

const tutup = KEADAAN_KONTROL_AWAL
const kontrol = (fokus: KeadaanKontrol['fokus'] = 'putar'): KeadaanKontrol => ({
  fase: 'kontrol',
  fokus,
  pilih: 0,
})
const daftar = (pilih: number): KeadaanKontrol => ({
  fase: 'daftar',
  fokus: 'daftar',
  pilih,
})

describe('petakanTombol', () => {
  it.each([
    ['Enter', 'ok'],
    [' ', 'ok'],
    ['ArrowLeft', 'kiri'],
    ['ArrowRight', 'kanan'],
    ['ArrowUp', 'atas'],
    ['ArrowDown', 'bawah'],
    ['Escape', 'kembali'],
    ['Backspace', 'kembali'],
    ['XF86Back', 'kembali'],
    ['MediaPlayPause', 'putarJeda'],
    ['MediaPlay', 'putarJeda'],
    ['p', 'putarJeda'],
    ['MediaTrackNext', 'berikutnya'],
    ['PageDown', 'berikutnya'],
    ['MediaTrackPrevious', 'sebelumnya'],
    ['PageUp', 'sebelumnya'],
    ['m', 'bisu'],
    ['AudioVolumeMute', 'bisu'],
  ])('memetakan %s ke %s', (key, perintah) => {
    expect(petakanTombol(key)).toBe(perintah)
  })

  it('mengenali tombol Back remote Tizen dan webOS lewat keyCode', () => {
    expect(petakanTombol('Unidentified', 10009)).toBe('kembali')
    expect(petakanTombol('Unidentified', 461)).toBe('kembali')
  })

  it('mengabaikan tombol lain, termasuk nama bawaan objek', () => {
    expect(petakanTombol('a')).toBeNull()
    expect(petakanTombol('F5', 116)).toBeNull()
    expect(petakanTombol('constructor')).toBeNull()
  })
})

describe('tombolTersedia', () => {
  it('semua tombol bila antrean lebih dari satu surat, hanya putar/jeda bila tidak', () => {
    expect(tombolTersedia(4)).toEqual([
      'sebelumnya',
      'putar',
      'berikutnya',
      'daftar',
    ])
    expect(tombolTersedia(2)).toHaveLength(4)
    expect(tombolTersedia(1)).toEqual(['putar'])
    expect(tombolTersedia(0)).toEqual(['putar'])
  })
})

describe('jedaTutupMs', () => {
  it('overlay menutup sendiri dalam 5 detik, daftar dalam 15 detik, tertutup tidak ada timer', () => {
    expect(JEDA_TUTUP_KONTROL_MS).toBe(5000)
    expect(JEDA_TUTUP_DAFTAR_MS).toBe(15000)
    expect(jedaTutupMs('kontrol')).toBe(5000)
    expect(jedaTutupMs('daftar')).toBe(15000)
    expect(jedaTutupMs('tutup')).toBeNull()
  })
})

describe('reduksiKontrol · overlay tertutup', () => {
  it.each(['ok', 'kiri', 'kanan', 'atas', 'bawah'] as const)(
    '%s membuka overlay dengan fokus di tombol putar/jeda, tanpa mengubah pemutar',
    (perintah) => {
      const hasil = reduksiKontrol(tutup, perintah, EMPAT)
      expect(hasil.keadaan).toEqual({ ...kontrol('putar'), pilih: 0 })
      expect(hasil.efek).toBeNull()
      expect(hasil.ditangani).toBe(true)
    },
  )

  it('Back tidak ditangani sama sekali', () => {
    const hasil = reduksiKontrol(tutup, 'kembali', EMPAT)
    expect(hasil).toEqual({ keadaan: tutup, efek: null, ditangani: false })
  })

  it('tombol media memutar/menjeda sekaligus memunculkan overlay', () => {
    const hasil = reduksiKontrol(tutup, 'putarJeda', EMPAT)
    expect(hasil.keadaan.fase).toBe('kontrol')
    expect(hasil.efek).toEqual({ jenis: 'putarJeda' })
  })

  it('tombol ganti surat berjalan dan memunculkan overlay', () => {
    expect(reduksiKontrol(tutup, 'berikutnya', EMPAT)).toMatchObject({
      keadaan: { fase: 'kontrol' },
      efek: { jenis: 'berikutnya' },
    })
    expect(reduksiKontrol(tutup, 'sebelumnya', EMPAT)).toMatchObject({
      keadaan: { fase: 'kontrol' },
      efek: { jenis: 'sebelumnya' },
    })
  })

  it('ganti surat tidak berefek bila antrean hanya satu surat, tetapi overlay tetap muncul', () => {
    const hasil = reduksiKontrol(tutup, 'berikutnya', SATU)
    expect(hasil.efek).toBeNull()
    expect(hasil.keadaan.fase).toBe('kontrol')
    expect(hasil.ditangani).toBe(true)
  })

  it('bisu hanya mengubah pemutar, tidak membuka overlay', () => {
    const hasil = reduksiKontrol(tutup, 'bisu', EMPAT)
    expect(hasil.keadaan).toEqual(tutup)
    expect(hasil.efek).toEqual({ jenis: 'bisu' })
  })
})

describe('reduksiKontrol · fase kontrol', () => {
  it('kiri/kanan memindah fokus antartombol tanpa berputar di ujung', () => {
    let k = kontrol('putar')
    k = reduksiKontrol(k, 'kanan', EMPAT).keadaan
    expect(k.fokus).toBe('berikutnya')
    k = reduksiKontrol(k, 'kanan', EMPAT).keadaan
    expect(k.fokus).toBe('daftar')
    k = reduksiKontrol(k, 'kanan', EMPAT).keadaan
    expect(k.fokus).toBe('daftar')
    k = reduksiKontrol(k, 'kiri', EMPAT).keadaan
    k = reduksiKontrol(k, 'kiri', EMPAT).keadaan
    k = reduksiKontrol(k, 'kiri', EMPAT).keadaan
    expect(k.fokus).toBe('sebelumnya')
    k = reduksiKontrol(k, 'kiri', EMPAT).keadaan
    expect(k.fokus).toBe('sebelumnya')
  })

  it('pada antrean satu surat fokus tetap di putar/jeda', () => {
    expect(reduksiKontrol(kontrol('putar'), 'kanan', SATU).keadaan.fokus).toBe(
      'putar',
    )
    expect(reduksiKontrol(kontrol('putar'), 'kiri', SATU).keadaan.fokus).toBe(
      'putar',
    )
  })

  it('fokus basi di tombol yang tak tersedia dianggap putar/jeda', () => {
    const hasil = reduksiKontrol(kontrol('berikutnya'), 'ok', SATU)
    expect(hasil.efek).toEqual({ jenis: 'putarJeda' })
  })

  it.each([
    ['putar', { jenis: 'putarJeda' }],
    ['sebelumnya', { jenis: 'sebelumnya' }],
    ['berikutnya', { jenis: 'berikutnya' }],
  ] as const)(
    'OK pada tombol %s menjalankan efeknya dan overlay tetap terbuka',
    (fokus, efek) => {
      const hasil = reduksiKontrol(kontrol(fokus), 'ok', EMPAT)
      expect(hasil.efek).toEqual(efek)
      expect(hasil.keadaan.fase).toBe('kontrol')
      expect(hasil.keadaan.fokus).toBe(fokus)
    },
  )

  it('OK pada tombol daftar membuka daftar dengan sorotan di surat yang diputar', () => {
    const hasil = reduksiKontrol(kontrol('daftar'), 'ok', EMPAT)
    expect(hasil.keadaan).toEqual(daftar(1))
    expect(hasil.efek).toBeNull()
  })

  it('Back menutup overlay', () => {
    const hasil = reduksiKontrol(kontrol('berikutnya'), 'kembali', EMPAT)
    expect(hasil.keadaan.fase).toBe('tutup')
    expect(hasil.ditangani).toBe(true)
  })

  it('tombol media tetap berlaku di dalam overlay tanpa mengubah fokus', () => {
    const hasil = reduksiKontrol(kontrol('daftar'), 'berikutnya', EMPAT)
    expect(hasil.keadaan).toEqual(kontrol('daftar'))
    expect(hasil.efek).toEqual({ jenis: 'berikutnya' })
  })

  it('atas/bawah tidak dipakai overlay sehingga diteruskan', () => {
    expect(reduksiKontrol(kontrol(), 'atas', EMPAT).ditangani).toBe(false)
    expect(reduksiKontrol(kontrol(), 'bawah', EMPAT).ditangani).toBe(false)
  })
})

describe('reduksiKontrol · fase daftar', () => {
  it('atas/bawah menggeser sorotan dan berhenti di ujung daftar', () => {
    expect(reduksiKontrol(daftar(2), 'atas', EMPAT).keadaan.pilih).toBe(1)
    expect(reduksiKontrol(daftar(0), 'atas', EMPAT).keadaan.pilih).toBe(0)
    expect(reduksiKontrol(daftar(2), 'bawah', EMPAT).keadaan.pilih).toBe(3)
    expect(reduksiKontrol(daftar(3), 'bawah', EMPAT).keadaan.pilih).toBe(3)
  })

  it('OK memutar surat yang disorot lalu kembali ke tombol putar/jeda', () => {
    const hasil = reduksiKontrol(daftar(3), 'ok', EMPAT)
    expect(hasil.efek).toEqual({ jenis: 'lompat', indeks: 3 })
    expect(hasil.keadaan).toEqual({ ...kontrol('putar'), pilih: 3 })
  })

  it('Back dan kiri kembali ke tombol daftar di overlay, bukan menutupnya', () => {
    for (const perintah of ['kembali', 'kiri'] as const) {
      const hasil = reduksiKontrol(daftar(2), perintah, EMPAT)
      expect(hasil.keadaan.fase).toBe('kontrol')
      expect(hasil.keadaan.fokus).toBe('daftar')
      expect(hasil.ditangani).toBe(true)
    }
  })

  it('kanan ditelan tanpa mengubah apa pun', () => {
    const hasil = reduksiKontrol(daftar(2), 'kanan', EMPAT)
    expect(hasil.keadaan).toEqual(daftar(2))
    expect(hasil.efek).toBeNull()
    expect(hasil.ditangani).toBe(true)
  })

  it('sorotan tidak pernah negatif walau antrean kosong', () => {
    const hasil = reduksiKontrol(daftar(0), 'bawah', {
      jumlah: 0,
      indeksAktif: 0,
    })
    expect(hasil.keadaan.pilih).toBe(0)
  })
})
