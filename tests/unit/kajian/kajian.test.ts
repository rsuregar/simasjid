import { describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import {
  jalankanDaftarPesertaPublik,
  jalankanSimpanAcaraDaftar,
  jalankanSimpanKajianArsip,
  jalankanUbahStatusPesertaAcara,
  KajianError,
} from '#/lib/kajian/aksi'
import { buatBerkasCsvPesertaAcara } from '#/lib/kajian/ekspor'
import { daftarKajianPublik, ringkasanAcaraTv } from '#/lib/kajian/publik'
import { ekstrakYoutubeVideoId } from '#/lib/kajian/skema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'
import { kumpulkanSlide } from '#/lib/tv/siklus'

const ADMIN = {
  id: 'u-admin',
  nama: 'Admin',
  peran: ['admin'],
  nonaktifPada: null,
  masjidId: 1,
}
const BENDAHARA = {
  id: 'u-bendahara',
  nama: 'Bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
  masjidId: 1,
}
const DEPS = { segarkanTv: async () => {}, masjidId: 1 }

describe('Arsip Kajian & Pendaftaran Acara Jamaah (M10)', () => {
  it('mengekstrak YouTube videoId dari berbagai format URL', () => {
    expect(ekstrakYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    )
    expect(
      ekstrakYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12'),
    ).toBe('dQw4w9WgXcQ')
    expect(
      ekstrakYoutubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ'),
    ).toBe('dQw4w9WgXcQ')
    expect(ekstrakYoutubeVideoId('https://example.com/nope')).toBeNull()
  })

  it('kajian publik, pendaftaran kuota anti-overbooking, ZERO PII di TV, dan CSV aman', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await simpanMasjid(db, {
        nama: 'Masjid Utama',
        alamat: 'Jl. Utama',
        lat: -5.1,
        lng: 119.4,
        zonaWaktu: 'Asia/Makassar',
      })

      // Bendahara ditolak membuat arsip kajian
      await expect(
        jalankanSimpanKajianArsip(
          db,
          BENDAHARA,
          {
            judul: 'Kajian Fiqih',
            pemateri: 'Ust. Fulan',
            kategori: 'fiqih',
            tanggal: '2026-12-15',
          },
          DEPS,
        ),
      ).rejects.toThrow()

      await jalankanSimpanKajianArsip(
        db,
        ADMIN,
        {
          judul: 'Tafsir Surah Al-Kahfi',
          pemateri: 'Ust. Ahmad',
          kategori: 'tafsir',
          tanggal: '2026-12-15',
          youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ',
          tampilPublik: true,
        },
        DEPS,
      )
      const kajian = await daftarKajianPublik(db, 1)
      expect(kajian).toHaveLength(1)
      expect(kajian[0]?.videoId).toBe('dQw4w9WgXcQ')

      // Buat acara kuota 3 orang & tampil di TV
      const { acara } = await jalankanSimpanAcaraDaftar(
        db,
        ADMIN,
        {
          judul: 'Dauroh Tahsin Al-Quran',
          tanggal: '2026-12-20',
          waktuTeks: '08.00 – 11.30 WITA',
          lokasi: 'Ruang Utama',
          kuota: 3,
          status: 'buka',
          tampilDiTv: true,
        },
        DEPS,
      )

      const p1 = await jalankanDaftarPesertaPublik(
        db,
        1,
        {
          acaraId: acara.id,
          nama: '=CMD|Rahasia Budi',
          kontak: '081234567890',
          jumlahOrang: 2,
        },
        DEPS,
      )
      expect(p1.peserta.kodeDaftar).toMatch(/^REG-[A-Z2-9]{5}$/)

      // Pendaftaran 2 orang lagi melebihi sisa kuota 1 -> ditolak
      await expect(
        jalankanDaftarPesertaPublik(
          db,
          1,
          {
            acaraId: acara.id,
            nama: 'Peserta Kelebihan',
            jumlahOrang: 2,
          },
          DEPS,
        ),
      ).rejects.toThrow(KajianError)

      // 1 orang masih bisa mendaftar (total 3/3 -> sisa 0)
      const p2 = await jalankanDaftarPesertaPublik(
        db,
        1,
        {
          acaraId: acara.id,
          nama: 'Jamaah Kedua',
          jumlahOrang: 1,
        },
        DEPS,
      )

      // Check-in p2 -> hadir
      await jalankanUbahStatusPesertaAcara(db, ADMIN, p2.peserta.id, 'hadir', DEPS)

      const tvAcara = await ringkasanAcaraTv(db, 1, '2026-12-16')
      expect(tvAcara.acaraDaftar[0]?.terdaftar).toBe(3)
      expect(tvAcara.acaraDaftar[0]?.sisaKuota).toBe(0)

      // Pastikan ZERO PII pada snapshot TV
      const snap = await buatSnapshot(
        db,
        Date.parse('2026-12-16T04:00:00Z'),
        1,
      )
      const jsonSnap = JSON.stringify(snap)
      expect(jsonSnap).not.toContain('Rahasia Budi')
      expect(jsonSnap).not.toContain('081234567890')
      expect(kumpulkanSlide(snap!).some((s) => s.jenis === 'acaraDaftar')).toBe(
        true,
      )

      // Ekspor CSV aman formula injection
      const csv = await buatBerkasCsvPesertaAcara(
        db,
        ADMIN,
        acara.id,
        Date.parse('2026-12-16T04:00:00Z'),
      )
      expect(csv.isi).toContain("'=CMD|Rahasia Budi")
    } finally {
      await tutup()
    }
  })
})
