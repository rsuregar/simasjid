import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { buatDbUji } from '../db/helper'
import { jalankanSimpanPengaturanSuara } from '#/lib/admin/aksi'
import {
  daftarSiaran,
  hapusSiaran,
  siaranDalamJendela,
  simpanSiaran,
  ubahAktifSiaran,
} from '#/lib/admin/aksi-m3'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'

const NOW = Date.parse('2026-12-11T05:00:00Z') // Jumat 2026-12-11 13:00 WITA

const ADMIN = {
  id: 'u-admin',
  nama: 'Admin Masjid',
  peran: ['admin'],
  nonaktifPada: null,
}
const EDITOR = {
  id: 'u-editor',
  nama: 'Editor Konten',
  peran: ['editor'],
  nonaktifPada: null,
}
const BENDAHARA = {
  id: 'u-bendahara',
  nama: 'Bendahara Masjid',
  peran: ['bendahara'],
  nonaktifPada: null,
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

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await simpanMasjid(uji.db, INPUT_PROFIL)
})
afterEach(() => uji.tutup())

async function harapkan403(aksi: () => Promise<unknown>) {
  try {
    await aksi()
    expect.unreachable('Seharusnya melempar 403')
  } catch (err) {
    expect(err).toBeInstanceOf(Response)
    expect((err as Response).status).toBe(403)
  }
}

describe('kontrol peran M3', () => {
  it('tanpa sesi → redirect ke /masuk', async () => {
    try {
      await simpanSiaran(uji.db, null, {
        jenis: 'youtube',
        judul: 'Kajian',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-11T19:00:00+08:00',
        selesai: '2026-12-11T20:00:00+08:00',
      })
      expect.unreachable('Seharusnya melempar redirect')
    } catch (err) {
      expect(isRedirectError(err)).toBe(true)
    }
  })

  it('editor boleh kelola siaran, dilarang ubah pengaturan suara; bendahara dilarang kelola siaran', async () => {
    const segarkanTv = vi.fn(async () => {})
    const res = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'youtube',
        judul: 'Kajian Subuh',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-12T05:30:00+08:00',
        selesai: '2026-12-12T06:30:00+08:00',
      },
      { segarkanTv },
    )
    expect(res.ok).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    await harapkan403(() =>
      jalankanSimpanPengaturanSuara(
        uji.db,
        EDITOR,
        { bunyiPengingat: 'bip', suaraPengumuman: true },
        { segarkanTv },
      ),
    )

    await harapkan403(() =>
      simpanSiaran(
        uji.db,
        BENDAHARA,
        {
          jenis: 'youtube',
          judul: 'Dilarang',
          url: 'https://youtu.be/dQw4w9WgXcQ',
          mulai: '2026-12-13T05:30:00+08:00',
          selesai: '2026-12-13T06:30:00+08:00',
        },
        { segarkanTv },
      ),
    )
  })
})

