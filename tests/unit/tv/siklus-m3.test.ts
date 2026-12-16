import { describe, expect, it } from 'vitest'
import { IQAMAH_DEFAULT, type JadwalHari } from '#/lib/jadwal/types'
import type { KeadaanTv } from '#/lib/tv/keadaan'
import {
  DURASI_DUKA_MS,
  DURASI_SLIDE_MS,
  DURASI_SOROTAN_MS,
  INTERVAL_DUKA_MS,
  PUTARAN_SOROTAN,
  hitungTampilanNormal,
  kumpulkanSlide,
} from '#/lib/tv/siklus'
import type {
  TvSiaranItem,
  TvSnapshot,
  TvTayanganItem,
} from '#/lib/tv/snapshot'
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
      bunyiPengingat: 'mati',
      suaraPengumuman: false,
      ...tambahan.masjid,
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: 'Jaga kebersihan masjid',
      kecepatanTicker: 'sedang',
      ...tambahan.pengaturan,
    },
    jadwal: tambahan.jadwal ?? [buatHari('2026-12-10'), buatHari('2026-12-11')],
    ramadan: tambahan.ramadan ?? null,
    petugasJumat: tambahan.petugasJumat ?? null,
    agenda: tambahan.agenda ?? [],
    tayangan: tambahan.tayangan ?? [],
    qris: tambahan.qris ?? null,
    pengumuman: tambahan.pengumuman ?? { darurat: null, duka: null },
    siaran: tambahan.siaran ?? [],
    hariBesar: tambahan.hariBesar ?? null,
    kas: tambahan.kas ?? null,
  }
}

function buatPoster(id: number): TvTayanganItem {
  return {
    id,
    jenis: 'poster',
    judul: `Poster ${id}`,
    isi: `Deskripsi ${id}`,
    gambarUrl: `/api/media/poster/p-${id}.jpg`,
    lebar: 1080,
    tinggi: 1350,
    sorot: true,
    teksArab: null,
    terjemahan: null,
    rujukan: null,
    mulaiTanggal: '2026-12-01',
    selesaiTanggal: null,
  }
}

