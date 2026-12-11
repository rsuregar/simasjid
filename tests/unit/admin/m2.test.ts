import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { buatDbUji } from '../db/helper'
import { auditQris } from '#/lib/db/schema'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'
import {
  jalankanSimpanFotoLatar,
  jalankanSimpanTema,
  jalankanSimpanTemaThumbnail,
} from '#/lib/admin/aksi'
import {
  agendaDalam7Hari,
  aturUrutanTayangan,
  buatPengumumanDarurat,
  buatPengumumanDuka,
  daftarAgenda,
  daftarPengumuman,
  daftarPetugasJumat,
  daftarTayangan,
  hapusAgenda,
  hapusPetugasJumat,
  hapusTayangan,
  hentikanPengumuman,
  simpanAgenda,
  simpanPetugasJumat,
  simpanQris,
  simpanRunningText,
  simpanTayangan,
  ubahAktifTayangan,
} from '#/lib/admin/aksi-m2'
import { daftarPeringatan } from '#/lib/admin/peringatan'

const NOW = Date.parse('2026-12-11T05:00:00Z') // Jumat, 2026-12-11 13:00 WITA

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

describe('kontrol peran M2', () => {
  it('tanpa sesi → redirect ke /masuk', async () => {
    try {
      await simpanRunningText(uji.db, null, { runningText: 'Tes' })
      expect.unreachable('Seharusnya melempar redirect')
    } catch (err) {
      expect(isRedirectError(err)).toBe(true)
    }
  })

  it('editor boleh kelola petugas/agenda/tayangan/ticker/pengumuman, dilarang QRIS/foto latar/thumbnail', async () => {
    const segarkanTv = vi.fn(async () => {})
    await simpanPetugasJumat(
      uji.db,
      EDITOR,
      { tanggal: '2026-12-11', khatib: 'Ustadz A', imam: 'Ustadz B' },
      { segarkanTv },
    )
    await simpanRunningText(
      uji.db,
      EDITOR,
      { runningText: 'Luruskan dan rapatkan shaf' },
      { segarkanTv },
    )
    expect(segarkanTv).toHaveBeenCalledTimes(2)

    await harapkan403(() =>
      simpanQris(
        uji.db,
        EDITOR,
        {
          qrisUrl: '/api/media/qris/a.png',
          qrisPenerima: 'DKM',
          qrisTampil: true,
        },
        { segarkanTv },
      ),
    )
    await harapkan403(() =>
      jalankanSimpanFotoLatar(
        uji.db,
        EDITOR,
        { fotoLatarUrl: '/api/media/foto-tema/a.webp' },
        { segarkanTv },
      ),
    )
    await harapkan403(() =>
      jalankanSimpanTemaThumbnail(
        uji.db,
        EDITOR,
        { tema: 'zaitun', url: '/api/media/thumbnail-tema/z.webp' },
        { segarkanTv },
      ),
    )
  })

  it('bendahara boleh kelola QRIS dan tercatat di auditQris, dilarang kelola tayangan/petugas/ticker', async () => {
    const segarkanTv = vi.fn(async () => {})
    await simpanQris(
      uji.db,
      BENDAHARA,
      {
        qrisUrl: '/api/media/qris/infaq.png',
        qrisPenerima: 'DKM Masjid Al Akhyar',
        qrisAjakan: 'Mari berinfaq untuk kemakmuran masjid',
        qrisTampil: true,
      },
      { segarkanTv, nowMs: NOW },
    )
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    const m = await bacaMasjid(uji.db)
    expect(m?.qrisUrl).toBe('/api/media/qris/infaq.png')
    expect(m?.qrisPenerima).toBe('DKM Masjid Al Akhyar')
    expect(m?.qrisTampil).toBe(true)
    expect(m?.qrisDiperbaruiOleh).toBe('Bendahara Masjid')

    const audit = await uji.db.select().from(auditQris)
    expect(audit).toHaveLength(1)
    expect(audit[0].olehUserId).toBe('u-bendahara')
    expect(audit[0].olehNama).toBe('Bendahara Masjid')
    expect(audit[0].qrisTampil).toBe(true)

    await harapkan403(() =>
      simpanTayangan(
        uji.db,
        BENDAHARA,
        {
          jenis: 'teks',
          judul: 'Info',
          isi: 'Isi',
          mulaiTanggal: '2026-12-11',
        },
        { segarkanTv },
      ),
    )
    await harapkan403(() =>
      simpanPetugasJumat(
        uji.db,
        BENDAHARA,
        { tanggal: '2026-12-11', khatib: 'K', imam: 'I' },
        { segarkanTv },
      ),
    )
    await harapkan403(() =>
      simpanRunningText(uji.db, BENDAHARA, { runningText: 'Tes' }, { segarkanTv }),
    )
  })
})

