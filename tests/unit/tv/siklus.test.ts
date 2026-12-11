import { describe, expect, it } from 'vitest'
import { IQAMAH_DEFAULT, type JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  DURASI_DUKA_MS,
  DURASI_SLIDE_MS,
  DURASI_SOROTAN_MS,
  INTERVAL_DUKA_MS,
  PUTARAN_SOROTAN,
  apakahPosterPotret,
  hitungTampilanNormal,
  kumpulkanSlide,
} from '#/lib/tv/siklus'
import type { TvSnapshot, TvTayanganItem } from '#/lib/tv/snapshot'
import { keEpoch, type ZonaWaktu } from '#/lib/waktu/zona'

const ZONA: ZonaWaktu = 'Asia/Makassar'

function buatHari(tanggal: string): JadwalHari {
  return {
    tanggal,
    imsak: '04:12',
    subuh: '04:22',
    terbit: '05:40',
    dhuha: '06:05',
    dzuhur: '11:58',
    ashar: '15:22',
    maghrib: '18:12',
    isya: '19:27',
    sumber: 'kemenag',
  }
}

function buatSnapshot(tambahan: Partial<TvSnapshot> = {}): TvSnapshot {
  return {
    versi: 1,
    generatedAt: '2026-12-10T00:00:00.000Z',
    masjid: {
      nama: 'Masjid Al Akhyar',
      alamat: 'Makassar',
      lat: -5.14,
      lng: 119.41,
      zonaWaktu: ZONA,
      koreksiHijriah: 0,
      tema: 'zaitun',
      fotoLatarUrl: null,
      ...tambahan.masjid,
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: 'Jaga kebersihan masjid',
      ...tambahan.pengaturan,
    },
    jadwal: tambahan.jadwal ?? [
      buatHari('2026-12-10'),
      buatHari('2026-12-11'),
    ],
    ramadan: tambahan.ramadan ?? null,
    petugasJumat: tambahan.petugasJumat ?? null,
    agenda: tambahan.agenda ?? [],
    tayangan: tambahan.tayangan ?? [],
    qris: tambahan.qris ?? null,
    pengumuman: tambahan.pengumuman ?? { darurat: null, duka: null },
  }
}

function buatPoster(
  id: number,
  tambahan: Partial<TvTayanganItem> = {},
): TvTayanganItem {
  return {
    id,
    jenis: 'poster',
    judul: `Poster ${id}`,
    isi: `Deskripsi poster ${id}`,
    gambarUrl: `/api/media/poster/p-${id}.jpg`,
    lebar: 1080,
    tinggi: 1350,
    sorot: true,
    teksArab: null,
    terjemahan: null,
    rujukan: null,
    mulaiTanggal: '2026-12-01',
    selesaiTanggal: null,
    ...tambahan,
  }
}

const KEADAAN_NORMAL: Extract<KeadaanTv, { jenis: 'normal' }> = {
  jenis: 'normal',
  berikutnya: {
    waktu: 'ashar',
    jam: '15:22',
    ms: keEpoch('2026-12-10', '15:22', ZONA),
  },
  sebelumnyaMs: keEpoch('2026-12-10', '11:58', ZONA),
}

const KEADAAN_MENJELANG: Extract<KeadaanTv, { jenis: 'menjelang' }> = {
  jenis: 'menjelang',
  berikutnya: {
    waktu: 'ashar',
    jam: '15:22',
    ms: keEpoch('2026-12-10', '15:22', ZONA),
  },
  sebelumnyaMs: keEpoch('2026-12-10', '11:58', ZONA),
}