function buatSiaran(
  id: number,
  jenis: 'youtube' | 'murottal',
  mulaiMs: number,
  selesaiMs: number,
): TvSiaranItem {
  return {
    id,
    jenis,
    judul: jenis === 'youtube' ? `Kajian ${id}` : `Murottal ${id}`,
    pemateri: jenis === 'youtube' ? 'Ust. Fulan' : null,
    videoId: jenis === 'youtube' ? 'dQw4w9WgXcQ' : null,
    audioUrl:
      jenis === 'murottal'
        ? 'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3'
        : null,
    isSiaranLangsung: jenis === 'youtube',
    qari: jenis === 'murottal' ? '05' : null,
    qariNama: jenis === 'murottal' ? 'Misyari Rasyid Al-Afasi' : null,
    suratNomor: jenis === 'murottal' ? 18 : null,
    suratNama: jenis === 'murottal' ? 'Al-Kahf' : null,
    mulai: new Date(mulaiMs).toISOString(),
    selesai: new Date(selesaiMs).toISOString(),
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

describe('siklus M3', () => {
  it('menyertakan slide haribesar di kumpulkanSlide bila tersedia', () => {
    const snapTanpa = buatSnapshot({ hariBesar: null })
    expect(kumpulkanSlide(snapTanpa)).toEqual([])

    const snapDengan = buatSnapshot({
      hariBesar: {
        id: 'isra-miraj',
        nama: "Isra Mi'raj",
        arab: 'الإسراء والمعراج',
        tanggalHijriah: '27 Rajab 1448 H',
        tanggalMasehi: '2027-01-05',
        hariLagi: 25,
        perkiraan: true,
      },
    })
    const slides = kumpulkanSlide(snapDengan)
    expect(slides).toHaveLength(1)
    expect(slides[0]).toMatchObject({
      id: 'haribesar',
      jenis: 'haribesar',
      data: { id: 'isra-miraj', hariLagi: 25 },
    })
  })

  it('menegakkan urutan prioritas: darurat > duka > youtube > posterSorotan (+ murottal tetap aktif) > murottal > normal', () => {
    const baseMs = 1_800_000_000_000 // habis dibagi INTERVAL_DUKA_MS (120_000)
    expect(baseMs % INTERVAL_DUKA_MS).toBe(0)

    // 1 slide (poster1) -> siklusPanelMs = 1 * 12s * 3 = 36s, periode = 51s
    const poster1 = buatPoster(1)
    const siklusPanelMs = DURASI_SLIDE_MS * PUTARAN_SOROTAN
    const periode = siklusPanelMs + 15_000
    const awalPeriodeSorot = baseMs - (baseMs % periode)
    const saatSorotMs = awalPeriodeSorot + siklusPanelMs + 1_000
    const diLuarSorotMs = awalPeriodeSorot + 1_000

    const yt = buatSiaran(10, 'youtube', baseMs - 600_000, baseMs + 3_600_000)
    const mur = buatSiaran(20, 'murottal', baseMs - 600_000, baseMs + 3_600_000)

    // 1. Darurat mengalahkan semua (termasuk duka, youtube, posterSorotan, murottal)
    const snapDarurat = buatSnapshot({
      tayangan: [poster1],
      siaran: [yt, mur],
      pengumuman: {
        darurat: {
          id: 1,
          judul: 'Darurat',
          isi: 'Segera evakuasi',
          mulai: new Date(baseMs - 60_000).toISOString(),
          selesai: new Date(baseMs + 3_600_000).toISOString(),
        },
        duka: {
          namaAlmarhum: 'H. Fulan',
          keteranganDuka: null,
          isi: 'Wafat',
          mulai: new Date(baseMs - 60_000).toISOString(),
          selesai: new Date(baseMs + 3_600_000).toISOString(),
        },
      },
    })
    expect(hitungTampilanNormal(snapDarurat, KEADAAN_NORMAL, baseMs).mode).toBe(
      'darurat',
    )

    // 2. Tanpa darurat, duka (dalam 20s pertama per 2 menit) mengalahkan youtube, posterSorotan, murottal
    const snapDuka = buatSnapshot({
      ...snapDarurat,
      pengumuman: { darurat: null, duka: snapDarurat.pengumuman!.duka },
    })
    expect(
      hitungTampilanNormal(
        snapDuka,
        KEADAAN_NORMAL,
        baseMs + DURASI_DUKA_MS - 1,
      ).mode,
    ).toBe('duka')

    // 3. YouTube aktif tidak terpotong oleh posterSorotan
    const snapYoutube = buatSnapshot({
      tayangan: [poster1],
      siaran: [yt, mur],
    })
    const hasilYtSaatSorot = hitungTampilanNormal(
      snapYoutube,
      KEADAAN_NORMAL,
      saatSorotMs,
    )
    expect(hasilYtSaatSorot.mode).toBe('youtube')
    if (hasilYtSaatSorot.mode === 'youtube') {
      expect(hasilYtSaatSorot.siaran.id).toBe(10)
    }

    // 4. Poster sorotan saat Murottal aktif tetap membawa murottalAktif agar audio terus berjalan
    const snapPosterDanMurottal = buatSnapshot({
      tayangan: [poster1],
      siaran: [mur],
    })
    const hasilSorot = hitungTampilanNormal(
      snapPosterDanMurottal,
      KEADAAN_NORMAL,
      saatSorotMs,
    )
    expect(hasilSorot.mode).toBe('posterSorotan')
    if (hasilSorot.mode === 'posterSorotan') {
      expect(hasilSorot.murottalAktif?.id).toBe(20)
    }

    // 5. Tanpa youtube aktif, murottal aktif mengalahkan normal; secara bawaan
    // karousel berputar antara slide murottal dan slide info masjid lainnya
    const snapMurottal = buatSnapshot({
      qris: { url: '/qr.png', penerima: 'DKM', ajakan: null },
      hariBesar: {
        id: 'isra-miraj',
        nama: "Isra Mi'raj",
        arab: 'الإسراء والمعراج',
        tanggalHijriah: '27 Rajab 1448 H',
        tanggalMasehi: '2027-01-05',
        hariLagi: 25,
        perkiraan: true,
      },
      siaran: [mur],
    })
    const hasilMurottal = hitungTampilanNormal(
      snapMurottal,
      KEADAAN_NORMAL,
      diLuarSorotMs,
    )
    expect(hasilMurottal.mode).toBe('murottal')
    expect(hasilMurottal.slides.map((s) => s.jenis)).toEqual([
      'murottal',
      'qris',
      'haribesar',
    ])

    // Bila mode "hanya murottal" (murottalPutarKarousel: false), panel dikunci ke 1 slide
    const snapMurottalFokus = buatSnapshot({
      ...snapMurottal,
      pengaturan: {
        ...snapMurottal.pengaturan,
        murottalPutarKarousel: false,
      },
    })
    const hasilMurottalFokus = hitungTampilanNormal(
      snapMurottalFokus,
      KEADAAN_NORMAL,
      diLuarSorotMs,
    )
    expect(hasilMurottalFokus.mode).toBe('murottal')
    expect(hasilMurottalFokus.slides).toEqual([
      { id: 'murottal-20', jenis: 'murottal', data: mur },
    ])
    expect(hasilMurottalFokus.slideIndex).toBe(0)

    // 6. Setelah siaran selesai, kembali ke mode normal dengan slide reguler
    const hasilNormal = hitungTampilanNormal(
      snapMurottal,
      KEADAAN_NORMAL,
      baseMs + 3_600_000,
    )
    expect(hasilNormal.mode).toBe('normal')
    expect(hasilNormal.slides.map((s) => s.jenis)).toEqual([
      'qris',
      'haribesar',
    ])
  })

  it('menekan siaran youtube dan murottal saat keadaan menjelang', () => {
    const nowMs = 1_800_000_000_000
    const yt = buatSiaran(10, 'youtube', nowMs - 60_000, nowMs + 600_000)
    const mur = buatSiaran(20, 'murottal', nowMs - 60_000, nowMs + 600_000)

    const snapYt = buatSnapshot({ siaran: [yt] })
    expect(hitungTampilanNormal(snapYt, KEADAAN_MENJELANG, nowMs).mode).toBe(
      'normal',
    )

    const snapMur = buatSnapshot({ siaran: [mur] })
    const hasilMur = hitungTampilanNormal(snapMur, KEADAAN_MENJELANG, nowMs)
    expect(hasilMur.mode).toBe('normal')
  })

  it('menampilkan kasSorotan bergantian dengan posterSorotan disertai progres dan indeks', () => {
    const poster = {
      id: 1,
      jenis: 'poster' as const,
      judul: 'Tabligh Akbar',
      isi: null,
      gambarUrl: '/poster.jpg',
      lebar: 1920,
      tinggi: 1080,
      sorot: true,
      teksArab: null,
      terjemahan: null,
      rujukan: null,
      mulaiTanggal: '2026-12-01',
      selesaiTanggal: null,
    }
    const kas = {
      saldo: 25_000_000,
      infaqJumat: { tanggal: '2026-12-04', jumlah: 3_500_000 },
      sorot: true,
      bulan: '2026-12',
      masukBulanIni: 10_000_000,
      keluarBulanIni: 4_000_000,
      perPos: [{ nama: 'Kas Umum', saldo: 25_000_000 }],
    }
    const snap = buatSnapshot({ tayangan: [poster], kas })
    // 2 slides di panel (poster + kas) -> siklusPanelMs = 2 * 12_000 * 3 = 72_000
    // periode = 72_000 + 15_000 = 87_000
    const siklusPanelMs = 2 * DURASI_SLIDE_MS * PUTARAN_SOROTAN
    const periode = siklusPanelMs + DURASI_SOROTAN_MS
    const base = 10 * periode

    // Periode genap (10 % 2 = 0) -> posterSorotan
    const hPoster = hitungTampilanNormal(
      snap,
      KEADAAN_NORMAL,
      base + siklusPanelMs + 3_000,
    )
    expect(hPoster.mode).toBe('posterSorotan')
    if (hPoster.mode === 'posterSorotan') {
      expect(hPoster.indeksSorotan).toBe(0)
      expect(hPoster.totalSorotan).toBe(2)
      expect(hPoster.progresSorotan).toBeCloseTo(3_000 / DURASI_SOROTAN_MS, 2)
    }

    // Periode ganjil (11 % 2 = 1) -> kasSorotan
    const hKas = hitungTampilanNormal(
      snap,
      KEADAAN_NORMAL,
      base + periode + siklusPanelMs + 7_500,
    )
    expect(hKas.mode).toBe('kasSorotan')
    if (hKas.mode === 'kasSorotan') {
      expect(hKas.kas.saldo).toBe(25_000_000)
      expect(hKas.indeksSorotan).toBe(1)
      expect(hKas.totalSorotan).toBe(2)
      expect(hKas.progresSorotan).toBeCloseTo(0.5, 2)
    }

    // Bila sorot=false, tidak pernah masuk kasSorotan
    const snapNonaktif = buatSnapshot({ kas: { ...kas, sorot: false } })
    const hNonaktif = hitungTampilanNormal(
      snapNonaktif,
      KEADAAN_NORMAL,
      base + periode + siklusPanelMs + 7_500,
    )
    expect(hNonaktif.mode).toBe('normal')
  })
})
