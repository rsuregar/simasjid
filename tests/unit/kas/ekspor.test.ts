import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { buatBerkasCsvKas } from '#/lib/kas/ekspor'
import {
  ADMIN,
  BENDAHARA,
  EDITOR,
  buatDbKas,
  buatPos,
  harapkan403,
  idKategori,
  sisipTransaksi,
} from './helper'
import type { DbKas } from './helper'

const HEADER =
  'Tanggal,Jenis,Pos,Pos tujuan,Kategori,Jumlah,Keterangan,Dicatat oleh,Dicatat pada,Status,Dibatalkan oleh,Dibatalkan pada,Alasan batal'

let uji: DbKas
let kotakAmal: number
let listrik: number

beforeEach(async () => {
  uji = await buatDbKas()
  kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
  listrik = await idKategori(uji.db, 'Listrik & air', 'keluar')
})
afterEach(() => uji.tutup())

/** Pecah CSV menjadi baris (tanpa BOM). */
function baris(isi: string): string[] {
  return isi.replace(/^﻿/, '').split('\r\n')
}

describe('buatBerkasCsvKas: peran dan masukan', () => {
  it('tanpa sesi: redirect', async () => {
    try {
      await buatBerkasCsvKas(uji.db, null, '2026-12')
      expect.unreachable('Seharusnya melempar redirect')
    } catch (err) {
      expect(isRedirectError(err)).toBe(true)
    }
  })
  it('editor: 403; bendahara dan admin berhasil', async () => {
    await harapkan403(() => buatBerkasCsvKas(uji.db, EDITOR, '2026-12'))
    await buatBerkasCsvKas(uji.db, BENDAHARA, '2026-12')
    await buatBerkasCsvKas(uji.db, ADMIN, '2026-12')
  })
  it('bulan tidak valid ditolak; ketersediaan bulan tidak diperiksa', async () => {
    for (const buruk of [
      '2026-13',
      '2026-00',
      '2026-1',
      'abc',
      '',
      '2026-12-01',
    ]) {
      await expect(buatBerkasCsvKas(uji.db, ADMIN, buruk)).rejects.toThrow(
        'Bulan tidak valid',
      )
    }
    const jauh = await buatBerkasCsvKas(uji.db, ADMIN, '2031-03')
    expect(jauh.namaBerkas).toBe('kas-2031-03.csv')
  })
})

describe('buatBerkasCsvKas: isi', () => {
  it('bulan kosong: hanya baris judul, dengan BOM dan nama berkas', async () => {
    const { namaBerkas, isi } = await buatBerkasCsvKas(uji.db, ADMIN, '2026-12')
    expect(namaBerkas).toBe('kas-2026-12.csv')
    expect(isi.startsWith('﻿')).toBe(true)
    expect(isi).toBe(`﻿${HEADER}`)
  })

  it('baris aktif: teks jenis, kolom kosong yang tidak berlaku, jumlah polos, waktu ISO UTC, CRLF', async () => {
    const bank = await buatPos(uji.db, { nama: 'Rekening bank', urutan: 1 })
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-01',
      jenis: 'masuk',
      jumlah: 1_500_000,
      posId: uji.umumId,
      kategoriId: kotakAmal,
      keterangan: 'Kotak amal pekan 1',
      dibuatOleh: 'u-bendahara',
      dibuatOlehNama: 'Bendahara Masjid',
      dibuatPada: new Date('2026-12-01T03:04:05Z'),
    })
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-02',
      jenis: 'keluar',
      jumlah: 250_000,
      posId: uji.umumId,
      kategoriId: listrik,
      dibuatPada: new Date('2026-12-02T03:00:00Z'),
    })
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-03',
      jenis: 'pindah',
      jumlah: 1_000_000,
      posId: uji.umumId,
      posTujuanId: bank,
      dibuatPada: new Date('2026-12-03T03:00:00Z'),
    })
    const { isi } = await buatBerkasCsvKas(uji.db, BENDAHARA, '2026-12')
    expect(isi).toContain('\r\n')
    expect(isi).not.toMatch(/(^|[^\r])\n/)
    expect(baris(isi)).toEqual([
      HEADER,
      '2026-12-01,Masuk,Kas umum,,Kotak amal,1500000,Kotak amal pekan 1,Bendahara Masjid,2026-12-01T03:04:05.000Z,Aktif,,,',
      '2026-12-02,Keluar,Kas umum,,Listrik & air,250000,,Admin Masjid,2026-12-02T03:00:00.000Z,Aktif,,,',
      '2026-12-03,Pindah pos,Kas umum,Rekening bank,,1000000,,Admin Masjid,2026-12-03T03:00:00.000Z,Aktif,,,',
    ])
  })

  it('baris batal ditandai Dibatalkan beserta siapa, kapan, dan alasannya', async () => {
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-04',
      jenis: 'masuk',
      jumlah: 5000,
      posId: uji.umumId,
      kategoriId: kotakAmal,
      dibuatPada: new Date('2026-12-04T01:00:00Z'),
      dibatalkanPada: new Date('2026-12-05T02:30:00Z'),
      dibatalkanOleh: 'u-admin',
      dibatalkanOlehNama: 'Admin Masjid',
      alasanBatal: 'Salah, ganda',
    })
    const { isi } = await buatBerkasCsvKas(uji.db, ADMIN, '2026-12')
    expect(baris(isi)[1]).toBe(
      '2026-12-04,Masuk,Kas umum,,Kotak amal,5000,,Admin Masjid,2026-12-04T01:00:00.000Z,Dibatalkan,Admin Masjid,2026-12-05T02:30:00.000Z,"Salah, ganda"',
    )
  })

  it('keterangan berawalan rumus dinetralkan dan dikutip', async () => {
    await sisipTransaksi(uji.db, {
      tanggal: '2026-12-06',
      jenis: 'masuk',
      jumlah: 1000,
      posId: uji.umumId,
      kategoriId: kotakAmal,
      keterangan: '=HYPERLINK("x")',
    })
    const { isi } = await buatBerkasCsvKas(uji.db, ADMIN, '2026-12')
    expect(baris(isi)[1]).toContain(`,"'=HYPERLINK(""x"")",`)
    expect(isi).not.toContain(',=HYPERLINK')
  })

  it('hanya bulan yang diminta (batas awal dan akhir termasuk), urut tanggal lalu waktu dibuat menaik', async () => {
    const buat = (tanggal: string, jumlah: number, dibuatPada: string) =>
      sisipTransaksi(uji.db, {
        tanggal,
        jenis: 'masuk',
        jumlah,
        posId: uji.umumId,
        kategoriId: kotakAmal,
        dibuatPada: new Date(dibuatPada),
      })
    await buat('2026-11-30', 1, '2026-12-01T00:00:00Z')
    await buat('2026-12-31', 5, '2026-12-31T05:00:00Z')
    await buat('2026-12-10', 3, '2026-12-10T09:00:00Z')
    await buat('2026-12-10', 2, '2026-12-10T08:00:00Z')
    await buat('2026-12-01', 1, '2026-12-01T00:00:00Z')
    await buat('2027-01-01', 9, '2026-12-01T00:00:00Z')
    const { isi } = await buatBerkasCsvKas(uji.db, ADMIN, '2026-12')
    const kolom = baris(isi)
      .slice(1)
      .map((b) => b.split(',').slice(0, 1).concat(b.split(',')[5]).join(' '))
    expect(kolom).toEqual([
      '2026-12-01 1',
      '2026-12-10 2',
      '2026-12-10 3',
      '2026-12-31 5',
    ])
  })
})