describe('kumpulkanSlide', () => {
  it('mengembalikan array kosong jika tidak ada konten M2', () => {
    const snap = buatSnapshot()
    expect(kumpulkanSlide(snap)).toEqual([])
  })

  it('menyertakan petugasJumat, tayangan, agenda, dan qris sesuai urutan', () => {
    const snap = buatSnapshot({
      petugasJumat: {
        tanggal: '2026-12-11',
        khatib: 'Ustadz Ahmad',
        imam: 'Ustadz Budi',
        muadzin: null,
        tema: 'Ukhuwah',
      },
      tayangan: [
        {
          id: 10,
          jenis: 'teks',
          judul: 'Info Pengajian',
          isi: 'Bakda Maghrib',
          gambarUrl: null,
          lebar: null,
          tinggi: null,
          sorot: false,
          teksArab: null,
          terjemahan: null,
          rujukan: null,
          mulaiTanggal: '2026-12-01',
          selesaiTanggal: null,
        },
        buatPoster(11, { sorot: false }),
      ],
      agenda: [
        {
          id: 1,
          judul: 'Kajian Pekanan',
          mulai: '2026-12-12T10:00:00.000Z',
          selesai: null,
          pemateri: 'Ustadz Ali',
          tempat: 'Ruang Utama',
        },
      ],
      qris: {
        url: '/api/media/qris/qris.png',
        penerima: 'DKM Al Akhyar',
        ajakan: 'Salurkan infaq terbaik',
      },
    })

    const slides = kumpulkanSlide(snap)
    expect(slides.map((s) => s.id)).toEqual([
      'jumat',
      'tayangan-10',
      'tayangan-11',
      'agenda',
      'qris',
    ])
    expect(slides.map((s) => s.jenis)).toEqual([
      'jumat',
      'tayangan',
      'tayangan',
      'agenda',
      'qris',
    ])
  })
})

