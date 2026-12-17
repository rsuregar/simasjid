import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { buatDbUji } from '../db/helper'
import { SkemaJadwalPengaturan } from '#/lib/admin/skema'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'
import {
  jalankanAmbilUlangJadwal,
  jalankanSimpanJadwalPengaturan,
  jalankanSimpanProfilMasjid,
  jalankanSimpanTema,
} from '#/lib/admin/aksi'
import type { EquranClient } from '#/lib/jadwal/sinkron'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { EquranGagal } from '#/lib/equran/client'

const NOW = Date.parse('2026-12-11T05:00:00Z')

const ADMIN = { peran: ['admin'], nonaktifPada: null }
const EDITOR = { peran: ['editor'], nonaktifPada: null }
const NONAKTIF = { peran: ['admin'], nonaktifPada: new Date('2026-12-01') }

const INPUT_JADWAL = {
  koreksiMenit: {
    imsak: 0,
    subuh: 1,
    terbit: 0,
    dhuha: 0,
    dzuhur: 0,
    ashar: 0,
    maghrib: 0,
    isya: 2,
  },
  iqamahMenit: {
    subuh: 10,
    dzuhur: 10,
    ashar: 10,
    maghrib: 7,
    isya: 10,
  },
  durasiSalatMenit: 10,
  durasiJumatMenit: 45,
  koreksiHijriah: 0,
  ramadanSelisihHari: 0,
}

const INPUT_PROFIL = {
  nama: 'Masjid Al Akhyar',
  alamat: 'Jl. Perintis Kemerdekaan',
  provinsi: 'Sulawesi Selatan',
  kabkota: 'Kota Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar' as const,
}