describe('tema foto latar & thumbnail tema', () => {
  it('tema foto ditolak sebelum fotoLatarUrl diunggah, berhasil setelahnya', async () => {
    const segarkanTv = vi.fn(async () => {})
    await expect(
      jalankanSimpanTema(uji.db, ADMIN, { tema: 'foto' }, { segarkanTv }),
    ).rejects.toThrow(/Unggah foto latar masjid terlebih dahulu/)
    expect(segarkanTv).not.toHaveBeenCalled()

    await jalankanSimpanFotoLatar(
      uji.db,
      ADMIN,
      { fotoLatarUrl: '/api/media/foto-tema/masjid.webp' },
      { segarkanTv },
    )
    await jalankanSimpanTema(uji.db, ADMIN, { tema: 'foto' }, { segarkanTv })
    const m = await bacaMasjid(uji.db)
    expect(m?.tema).toBe('foto')
    expect(m?.fotoLatarUrl).toBe('/api/media/foto-tema/masjid.webp')
  })

  it('simpan dan hapus thumbnail tema per kunci tema', async () => {
    const segarkanTv = vi.fn(async () => {})
    await jalankanSimpanTemaThumbnail(
      uji.db,
      ADMIN,
      { tema: 'kobalt', url: '/api/media/thumbnail-tema/kobalt.webp' },
      { segarkanTv },
    )
    expect((await bacaMasjid(uji.db))?.temaThumbnails).toEqual({
      kobalt: '/api/media/thumbnail-tema/kobalt.webp',
    })

    await jalankanSimpanTemaThumbnail(
      uji.db,
      ADMIN,
      { tema: 'kobalt', url: null },
      { segarkanTv },
    )
    expect((await bacaMasjid(uji.db))?.temaThumbnails).toEqual({})
  })
})

describe('petugasJumat & peringatan', () => {
  it('menolak tanggal bukan hari Jumat dan melakukan upsert untuk Jumat yang sama', async () => {
    const segarkanTv = vi.fn(async () => {})
    await expect(
      simpanPetugasJumat(
        uji.db,
        EDITOR,
        { tanggal: '2026-12-10', khatib: 'Ustadz A', imam: 'Ustadz B' },
        { segarkanTv },
      ),
    ).rejects.toThrow(/hari Jumat/)

    await simpanPetugasJumat(
      uji.db,
      EDITOR,
      {
        tanggal: '2026-12-11',
        khatib: 'Ustadz Pertama',
        imam: 'Ustadz Imam',
        muadzin: 'Bilal 1',
        tema: 'Keutamaan Sedekah',
      },
      { segarkanTv },
    )
    await simpanPetugasJumat(
      uji.db,
      EDITOR,
      {
        tanggal: '2026-12-11',
        khatib: 'Ustadz Kedua',
        imam: 'Ustadz Imam Baru',
      },
      { segarkanTv },
    )

    const daftar = await daftarPetugasJumat(uji.db)
    expect(daftar).toHaveLength(1)
    expect(daftar[0].khatib).toBe('Ustadz Kedua')
    expect(daftar[0].muadzin).toBeNull()

    await hapusPetugasJumat(uji.db, EDITOR, daftar[0].id, { segarkanTv })
    expect(await daftarPetugasJumat(uji.db)).toHaveLength(0)
  })

  it('daftarPeringatan memunculkan petugas-jumat-kosong bila Jumat terdekat kosong', async () => {
    const awal = await daftarPeringatan(uji.db, NOW)
    expect(awal.some((p) => p.kode === 'petugas-jumat-kosong')).toBe(true)

    await simpanPetugasJumat(uji.db, EDITOR, {
      tanggal: '2026-12-11',
      khatib: 'Ustadz Khatib',
      imam: 'Ustadz Imam',
    })

    const sesudah = await daftarPeringatan(uji.db, NOW)
    expect(sesudah.some((p) => p.kode === 'petugas-jumat-kosong')).toBe(false)
  })
})