describe('hitungTampilanNormal', () => {
  it('merotasi slide setiap 12 detik secara deterministik', () => {
    const snap = buatSnapshot({
      petugasJumat: {
        tanggal: '2026-12-11',
        khatib: 'Ustadz A',
        imam: 'Ustadz B',
        muadzin: null,
        tema: null,
      },
      qris: {
        url: '/api/media/qris/qris.png',
        penerima: 'DKM',
        ajakan: null,
      },
    })

    expect(hitungTampilanNormal(snap, KEADAAN_NORMAL, 0).slideIndex).toBe(0)
    expect(
      hitungTampilanNormal(snap, KEADAAN_NORMAL, DURASI_SLIDE_MS - 1).slideIndex,
    ).toBe(0)
    expect(
      hitungTampilanNormal(snap, KEADAAN_NORMAL, DURASI_SLIDE_MS).slideIndex,
    ).toBe(1)
    expect(
      hitungTampilanNormal(snap, KEADAAN_NORMAL, DURASI_SLIDE_MS * 2).slideIndex,
    ).toBe(0)
  })

  it('memprioritaskan darurat > duka > posterSorotan > normal saat keadaan normal', () => {
    const baseMs = 1_800_000_000_000 // habis dibagi INTERVAL_DUKA_MS (120_000)
    expect(baseMs % INTERVAL_DUKA_MS).toBe(0)
    const poster1 = buatPoster(1, { sorot: true })
    const snapLengkap = buatSnapshot({
      tayangan: [poster1],
      pengumuman: {
        darurat: {
          id: 1,
          judul: 'Banjir Area Parkir',
          isi: 'Harap pindahkan kendaraan',
          mulai: new Date(baseMs - 60_000).toISOString(),
          selesai: new Date(baseMs + 600_000).toISOString(),
        },
        duka: {
          namaAlmarhum: 'H. Fulan',
          keteranganDuka: 'Jamaah RT 02',
          isi: 'Disalatkan bakda Ashar',
          mulai: new Date(baseMs - 60_000).toISOString(),
          selesai: new Date(baseMs + 600_000).toISOString(),
        },
      },
    })

    // 1. Darurat menang atas duka dan poster sorotan
    const saatDarurat = hitungTampilanNormal(
      snapLengkap,
      KEADAAN_NORMAL,
      baseMs + 5_000,
    )
    expect(saatDarurat.mode).toBe('darurat')
    expect(saatDarurat.dukaTicker).toContain('H. Fulan')

    // 2. Tanpa darurat, duka tampil selama 20 detik pertama tiap 2 menit
    const snapTanpaDarurat = {
      ...snapLengkap,
      pengumuman: { darurat: null, duka: snapLengkap.pengumuman!.duka },
    }
    const saatDuka = hitungTampilanNormal(
      snapTanpaDarurat,
      KEADAAN_NORMAL,
      baseMs + DURASI_DUKA_MS - 1,
    )
    expect(saatDuka.mode).toBe('duka')
    expect(saatDuka.dukaTicker).toContain('H. Fulan')

    // Setelah 20 detik, mode bukan duka lagi tapi dukaTicker tetap aktif
    const setelahDuka = hitungTampilanNormal(
      snapTanpaDarurat,
      KEADAAN_NORMAL,
      baseMs + DURASI_DUKA_MS,
    )
    expect(setelahDuka.mode).not.toBe('duka')
    expect(setelahDuka.dukaTicker).toContain('H. Fulan')
  })

  it('menampilkan posterSorotan setiap 3 putaran penuh panel kanan selama 15 detik dan bergilir', () => {
    const poster1 = buatPoster(1, { sorot: true })
    const poster2 = buatPoster(2, { sorot: true, lebar: 1920, tinggi: 1080 })
    const posterBiasa = buatPoster(3, { sorot: false })

    const snap = buatSnapshot({
      tayangan: [poster1, poster2, posterBiasa],
    })
    // 3 slides -> 3 * 12s * 3 putaran = 108s panel, + 15s sorotan = 123s periode
    const siklusPanelMs = 3 * DURASI_SLIDE_MS * PUTARAN_SOROTAN
    const periode = siklusPanelMs + DURASI_SOROTAN_MS

    const sebelumSorotan = hitungTampilanNormal(
      snap,
      KEADAAN_NORMAL,
      siklusPanelMs - 1,
    )
    expect(sebelumSorotan.mode).toBe('normal')

    const sorotPertama = hitungTampilanNormal(
      snap,
      KEADAAN_NORMAL,
      siklusPanelMs,
    )
    expect(sorotPertama.mode).toBe('posterSorotan')
    if (sorotPertama.mode === 'posterSorotan') {
      expect(sorotPertama.poster.id).toBe(1)
    }

    const sesudahSorotan = hitungTampilanNormal(snap, KEADAAN_NORMAL, periode)
    expect(sesudahSorotan.mode).toBe('normal')

    const sorotKedua = hitungTampilanNormal(
      snap,
      KEADAAN_NORMAL,
      periode + siklusPanelMs,
    )
    expect(sorotKedua.mode).toBe('posterSorotan')
    if (sorotKedua.mode === 'posterSorotan') {
      expect(sorotKedua.poster.id).toBe(2)
    }
  })

  it('menekan darurat, duka, dan posterSorotan saat keadaan menjelang namun mempertahankan dukaTicker', () => {
    const nowMs = 1_800_000_000_000
    const snap = buatSnapshot({
      tayangan: [buatPoster(1, { sorot: true })],
      pengumuman: {
        darurat: {
          id: 1,
          judul: 'Darurat',
          isi: 'Isi darurat',
          mulai: new Date(nowMs - 10_000).toISOString(),
          selesai: new Date(nowMs + 60_000).toISOString(),
        },
        duka: {
          namaAlmarhum: 'Ibu Aminah',
          keteranganDuka: null,
          isi: 'Semoga husnul khatimah',
          mulai: new Date(nowMs - 10_000).toISOString(),
          selesai: new Date(nowMs + 60_000).toISOString(),
        },
      },
    })

    const hasil = hitungTampilanNormal(snap, KEADAAN_MENJELANG, nowMs)
    expect(hasil.mode).toBe('normal')
    expect(hasil.dukaTicker).toContain('Ibu Aminah')
  })

  it('mengabaikan pengumuman darurat dan duka yang sudah kedaluwarsa atau belum mulai', () => {
    const nowMs = 1_800_000_000_000
    const snap = buatSnapshot({
      pengumuman: {
        darurat: {
          id: 1,
          judul: 'Sudah lewat',
          isi: 'Tidak boleh tampil',
          mulai: new Date(nowMs - 120_000).toISOString(),
          selesai: new Date(nowMs).toISOString(),
        },
        duka: {
          namaAlmarhum: 'Almarhum Lama',
          keteranganDuka: null,
          isi: 'Sudah lewat',
          mulai: new Date(nowMs - 120_000).toISOString(),
          selesai: new Date(nowMs - 1).toISOString(),
        },
      },
    })

    const hasil = hitungTampilanNormal(snap, KEADAAN_NORMAL, nowMs)
    expect(hasil.mode).toBe('normal')
    expect(hasil.dukaTicker).toBeNull()
  })
})

describe('apakahPosterPotret', () => {
  it('mendeteksi orientasi potret dan lanskap dengan benar', () => {
    expect(apakahPosterPotret({ lebar: 1080, tinggi: 1350 })).toBe(true)
    expect(apakahPosterPotret({ lebar: 1080, tinggi: 1080 })).toBe(true)
    expect(apakahPosterPotret({ lebar: 1920, tinggi: 1080 })).toBe(false)
    expect(apakahPosterPotret({ lebar: null, tinggi: null })).toBe(true)
  })
})
