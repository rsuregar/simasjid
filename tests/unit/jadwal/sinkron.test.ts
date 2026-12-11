import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { buatDbUji } from '../db/helper'
import { jadwalSalat, ramadan } from '#/lib/db/schema'
import { EquranGagal } from '#/lib/equran/client'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { ambilUlang, sinkronJadwal } from '#/lib/jadwal/sinkron'
import type { EquranClient } from '#/lib/jadwal/sinkron'
import type { JadwalHari } from '#/lib/jadwal/types'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'

// 2026-12-11 12:00 WIB
const SEKARANG = Date.parse('2026-12-11T05:00:00Z')

function bulanKemenag(tahun: number, bulan: number, n: number): JadwalHari[] {
  return Array.from({ length: n }, (_, i) => ({
    ...hitungJadwal(
      `${tahun}-${String(bulan).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
      -6.2,
      106.8,
      'Asia/Jakarta',
    ),
    subuh: '04:00',
    sumber: 'kemenag' as const,
  }))
}

function klienOk(): EquranClient {
  return {
    ambilJadwalBulan: vi.fn(async (_p, _k, bulan, tahun) =>
      bulanKemenag(
        tahun,
        bulan,
        new Date(Date.UTC(tahun, bulan, 0)).getUTCDate(),
      ),
    ),
    ambilImsakiyah: vi.fn(async () => ({
      tahunHijriah: 1448,
      mulai: '2027-02-08',
      selesai: '2027-03-09',
      perkiraan: false,
    })),
  }
}

function klienGagal(): EquranClient {
  return {
    ambilJadwalBulan: vi.fn(async () => {
      throw new EquranGagal('jaringan', 'mati')
    }),
    ambilImsakiyah: vi.fn(async () => {
      throw new EquranGagal('jaringan', 'mati')
    }),
  }
}

describe('sinkronJadwal', () => {
  let t: Awaited<ReturnType<typeof buatDbUji>>
  beforeEach(async () => {
    t = await buatDbUji()
    await simpanMasjid(t.db, {
      nama: 'Al Akhyar',
      alamat: 'Jl. A',
      provinsi: 'DKI Jakarta',
      kabkota: 'Kota Jakarta',
      lat: -6.2,
      lng: 106.8,
      zonaWaktu: 'Asia/Jakarta',
    })
  })
  afterEach(() => t.tutup())

  const semua = () => t.db.select().from(jadwalSalat)

  it('mengisi bulan ini dan depan dari kemenag', async () => {
    const r = await sinkronJadwal(t.db, SEKARANG, klienOk())
    expect(r.bulan).toEqual([
      { tahun: 2026, bulan: 12, hasil: 'kemenag' },
      { tahun: 2027, bulan: 1, hasil: 'kemenag' },
    ])
    expect(r.ramadan).toBe('diperbarui')
    const baris = await semua()
    expect(baris).toHaveLength(62)
    expect(baris.every((b) => b.sumber === 'kemenag')).toBe(true)
    const m = await bacaMasjid(t.db)
    expect(m?.sinkronBerhasilPada?.getTime()).toBe(SEKARANG)
    expect(m?.sinkronGagalSejak).toBeNull()
  })

  it('equran gagal → baris hitung, sinkronGagalSejak terisi', async () => {
    const r = await sinkronJadwal(t.db, SEKARANG, klienGagal())
    expect(r.bulan.map((b) => b.hasil)).toEqual(['hitung', 'hitung'])
    expect(r.ramadan).toBe('gagal')
    const baris = await semua()
    expect(baris).toHaveLength(62)
    expect(baris.every((b) => b.sumber === 'hitung')).toBe(true)
    const m = await bacaMasjid(t.db)
    expect(m?.sinkronGagalSejak?.getTime()).toBe(SEKARANG)
    expect(m?.sinkronBerhasilPada).toBeNull()
  })

  it('equran gagal tidak menghapus baris kemenag yang ada', async () => {
    await t.db.insert(jadwalSalat).values({
      ...bulanKemenag(2026, 12, 1)[0],
      tanggal: '2026-12-15',
    })
    await sinkronJadwal(t.db, SEKARANG, klienGagal())
    const [b] = await t.db
      .select()
      .from(jadwalSalat)
      .where(eq(jadwalSalat.tanggal, '2026-12-15'))
    expect(b.sumber).toBe('kemenag')
    expect(b.subuh).toBe('04:00')
    expect(await semua()).toHaveLength(62)
  })

  it('sukses berikutnya menimpa baris hitung dan mengosongkan sinkronGagalSejak', async () => {
    await sinkronJadwal(t.db, SEKARANG, klienGagal())
    await sinkronJadwal(t.db, SEKARANG + 3600_000, klienOk())
    const baris = await semua()
    expect(baris.every((b) => b.sumber === 'kemenag')).toBe(true)
    expect((await bacaMasjid(t.db))?.sinkronGagalSejak).toBeNull()
  })

  it('bulan lengkap kemenag → dilewati, client tidak dipanggil', async () => {
    await sinkronJadwal(t.db, SEKARANG, klienOk())
    const client = klienOk()
    const r = await sinkronJadwal(t.db, SEKARANG, client)
    expect(r.bulan.map((b) => b.hasil)).toEqual(['dilewati', 'dilewati'])
    expect(client.ambilJadwalBulan).not.toHaveBeenCalled()
  })

  it('imsakiyah null → ramadan tidak-ada, tidak error', async () => {
    const client = klienOk()
    client.ambilImsakiyah = vi.fn(async () => null)
    const r = await sinkronJadwal(t.db, SEKARANG, client)
    expect(r.ramadan).toBe('tidak-ada')
    expect(await t.db.select().from(ramadan)).toHaveLength(0)
  })

  it('respons parsial: hari kurang diisi hitung, hasil hitung', async () => {
    const client = klienOk()
    client.ambilJadwalBulan = vi.fn(async (_p, _k, bulan, tahun) =>
      bulanKemenag(tahun, bulan, 20),
    )
    const r = await sinkronJadwal(t.db, SEKARANG, client)
    expect(r.bulan.map((b) => b.hasil)).toEqual(['hitung', 'hitung'])
    const baris = await semua()
    expect(baris).toHaveLength(62)
    expect(baris.filter((b) => b.sumber === 'kemenag')).toHaveLength(40)
  })

  it('tanpa provinsi/kabkota langsung hitung', async () => {
    await simpanMasjid(t.db, { provinsi: null, kabkota: null })
    const client = klienOk()
    const r = await sinkronJadwal(t.db, SEKARANG, client)
    expect(r.bulan.map((b) => b.hasil)).toEqual(['hitung', 'hitung'])
    expect(client.ambilJadwalBulan).not.toHaveBeenCalled()
  })

  describe('ambilUlang', () => {
    it('bulan lengkap kemenag tetap diambil ulang dan baris diganti', async () => {
      await sinkronJadwal(t.db, SEKARANG, klienOk())
      const client = klienOk()
      client.ambilJadwalBulan = vi.fn(async (_p, _k, bulan, tahun) =>
        bulanKemenag(
          tahun,
          bulan,
          new Date(Date.UTC(tahun, bulan, 0)).getUTCDate(),
        ).map((j) => ({ ...j, subuh: '04:30' })),
      )
      const r = await ambilUlang(t.db, SEKARANG, client)
      expect(client.ambilJadwalBulan).toHaveBeenCalledTimes(2)
      expect(r.bulan.map((b) => b.hasil)).toEqual(['kemenag', 'kemenag'])
      expect((await semua()).every((b) => b.subuh === '04:30')).toBe(true)
    })

    async function isiKotaLama() {
      await sinkronJadwal(t.db, SEKARANG, klienOk())
      await simpanMasjid(t.db, { lat: -7.8, lng: 110.4 })
    }

    it('lokasiBerubah + gagal → baris hitung dari koordinat baru, lampau utuh', async () => {
      await isiKotaLama()
      await ambilUlang(t.db, SEKARANG, klienGagal(), { lokasiBerubah: true })
      const baris = await semua()
      expect(baris).toHaveLength(62)
      const lampau = baris.filter((b) => b.tanggal < '2026-12-11')
      expect(lampau).toHaveLength(10)
      expect(lampau.every((b) => b.sumber === 'kemenag')).toBe(true)
      const mulaiHariIni = baris.filter((b) => b.tanggal >= '2026-12-11')
      expect(mulaiHariIni.every((b) => b.sumber === 'hitung')).toBe(true)
      const b = mulaiHariIni.find((x) => x.tanggal === '2026-12-20')
      const harapan = hitungJadwal('2026-12-20', -7.8, 110.4, 'Asia/Jakarta')
      expect(b?.subuh).toBe(harapan.subuh)
      expect(b?.maghrib).toBe(harapan.maghrib)
    })

    it('lokasiBerubah + sukses → baris kemenag baru', async () => {
      await isiKotaLama()
      const client = klienOk()
      client.ambilJadwalBulan = vi.fn(async (_p, _k, bulan, tahun) =>
        bulanKemenag(
          tahun,
          bulan,
          new Date(Date.UTC(tahun, bulan, 0)).getUTCDate(),
        ).map((j) => ({ ...j, subuh: '04:45' })),
      )
      await ambilUlang(t.db, SEKARANG, client, { lokasiBerubah: true })
      const baris = await semua()
      expect(baris).toHaveLength(62)
      expect(baris.every((b) => b.sumber === 'kemenag')).toBe(true)
      expect(
        baris
          .filter((b) => b.tanggal >= '2026-12-11')
          .every((b) => b.subuh === '04:45'),
      ).toBe(true)
    })
  })

  it('simpanMasjid dengan patch kosong mengembalikan baris saat ini', async () => {
    const m = await simpanMasjid(t.db, {})
    expect(m.nama).toBe('Al Akhyar')
  })
})