const equranSukses: EquranClient = {
  ambilJadwalBulan: async (_prov, _kab, bulan, tahun) => {
    const n = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate()
    return Array.from({ length: n }, (_, i) => ({
      ...hitungJadwal(
        `${tahun}-${String(bulan).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
        -5.14,
        119.41,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
  },
  ambilImsakiyah: async () => null,
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await simpanMasjid(uji.db, INPUT_PROFIL)
})
afterEach(() => uji.tutup())

describe('kontrol peran admin', () => {
  it('tanpa sesi → redirect ke /masuk', async () => {
    const segarkanTv = vi.fn(async () => {})
    try {
      await jalankanSimpanJadwalPengaturan(uji.db, null, INPUT_JADWAL, {
        segarkanTv,
      })
      expect.unreachable('Seharusnya melempar redirect')
    } catch (err) {
      expect(isRedirectError(err)).toBe(true)
    }
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('peran editor memanggil simpanJadwalPengaturan → 403', async () => {
    const segarkanTv = vi.fn(async () => {})
    try {
      await jalankanSimpanJadwalPengaturan(uji.db, EDITOR, INPUT_JADWAL, {
        segarkanTv,
      })
      expect.unreachable('Seharusnya melempar 403')
    } catch (err) {
      expect(err).toBeInstanceOf(Response)
      expect((err as Response).status).toBe(403)
    }
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('akun nonaktif memanggil aksi admin → 403', async () => {
    const segarkanTv = vi.fn(async () => {})
    try {
      await jalankanSimpanTema(
        uji.db,
        NONAKTIF,
        { tema: 'kobalt' },
        { segarkanTv },
      )
      expect.unreachable('Seharusnya melempar 403')
    } catch (err) {
      expect(err).toBeInstanceOf(Response)
      expect((err as Response).status).toBe(403)
    }
    expect(segarkanTv).not.toHaveBeenCalled()
  })
})

describe('jalankanSimpanJadwalPengaturan', () => {
  it('koreksiMenit = 11 → error validasi dan tidak memanggil segarkanTv', async () => {
    const segarkanTv = vi.fn(async () => {})
    await expect(
      jalankanSimpanJadwalPengaturan(
        uji.db,
        ADMIN,
        {
          ...INPUT_JADWAL,
          koreksiMenit: { ...INPUT_JADWAL.koreksiMenit, isya: 11 },
        },
        { segarkanTv },
      ),
    ).rejects.toThrow()
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('sukses menyimpan pengaturan jadwal dan memanggil segarkanTv sekali', async () => {
    const segarkanTv = vi.fn(async () => {})
    const res = await jalankanSimpanJadwalPengaturan(
      uji.db,
      ADMIN,
      INPUT_JADWAL,
      { segarkanTv },
    )
    expect(res.ok).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    const m = await bacaMasjid(uji.db)
    expect(m?.koreksiMenit).toEqual(INPUT_JADWAL.koreksiMenit)
    expect(m?.iqamahMenit).toEqual(INPUT_JADWAL.iqamahMenit)
    expect(m?.durasiSalatMenit).toBe(10)
    expect(m?.durasiJumatMenit).toBe(45)
    expect(m?.koreksiHijriah).toBe(0)
    expect(m?.ramadanSelisihHari).toBe(0)
  })

  it('menyimpan selisih awal Ramadan dan memanggil segarkanTv', async () => {
    const segarkanTv = vi.fn(async () => {})
    await jalankanSimpanJadwalPengaturan(
      uji.db,
      ADMIN,
      { ...INPUT_JADWAL, ramadanSelisihHari: -2 },
      { segarkanTv },
    )
    expect(segarkanTv).toHaveBeenCalledTimes(1)
    expect((await bacaMasjid(uji.db))?.ramadanSelisihHari).toBe(-2)
  })

  it('skema selisih awal Ramadan: -3 dan +3 lolos; ±4 dan non-bilangan-bulat ditolak', () => {
    const coba = (v: unknown) =>
      SkemaJadwalPengaturan.safeParse({
        ...INPUT_JADWAL,
        ramadanSelisihHari: v,
      })
    expect(coba(-3).success).toBe(true)
    expect(coba(3).success).toBe(true)
    expect(coba(0).success).toBe(true)
    for (const buruk of [4, -4, 1.5, Number.NaN, '1']) {
      const r = coba(buruk)
      expect(r.success).toBe(false)
    }
    const r = coba(4)
    expect(!r.success && r.error.issues[0].message).toBe(
      'Selisih awal Ramadan harus antara -3 sampai +3 hari',
    )
  })
})

describe('jalankanSimpanProfilMasjid', () => {
  it('lokasi tidak berubah → tidak memanggil ambilUlang, tetap memanggil segarkanTv', async () => {
    const segarkanTv = vi.fn(async () => {})
    const ambilUlang = vi.fn(async () => ({
      bulan: [],
      ramadan: 'tidak-ada' as const,
    }))
    const res = await jalankanSimpanProfilMasjid(
      uji.db,
      ADMIN,
      { ...INPUT_PROFIL, nama: 'Masjid Al Akhyar Baru' },
      { segarkanTv, ambilUlang, nowMs: NOW },
    )
    expect(res.lokasiBerubah).toBe(false)
    expect(ambilUlang).not.toHaveBeenCalled()
    expect(segarkanTv).toHaveBeenCalledTimes(1)
    expect((await bacaMasjid(uji.db))?.nama).toBe('Masjid Al Akhyar Baru')
  })

  it('lokasi berubah → memanggil ambilUlang dengan lokasiBerubah: true dan segarkanTv', async () => {
    const segarkanTv = vi.fn(async () => {})
    const ambilUlang = vi.fn(async () => ({
      bulan: [],
      ramadan: 'tidak-ada' as const,
    }))
    const res = await jalankanSimpanProfilMasjid(
      uji.db,
      ADMIN,
      {
        ...INPUT_PROFIL,
        provinsi: 'DKI Jakarta',
        kabkota: 'Kota Jakarta Selatan',
        lat: -6.26,
        lng: 106.81,
        zonaWaktu: 'Asia/Jakarta',
      },
      { segarkanTv, ambilUlang, client: equranSukses, nowMs: NOW },
    )
    expect(res.lokasiBerubah).toBe(true)
    expect(ambilUlang).toHaveBeenCalledTimes(1)
    expect(ambilUlang).toHaveBeenCalledWith(uji.db, NOW, equranSukses, {
      lokasiBerubah: true,
    })
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })
})

describe('jalankanSimpanTema', () => {
  it('menyimpan tema valid dan memanggil segarkanTv sekali', async () => {
    const segarkanTv = vi.fn(async () => {})
    await jalankanSimpanTema(uji.db, ADMIN, { tema: 'kobalt' }, { segarkanTv })
    expect((await bacaMasjid(uji.db))?.tema).toBe('kobalt')
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('menolak nama tema tidak dikenal', async () => {
    const segarkanTv = vi.fn(async () => {})
    await expect(
      jalankanSimpanTema(uji.db, ADMIN, { tema: 'merah' }, { segarkanTv }),
    ).rejects.toThrow()
    expect(segarkanTv).not.toHaveBeenCalled()
  })
})

describe('jalankanAmbilUlangJadwal', () => {
  it('berhasil saat Kemenag tersedia dan memanggil segarkanTv sekali', async () => {
    const segarkanTv = vi.fn(async () => {})
    const res = await jalankanAmbilUlangJadwal(uji.db, ADMIN, {
      segarkanTv,
      client: equranSukses,
      nowMs: NOW,
    })
    expect(res.ok).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('mengembalikan ok: false dengan alasan jelas saat Kemenag gagal tanpa melempar error', async () => {
    const segarkanTv = vi.fn(async () => {})
    const equranMati: EquranClient = {
      ambilJadwalBulan: () =>
        Promise.reject(new EquranGagal('jaringan', 'Jaringan putus')),
      ambilImsakiyah: () =>
        Promise.reject(new EquranGagal('jaringan', 'Jaringan putus')),
    }
    const res = await jalankanAmbilUlangJadwal(uji.db, ADMIN, {
      segarkanTv,
      client: equranMati,
      nowMs: NOW,
    })
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.alasan).toMatch(/Kemenag|equran\.id/)
    }
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('mengembalikan alasan khusus saat provinsi atau kabkota kosong', async () => {
    await simpanMasjid(uji.db, { provinsi: null, kabkota: null })
    const segarkanTv = vi.fn(async () => {})
    const res = await jalankanAmbilUlangJadwal(uji.db, ADMIN, {
      segarkanTv,
      client: equranSukses,
      nowMs: NOW,
    })
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.alasan).toMatch(/Provinsi|kabupaten\/kota/i)
    }
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })
})