describe('agenda & agendaDalam7Hari', () => {
  it('mengekspansi agenda mingguan dalam jendela 7 hari tanpa melewati berulangSampai dan mengecualikan soft-delete', async () => {
    const segarkanTv = vi.fn(async () => {})
    const res1 = await simpanAgenda(
      uji.db,
      EDITOR,
      {
        judul: 'Kajian Ba\'da Maghrib',
        mulai: '2026-12-04T18:30:00+08:00', // Jumat pekan lalu
        selesai: '2026-12-04T19:30:00+08:00',
        pemateri: 'Ustadz X',
        tempat: 'Ruang Utama',
        tayangDiTv: true,
        berulang: 'mingguan',
        berulangSampai: '2026-12-15',
      },
      { segarkanTv },
    )
    const res2 = await simpanAgenda(
      uji.db,
      EDITOR,
      {
        judul: 'Rapat Pengurus',
        mulai: '2026-12-12T20:00:00+08:00',
        tayangDiTv: false,
        berulang: 'tidak',
      },
      { segarkanTv },
    )
    const res3 = await simpanAgenda(
      uji.db,
      EDITOR,
      {
        judul: 'Akan Dihapus',
        mulai: '2026-12-13T10:00:00+08:00',
        tayangDiTv: true,
        berulang: 'tidak',
      },
      { segarkanTv },
    )

    await hapusAgenda(uji.db, EDITOR, res3.baris.id, { segarkanTv })
    const semua = await daftarAgenda(uji.db)
    expect(semua.map((a) => a.id)).toEqual([res1.baris.id, res2.baris.id])

    // HARI INI = 2026-12-11 (Jumat). Jendela [2026-12-11 .. 2026-12-17].
    const kejadian = agendaDalam7Hari(semua, '2026-12-11', 'Asia/Makassar', NOW)
    expect(kejadian).toHaveLength(1)
    expect(kejadian[0].tanggal).toBe('2026-12-11')
    expect(kejadian[0].judul).toBe("Kajian Ba'da Maghrib")

    // Jika digeser ke 2026-12-18 (lewat berulangSampai 2026-12-15), tidak muncul lagi.
    const lewatBatas = agendaDalam7Hari(
      semua,
      '2026-12-18',
      'Asia/Makassar',
      Date.parse('2026-12-18T00:00:00Z'),
    )
    expect(lewatBatas).toHaveLength(0)
  })
})

