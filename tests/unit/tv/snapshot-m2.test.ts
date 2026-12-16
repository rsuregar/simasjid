import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import {
  agenda,
  kasPos,
  pengumuman,
  petugasJumat,
  tayangan,
} from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'

const MASJID = {
  nama: 'Masjid Al Akhyar',
  alamat: 'Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
}

// Kamis, 2026-12-10 10:00 WITA
const NOW_MS = Date.parse('2026-12-10T02:00:00.000Z')
const DIBUAT_AWAL = new Date(NOW_MS)

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await uji.db.update(kasPos).set({ dibuatPada: DIBUAT_AWAL })
})
afterEach(() => uji.tutup())

describe('buatSnapshot M2', () => {
  it('memuat petugasJumat untuk Jumat terdekat (0..6 hari), bukan pekan depan', async () => {
    await simpanMasjid(uji.db, { ...MASJID, dibuatPada: DIBUAT_AWAL })
    await uji.db.insert(petugasJumat).values([
      {
        tanggal: '2026-12-11',
        khatib: 'Ustadz Terdekat',
        imam: 'Ustadz Imam',
        muadzin: 'Sdr. Muadzin',
        tema: 'Birrul Walidain',
        diperbaruiPada: new Date(NOW_MS + 10_000),
      },
      {
        tanggal: '2026-12-18',
        khatib: 'Ustadz Pekan Depan',
        imam: 'Ustadz Lain',
      },
    ])

    const snap = await buatSnapshot(uji.db, NOW_MS)
    expect(snap?.petugasJumat).toEqual({
      tanggal: '2026-12-11',
      khatib: 'Ustadz Terdekat',
      imam: 'Ustadz Imam',
      muadzin: 'Sdr. Muadzin',
      tema: 'Birrul Walidain',
    })
    expect(snap?.generatedAt).toBe(new Date(NOW_MS + 10_000).toISOString())
  })

  it('mengekspansi agenda mingguan dalam 7 hari serta menyaring tayangDiTv & soft delete', async () => {
    await simpanMasjid(uji.db, { ...MASJID, dibuatPada: DIBUAT_AWAL })
    await uji.db.insert(agenda).values([
      {
        judul: 'Kajian Pekanan',
        mulai: new Date('2026-12-05T10:30:00.000Z'), // Sabtu 18:30 WITA -> berulang Sabtu 2026-12-12
        selesai: new Date('2026-12-05T12:00:00.000Z'),
        pemateri: 'Ustadz Syamsul',
        tempat: 'Ruang Utama',
        tayangDiTv: true,
        berulang: 'mingguan',
        dibuatPada: new Date(NOW_MS + 20_000),
      },
      {
        judul: 'Rapat Internal',
        mulai: new Date('2026-12-11T11:00:00.000Z'),
        tayangDiTv: false,
        berulang: 'tidak',
      },
      {
        judul: 'Agenda Dihapus',
        mulai: new Date('2026-12-11T11:00:00.000Z'),
        tayangDiTv: true,
        berulang: 'tidak',
        dihapusPada: new Date(NOW_MS),
      },
    ])

    const snap = await buatSnapshot(uji.db, NOW_MS)
    expect(snap?.agenda).toHaveLength(1)
    expect(snap?.agenda?.[0]).toMatchObject({
      judul: 'Kajian Pekanan',
      pemateri: 'Ustadz Syamsul',
      tempat: 'Ruang Utama',
    })
    expect(snap?.agenda?.[0].mulai).toBe('2026-12-12T10:30:00.000Z')
    expect(snap?.generatedAt).toBe(new Date(NOW_MS + 20_000).toISOString())
  })

  it('menyaring tayangan aktif dalam rentang tanggal dan mengurutkan berdasarkan urutan, id', async () => {
    await simpanMasjid(uji.db, { ...MASJID, dibuatPada: DIBUAT_AWAL })
    await uji.db.insert(tayangan).values([
      {
        jenis: 'teks',
        judul: 'Kedua',
        isi: 'Isi kedua',
        mulaiTanggal: '2026-12-01',
        selesaiTanggal: '2026-12-20',
        urutan: 2,
        aktif: true,
        dibuatPada: DIBUAT_AWAL,
      },
      {
        jenis: 'poster',
        judul: 'Pertama',
        gambarUrl: '/api/media/poster/a.jpg',
        lebar: 1080,
        tinggi: 1350,
        sorot: true,
        mulaiTanggal: '2026-12-10',
        selesaiTanggal: null,
        urutan: 1,
        aktif: true,
        dibuatPada: new Date(NOW_MS + 30_000),
      },
      {
        jenis: 'teks',
        judul: 'Nonaktif',
        isi: 'Tidak tayang',
        mulaiTanggal: '2026-12-01',
        urutan: 0,
        aktif: false,
      },
      {
        jenis: 'teks',
        judul: 'Kedaluwarsa',
        isi: 'Sudah lewat',
        mulaiTanggal: '2026-12-01',
        selesaiTanggal: '2026-12-09',
        urutan: 0,
        aktif: true,
      },
      {
        jenis: 'teks',
        judul: 'Belum Mulai',
        isi: 'Besok baru mulai',
        mulaiTanggal: '2026-12-11',
        urutan: 0,
        aktif: true,
      },
      {
        jenis: 'teks',
        judul: 'Dihapus',
        isi: 'Soft delete',
        mulaiTanggal: '2026-12-01',
        urutan: 0,
        aktif: true,
        dihapusPada: new Date(NOW_MS),
      },
    ])

    const snap = await buatSnapshot(uji.db, NOW_MS)
    expect(snap?.tayangan?.map((t) => t.judul)).toEqual(['Pertama', 'Kedua'])
    expect(snap?.generatedAt).toBe(new Date(NOW_MS + 30_000).toISOString())
  })

  it('menyertakan QRIS dan fotoLatarUrl hanya jika valid & aktif', async () => {
    await simpanMasjid(uji.db, {
      ...MASJID,
      dibuatPada: DIBUAT_AWAL,
      tema: 'foto',
      fotoLatarUrl: '/api/media/foto-tema/masjid.jpg',
      qrisUrl: '/api/media/qris/qr.png',
      qrisPenerima: 'DKM Al Akhyar',
      qrisAjakan: 'Mari berinfaq',
      qrisTampil: false,
      qrisDiperbaruiPada: new Date(NOW_MS + 40_000),
    })

    const snapNonaktif = await buatSnapshot(uji.db, NOW_MS)
    expect(snapNonaktif?.qris).toBeNull()
    expect(snapNonaktif?.masjid.fotoLatarUrl).toBe(
      '/api/media/foto-tema/masjid.jpg',
    )
    expect(snapNonaktif?.masjid.tema).toBe('foto')

    await simpanMasjid(uji.db, { qrisTampil: true })
    const snapAktif = await buatSnapshot(uji.db, NOW_MS)
    expect(snapAktif?.qris).toEqual({
      url: '/api/media/qris/qr.png',
      penerima: 'DKM Al Akhyar',
      ajakan: 'Mari berinfaq',
    })
    expect(snapAktif?.generatedAt).toBe(new Date(NOW_MS + 40_000).toISOString())
  })

  it('menyertakan pengumuman darurat & duka aktif dan otomatis gugur setelah selesai lewat', async () => {
    await simpanMasjid(uji.db, { ...MASJID, dibuatPada: DIBUAT_AWAL })
    const selesaiDarurat = new Date(NOW_MS + 900_000)
    const selesaiDuka = new Date(NOW_MS + 3_600_000)

    await uji.db.insert(pengumuman).values([
      {
        jenis: 'darurat',
        judul: 'Dihentikan',
        isi: 'Sudah distop',
        mulai: new Date(NOW_MS - 60_000),
        selesai: selesaiDarurat,
        dihentikanPada: new Date(NOW_MS - 10_000),
      },
      {
        jenis: 'darurat',
        judul: 'Darurat Aktif',
        isi: 'Segera cek parkiran',
        mulai: new Date(NOW_MS - 5_000),
        selesai: selesaiDarurat,
        dibuatPada: new Date(NOW_MS + 50_000),
      },
      {
        jenis: 'duka',
        judul: "Innalillahi wa inna ilaihi raji'un",
        namaAlmarhum: 'Bpk. Ahmad',
        keteranganDuka: 'Ketua RW',
        isi: 'Dimakamkan besok pagi',
        mulai: new Date(NOW_MS - 5_000),
        selesai: selesaiDuka,
        dibuatPada: new Date(NOW_MS + 50_000),
      },
    ])

    const snapAktif = await buatSnapshot(uji.db, NOW_MS)
    expect(snapAktif?.pengumuman?.darurat?.judul).toBe('Darurat Aktif')
    expect(snapAktif?.pengumuman?.duka?.namaAlmarhum).toBe('Bpk. Ahmad')
    expect(snapAktif?.generatedAt).toBe(new Date(NOW_MS + 50_000).toISOString())

    // Saat waktu melewati selesaiDarurat tanpa write DB, darurat harus otomatis gugur
    const snapSetelahDaruratHabis = await buatSnapshot(
      uji.db,
      selesaiDarurat.getTime(),
    )
    expect(snapSetelahDaruratHabis?.pengumuman?.darurat).toBeNull()
    expect(snapSetelahDaruratHabis?.pengumuman?.duka?.namaAlmarhum).toBe(
      'Bpk. Ahmad',
    )
  })
})
