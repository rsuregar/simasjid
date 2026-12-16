import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { kasPos, siaran } from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'

const MASJID = {
  nama: 'Masjid Al Akhyar',
  alamat: 'Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
  bunyiPengingat: 'bip',
  suaraPengumuman: true,
  kecepatanTicker: 'cepat',
}

// Jumat, 2026-12-11 10:00 WITA -> Isra Miraj 2027-01-05 (25 hari lagi)
const NOW_MS = Date.parse('2026-12-11T02:00:00.000Z')
const DIBUAT_AWAL = new Date(NOW_MS)

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await uji.db.update(kasPos).set({ dibuatPada: DIBUAT_AWAL })
})
afterEach(() => uji.tutup())

describe('buatSnapshot M3', () => {
  it('memuat pengaturan suara/ticker, hariBesar, serta mengekspansi siaran aktif dalam jendela 2 hari', async () => {
    await simpanMasjid(uji.db, { ...MASJID, dibuatPada: DIBUAT_AWAL })

    const dibuatTerbaru = new Date(NOW_MS + 45_000)
    await uji.db.insert(siaran).values([
      {
        jenis: 'youtube',
        judul: 'Kajian Ba’da Maghrib',
        pemateri: 'Ust. Syamsul',
        videoId: 'dQw4w9WgXcQ',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        isSiaranLangsung: true,
        mulai: new Date('2026-12-11T10:30:00.000Z'), // 18:30 WITA
        selesai: new Date('2026-12-11T11:30:00.000Z'), // 19:30 WITA
        berulang: 'tidak',
        aktif: true,
        dibuatPada: DIBUAT_AWAL,
      },
      {
        jenis: 'murottal',
        judul: 'Murottal Pagi Harian',
        url: 'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
        qari: '05',
        qariNama: 'Misyari Rasyid Al-Afasi',
        suratNomor: 18,
        suratNama: 'Al-Kahf',
        mulai: new Date('2026-12-10T01:00:00.000Z'), // 09:00 WITA -> muncul hari ini (11) dan besok (12)
        selesai: new Date('2026-12-10T01:30:00.000Z'),
        berulang: 'harian',
        berulangSampai: '2026-12-12',
        aktif: true,
        dibuatPada: dibuatTerbaru,
      },
      {
        jenis: 'youtube',
        judul: 'Siaran Nonaktif',
        videoId: 'abcdefghijk',
        mulai: new Date('2026-12-11T08:00:00.000Z'),
        selesai: new Date('2026-12-11T09:00:00.000Z'),
        berulang: 'tidak',
        aktif: false,
      },
      {
        jenis: 'youtube',
        judul: 'Siaran Dihapus',
        videoId: 'lmnopqrstuv',
        mulai: new Date('2026-12-11T08:00:00.000Z'),
        selesai: new Date('2026-12-11T09:00:00.000Z'),
        berulang: 'tidak',
        aktif: true,
        dihapusPada: new Date(NOW_MS),
      },
    ])

    const snap = await buatSnapshot(uji.db, NOW_MS)
    expect(snap).not.toBeNull()
    expect(snap?.masjid.bunyiPengingat).toBe('bip')
    expect(snap?.masjid.suaraPengumuman).toBe(true)
    expect(snap?.pengaturan.kecepatanTicker).toBe('cepat')
    expect(snap?.hariBesar).toEqual({
      id: 'isra-miraj',
      nama: "Isra Mi'raj",
      arab: 'الإسراء والمعراج',
      tanggalHijriah: '27 Rajab 1448 H',
      tanggalMasehi: '2027-01-05',
      hariLagi: 25,
      perkiraan: true,
    })

    // 2 kejadian harian Murottal (11 & 12 Des) + 1 kajian YouTube (11 Des) = 3 item urut mulai
    expect(snap?.siaran).toHaveLength(3)
    expect(snap?.siaran?.map((s) => s.judul)).toEqual([
      'Murottal Pagi Harian',
      'Kajian Ba’da Maghrib',
      'Murottal Pagi Harian',
    ])
    expect(snap?.siaran?.[0].audioUrl).toBe(
      'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
    )
    expect(snap?.siaran?.[1]).toMatchObject({
      jenis: 'youtube',
      videoId: 'dQw4w9WgXcQ',
      isSiaranLangsung: true,
      pemateri: 'Ust. Syamsul',
    })
    expect(snap?.generatedAt).toBe(dibuatTerbaru.toISOString())
  })
})