describe('simpanSiaran & validasi YouTube / Murottal', () => {
  it('menyimpan siaran YouTube dengan videoId bersih dan siaran Murottal', async () => {
    const segarkanTv = vi.fn(async () => {})
    const yt = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'youtube',
        judul: 'Kajian Tafsir Ibnu Katsir',
        pemateri: 'Ustadz Fulan',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s',
        isSiaranLangsung: true,
        mulai: '2026-12-11T19:00:00+08:00',
        selesai: '2026-12-11T20:30:00+08:00',
        berulang: 'tidak',
      },
      { segarkanTv },
    )
    expect(yt.baris.videoId).toBe('dQw4w9WgXcQ')
    expect(yt.baris.isSiaranLangsung).toBe(true)

    const mur = await simpanSiaran(
      uji.db,
      ADMIN,
      {
        jenis: 'murottal',
        judul: 'Murottal Al-Kahfi',
        qari: '05',
        qariNama: 'Misyari Rasyid Al-Afasi',
        suratNomor: 18,
        suratNama: 'Al-Kahfi',
        mulai: '2026-12-11T17:00:00+08:00',
        selesai: '2026-12-11T18:00:00+08:00',
        berulang: 'mingguan',
      },
      { segarkanTv },
    )
    expect(mur.baris.jenis).toBe('murottal')
    expect(mur.baris.qari).toBe('05')
    expect(mur.baris.suratNomor).toBe(18)

    const semua = await daftarSiaran(uji.db)
    expect(semua).toHaveLength(2)
  })

  it('menolak durasi tidak valid (> 12 jam atau selesai <= mulai) serta payload YouTube/Murottal tidak lengkap', async () => {
    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'youtube',
        judul: 'Terbalik',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-11T19:00:00+08:00',
        selesai: '2026-12-11T19:00:00+08:00',
      }),
    ).rejects.toThrow(/lebih akhir/)

    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'youtube',
        judul: 'Terlalu Lama',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-11T08:00:00+08:00',
        selesai: '2026-12-11T21:00:00+08:00',
      }),
    ).rejects.toThrow(/maksimal 12 jam/)

    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'youtube',
        judul: 'Link Salah',
        url: 'https://example.com/video',
        mulai: '2026-12-11T08:00:00+08:00',
        selesai: '2026-12-11T09:00:00+08:00',
      }),
    ).rejects.toThrow(/YouTube tidak valid/)

    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'murottal',
        judul: 'Tanpa Surat',
        qari: '05',
        mulai: '2026-12-11T08:00:00+08:00',
        selesai: '2026-12-11T09:00:00+08:00',
      }),
    ).rejects.toThrow(/Pilih qari dan surat/)
  })
})

