import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatDbUji } from '../db/helper'
import { buatDbKas, HARI_INI, idKategori, NOW } from '../kas/helper'
import { simpanAgenda, simpanPetugasJumat } from '#/lib/admin/aksi-m2'
import { catatTransaksi } from '#/lib/kas/aksi'
import { simpanMasjid } from '#/lib/masjid/repo'
import { muatBerandaPublik } from '#/lib/publik/beranda'

const EDITOR = {
  id: 'u-editor',
  nama: 'Editor',
  peran: ['editor'],
  nonaktifPada: null,
}
const ADMIN = {
  id: 'u-admin',
  nama: 'Admin',
  peran: ['admin'],
  nonaktifPada: null,
}

describe('muatBerandaPublik', () => {
  it('mengembalikan null bila masjid belum diatur', async () => {
    const uji = await buatDbUji()
    try {
      expect(await muatBerandaPublik(uji.db, NOW)).toBeNull()
    } finally {
      await uji.tutup()
    }
  })

  describe('dengan masjid dan kas', () => {
    let dbKas: Awaited<ReturnType<typeof buatDbKas>>

    beforeEach(async () => {
      dbKas = await buatDbKas()
      await simpanMasjid(dbKas.db, {
        koreksiMenit: { subuh: 2 },
        koreksiHijriah: 1,
      })
    })
    afterEach(() => dbKas.tutup())

    it('mengembalikan jadwal 2 hari terkoreksi, petugas Jumat, agenda 14 hari tayangDiTv, dan kas tanpa keterangan', async () => {
      const segarkanTv = vi.fn(async () => {})
      const infaqId = await idKategori(dbKas.db, 'Infaq Jumat', 'masuk')

      await simpanPetugasJumat(
        dbKas.db,
        EDITOR,
        {
          tanggal: HARI_INI,
          khatib: 'Ust. Ahmad',
          imam: 'Ust. Budi',
          muadzin: 'Pak Hasan',
          tema: 'Syukur Nikmat',
        },
        { segarkanTv },
      )

      await simpanAgenda(
        dbKas.db,
        EDITOR,
        {
          judul: 'Kajian Pekanan',
          mulai: '2026-12-13T09:00:00+08:00',
          tayangDiTv: true,
          berulang: 'mingguan',
        },
        { segarkanTv },
      )
      await simpanAgenda(
        dbKas.db,
        EDITOR,
        {
          judul: 'Rapat Internal',
          mulai: '2026-12-13T13:00:00+08:00',
          tayangDiTv: false,
          berulang: 'tidak',
        },
        { segarkanTv },
      )

      await catatTransaksi(
        dbKas.db,
        ADMIN,
        {
          id: randomUUID(),
          tanggal: HARI_INI,
          jenis: 'masuk',
          jumlah: 1_500_000,
          posId: dbKas.umumId,
          posTujuanId: null,
          kategoriId: infaqId,
          keterangan: 'Hamba Allah — Bpk. Fulan',
        },
        { segarkanTv, nowMs: NOW },
      )

      const hasil = await muatBerandaPublik(dbKas.db, NOW)
      expect(hasil).not.toBeNull()
      if (!hasil) return

      expect(hasil.jadwal).toHaveLength(2)
      expect(hasil.jadwal[0].tanggal).toBe('2026-12-11')
      expect(hasil.jadwal[1].tanggal).toBe('2026-12-12')
      expect(hasil.petugasJumat?.khatib).toBe('Ust. Ahmad')
      expect(hasil.agenda.map((a) => a.judul)).toEqual([
        'Kajian Pekanan',
        'Kajian Pekanan',
      ])
      expect(hasil.kas?.saldo).toBe(1_500_000)
      expect(hasil.kas?.infaqJumat.jumlah).toBe(1_500_000)

      const mentah = JSON.stringify(hasil)
      expect(mentah).not.toContain('Hamba Allah')
      expect(mentah).not.toContain('Fulan')
    })

    it('mengembalikan kas null saat sakelar tampilkanKasPublik dimatikan', async () => {
      await simpanMasjid(dbKas.db, { tampilkanKasPublik: false })
      const hasil = await muatBerandaPublik(dbKas.db, NOW)
      expect(hasil).not.toBeNull()
      expect(hasil?.kas).toBeNull()
    })
  })
})