describe('tayangan, QRIS, running text, & pengumuman', () => {
  it('mengelola tayangan: urutan otomatis, ubah urutan, toggle aktif, dan soft delete', async () => {
    const segarkanTv = vi.fn(async () => {})
    const t1 = await simpanTayangan(
      uji.db,
      EDITOR,
      {
        jenis: 'teks',
        judul: 'Pengumuman 1',
        isi: 'Isi 1',
        mulaiTanggal: '2026-12-11',
      },
      { segarkanTv },
    )
    const t2 = await simpanTayangan(
      uji.db,
      EDITOR,
      {
        jenis: 'poster',
        judul: 'Poster 1',
        gambarUrl: '/api/media/poster/p1.webp',
        lebar: 1080,
        tinggi: 1350,
        sorot: true,
        mulaiTanggal: '2026-12-11',
      },
      { segarkanTv },
    )
    expect(t1.baris.urutan).toBe(0)
    expect(t2.baris.urutan).toBe(1)

    await aturUrutanTayangan(
      uji.db,
      EDITOR,
      { ids: [t2.baris.id, t1.baris.id] },
      { segarkanTv },
    )
    await ubahAktifTayangan(
      uji.db,
      EDITOR,
      { id: t1.baris.id, aktif: false },
      { segarkanTv },
    )

    const aktif = await daftarTayangan(uji.db)
    expect(aktif.map((x) => [x.id, x.urutan, x.aktif])).toEqual([
      [t2.baris.id, 0, true],
      [t1.baris.id, 1, false],
    ])

    await hapusTayangan(uji.db, EDITOR, t1.baris.id, { segarkanTv })
    const setelahHapus = await daftarTayangan(uji.db)
    expect(setelahHapus.map((x) => x.id)).toEqual([t2.baris.id])
  })

  it('validasi QRIS menuntut qrisUrl dan qrisPenerima saat qrisTampil = true', async () => {
    await expect(
      simpanQris(uji.db, BENDAHARA, {
        qrisUrl: null,
        qrisPenerima: 'DKM',
        qrisTampil: true,
      }),
    ).rejects.toThrow(/Unggah gambar QRIS/)

    await expect(
      simpanQris(uji.db, BENDAHARA, {
        qrisUrl: '/api/media/qris/a.png',
        qrisPenerima: '',
        qrisTampil: true,
      }),
    ).rejects.toThrow(/Nama penerima QRIS/)
  })

  it('menangani bentrok pengumuman darurat dengan konfirmasi, gantiAktif, duka, dan hentikan', async () => {
    const segarkanTv = vi.fn(async () => {})
    const pertama = await buatPengumumanDarurat(
      uji.db,
      EDITOR,
      {
        judul: 'Mobil Menghalangi Jalan',
        isi: 'Mohon pemilik B 1234 XYZ memindahkan kendaraan.',
        durasiMenit: 15,
      },
      { segarkanTv, nowMs: NOW },
    )
    expect(pertama.ok).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    const bentrok = await buatPengumumanDarurat(
      uji.db,
      EDITOR,
      {
        judul: 'Darurat Baru',
        isi: 'Isi baru',
        durasiMenit: 60,
      },
      { segarkanTv, nowMs: NOW + 60_000 },
    )
    expect(bentrok.ok).toBe(false)
    if (!bentrok.ok) {
      expect(bentrok.butuhKonfirmasi).toBe(true)
      expect(bentrok.aktifSaatIni.judul).toBe('Mobil Menghalangi Jalan')
    }
    expect(segarkanTv).toHaveBeenCalledTimes(1)

    const ganti = await buatPengumumanDarurat(
      uji.db,
      EDITOR,
      {
        judul: 'Darurat Pengganti',
        isi: 'Isi pengganti',
        durasiMenit: 60,
        gantiAktif: true,
      },
      { segarkanTv, nowMs: NOW + 120_000 },
    )
    expect(ganti.ok).toBe(true)

    const duka = await buatPengumumanDuka(
      uji.db,
      EDITOR,
      {
        namaAlmarhum: 'H. Fulan bin Fulan',
        keteranganDuka: 'Warga RT 04',
        isi: 'Jenazah disalatkan ba\'da Dzuhur di masjid.',
      },
      { segarkanTv, nowMs: NOW + 180_000 },
    )
    expect(duka.baris.jenis).toBe('duka')
    expect(duka.baris.selesai.getTime() - duka.baris.mulai.getTime()).toBe(
      1440 * 60_000,
    )

    await hentikanPengumuman(uji.db, EDITOR, duka.baris.id, {
      segarkanTv,
      nowMs: NOW + 240_000,
    })

    const semua = await daftarPengumuman(uji.db, NOW + 240_000)
    expect(semua).toHaveLength(3)
    const daruratLama = semua.find((p) => p.judul === 'Mobil Menghalangi Jalan')
    const dukaRow = semua.find((p) => p.id === duka.baris.id)
    expect(daruratLama?.dihentikanPada).not.toBeNull()
    expect(dukaRow?.dihentikanPada).not.toBeNull()
  })
})