describe('deteksi bentrok, toggle aktif, soft delete, & siaranDalamJendela', () => {
  it('menolak bentrok langsung, bentrok harian, dan bentrok mingguan, tetapi mengizinkan jadwal berurutan tepat waktu', async () => {
    const segarkanTv = vi.fn(async () => {})
    const pertama = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'youtube',
        judul: 'Kajian Jumat Sore',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-11T16:00:00+08:00',
        selesai: '2026-12-11T17:00:00+08:00',
        berulang: 'mingguan',
      },
      { segarkanTv },
    )

    // Bentrok langsung di hari yang sama
    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'murottal',
        judul: 'Murottal Bentrok',
        qari: '05',
        suratNomor: 1,
        mulai: '2026-12-11T16:30:00+08:00',
        selesai: '2026-12-11T17:30:00+08:00',
      }),
    ).rejects.toThrow('Jadwal siaran bertabrakan dengan "Kajian Jumat Sore"')

    // Bentrok mingguan dengan harian di pekan berikutnya (Jumat 2026-12-18)
    await expect(
      simpanSiaran(uji.db, EDITOR, {
        jenis: 'murottal',
        judul: 'Murottal Harian',
        qari: '05',
        suratNomor: 36,
        mulai: '2026-12-12T16:15:00+08:00',
        selesai: '2026-12-12T16:45:00+08:00',
        berulang: 'harian',
      }),
    ).rejects.toThrow('Jadwal siaran bertabrakan dengan "Kajian Jumat Sore"')

    // Jadwal berurutan tepat (17:00 - 18:00) dan hari berbeda pada mingguan diizinkan
    const berurutan = await simpanSiaran(uji.db, EDITOR, {
      jenis: 'murottal',
      judul: 'Murottal Sebelum Maghrib',
      qari: '05',
      suratNomor: 36,
      mulai: '2026-12-11T17:00:00+08:00',
      selesai: '2026-12-11T18:00:00+08:00',
      berulang: 'harian',
    })
    expect(berurutan.ok).toBe(true)

    // Mengedit siaran yang sama tidak dianggap bentrok dengan dirinya sendiri
    const sunting = await simpanSiaran(uji.db, EDITOR, {
      id: pertama.baris.id,
      jenis: 'youtube',
      judul: 'Kajian Jumat Sore (Revisi)',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      mulai: '2026-12-11T16:00:00+08:00',
      selesai: '2026-12-11T17:00:00+08:00',
      berulang: 'mingguan',
    })
    expect(sunting.baris.judul).toBe('Kajian Jumat Sore (Revisi)')
  })

  it('mengelola ubahAktifSiaran, soft delete, dan ekspansi siaranDalamJendela', async () => {
    const segarkanTv = vi.fn(async () => {})
    const s1 = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'murottal',
        judul: 'Murottal Harian',
        qari: '05',
        suratNomor: 1,
        qariNama: 'Misyari Rasyid Al-Afasi',
        suratNama: 'Al-Fatihah',
        mulai: '2026-12-10T06:00:00+08:00',
        selesai: '2026-12-10T06:30:00+08:00',
        berulang: 'harian',
        berulangSampai: '2026-12-11',
      },
      { segarkanTv },
    )
    const s2 = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'youtube',
        judul: 'Kajian Jumat',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-04T19:00:00+08:00',
        selesai: '2026-12-04T20:00:00+08:00',
        berulang: 'mingguan',
      },
      { segarkanTv },
    )
    const s3 = await simpanSiaran(
      uji.db,
      EDITOR,
      {
        jenis: 'youtube',
        judul: 'Akan Dihapus',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        mulai: '2026-12-11T21:00:00+08:00',
        selesai: '2026-12-11T22:00:00+08:00',
      },
      { segarkanTv },
    )

    await hapusSiaran(uji.db, EDITOR, s3.baris.id, { segarkanTv, nowMs: NOW })
    await ubahAktifSiaran(
      uji.db,
      EDITOR,
      { id: s2.baris.id, aktif: false },
      { segarkanTv },
    )

    const daftar = await daftarSiaran(uji.db)
    expect(daftar.map((d) => d.id)).toEqual([s2.baris.id, s1.baris.id])

    // s2 nonaktif -> hanya s1 pada 2026-12-11 (karena berulangSampai 2026-12-11, tidak muncul di 2026-12-12)
    const occ1 = siaranDalamJendela(daftar, '2026-12-11', 'Asia/Makassar', 2)
    expect(occ1).toHaveLength(1)
    expect(occ1[0].judul).toBe('Murottal Harian')

    // Aktifkan kembali s2 -> muncul pada Jumat 2026-12-11 pukul 19:00-20:00 WITA
    await ubahAktifSiaran(
      uji.db,
      EDITOR,
      { id: s2.baris.id, aktif: true },
      { segarkanTv },
    )
    const daftarAktif = await daftarSiaran(uji.db)
    const occ2 = siaranDalamJendela(
      daftarAktif,
      '2026-12-11',
      'Asia/Makassar',
      2,
    )
    expect(occ2.map((o) => o.judul)).toEqual(['Murottal Harian', 'Kajian Jumat'])
    expect(occ2[1].mulai.toISOString()).toBe('2026-12-11T11:00:00.000Z')
    expect(occ2[1].selesai.toISOString()).toBe('2026-12-11T12:00:00.000Z')
  })
})

describe('jalankanSimpanPengaturanSuara', () => {
  it('menyimpan bunyiPengingat dan suaraPengumuman serta menyegarkan TV', async () => {
    const segarkanTv = vi.fn(async () => {})
    await jalankanSimpanPengaturanSuara(
      uji.db,
      ADMIN,
      { bunyiPengingat: 'nada', suaraPengumuman: true },
      { segarkanTv },
    )

    expect(segarkanTv).toHaveBeenCalledTimes(1)
    const m = await bacaMasjid(uji.db)
    expect(m?.bunyiPengingat).toBe('nada')
    expect(m?.suaraPengumuman).toBe(true)
  })
})
