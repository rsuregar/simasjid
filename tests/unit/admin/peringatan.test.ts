import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { jadwalSalat, petugasJumat } from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { simpanMasjid } from '#/lib/masjid/repo'
import { daftarPeringatan } from '#/lib/admin/peringatan'
import { tambahHari } from '#/lib/waktu/zona'

const NOW = Date.parse('2026-12-11T05:00:00Z') // 13:00 WITA, 2026-12-11
const HARI_INI = '2026-12-11'
const HARI_MS = 86_400_000

const MASJID_DASAR = {
  nama: 'Masjid Al Akhyar',
  alamat: 'Jl. Perintis Kemerdekaan',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
})
afterEach(() => uji.tutup())

describe('daftarPeringatan', () => {
  it('kosong jika masjid belum diatur', async () => {
    expect(await daftarPeringatan(uji.db, NOW)).toEqual([])
  })

  it('tidak ada peringatan bila 7 hari ke depan bersumber kemenag, sinkron tidak gagal, dan petugas Jumat terisi', async () => {
    await simpanMasjid(uji.db, MASJID_DASAR)
    await uji.db.insert(petugasJumat).values({
      tanggal: HARI_INI,
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })
    const baris = Array.from({ length: 7 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    expect(await daftarPeringatan(uji.db, NOW)).toEqual([])
  })

  it('3 hari hitung → pesan jadwal-cadangan dengan jumlah hari tepat', async () => {
    await simpanMasjid(uji.db, MASJID_DASAR)
    await uji.db.insert(petugasJumat).values({
      tanggal: HARI_INI,
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })
    const baris = Array.from({ length: 7 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: i < 3 ? 'hitung' : 'kemenag',
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    const hasil = await daftarPeringatan(uji.db, NOW)
    expect(hasil).toEqual([
      {
        kode: 'jadwal-cadangan',
        pesan:
          'Jadwal 3 hari ke depan memakai perhitungan lokal karena jadwal Kemenag belum berhasil diambil. Coba ambil ulang',
      },
    ])
  })

  it('hari yang tidak ada di DB dalam 7 hari ke depan ikut dihitung sebagai cadangan', async () => {
    await simpanMasjid(uji.db, MASJID_DASAR)
    await uji.db.insert(petugasJumat).values({
      tanggal: HARI_INI,
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })
    const baris = Array.from({ length: 5 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    const hasil = await daftarPeringatan(uji.db, NOW)
    expect(hasil).toEqual([
      {
        kode: 'jadwal-cadangan',
        pesan:
          'Jadwal 2 hari ke depan memakai perhitungan lokal karena jadwal Kemenag belum berhasil diambil. Coba ambil ulang',
      },
    ])
  })

  it('gagal sinkron 1 hari lalu → belum memunculkan peringatan sinkron-gagal', async () => {
    await simpanMasjid(uji.db, {
      ...MASJID_DASAR,
      sinkronGagalSejak: new Date(NOW - HARI_MS),
    })
    await uji.db.insert(petugasJumat).values({
      tanggal: HARI_INI,
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })
    const baris = Array.from({ length: 7 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    const hasil = await daftarPeringatan(uji.db, NOW)
    expect(hasil).toEqual([])
  })

  it('gagal sinkron 2 hari atau lebih → memunculkan peringatan sinkron-gagal', async () => {
    await simpanMasjid(uji.db, {
      ...MASJID_DASAR,
      sinkronGagalSejak: new Date(NOW - 2 * HARI_MS),
    })
    await uji.db.insert(petugasJumat).values({
      tanggal: HARI_INI,
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })
    const baris = Array.from({ length: 7 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    const hasil = await daftarPeringatan(uji.db, NOW)
    expect(hasil).toEqual([
      {
        kode: 'sinkron-gagal',
        pesan:
          'Sinkronisasi jadwal Kemenag gagal selama 2 hari atau lebih. Periksa koneksi atau nama wilayah lalu coba ambil ulang',
      },
    ])
  })

  it('petugas Jumat terdekat kosong → memunculkan peringatan petugas-jumat-kosong', async () => {
    await simpanMasjid(uji.db, MASJID_DASAR)
    const baris = Array.from({ length: 7 }, (_, i) => ({
      ...hitungJadwal(
        tambahHari(HARI_INI, i),
        MASJID_DASAR.lat,
        MASJID_DASAR.lng,
        'Asia/Makassar',
      ),
      sumber: 'kemenag' as const,
    }))
    await uji.db.insert(jadwalSalat).values(baris)

    const hasil = await daftarPeringatan(uji.db, NOW)
    expect(hasil).toEqual([
      {
        kode: 'petugas-jumat-kosong',
        pesan: 'Petugas Jumat ini belum diisi',
      },
    ])
  })
})
