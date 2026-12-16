import { describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { user } from '#/lib/db/auth-schema'
import { kasKategori, kasPos } from '#/lib/db/schema'
import {
  DonasiError,
  jalankanArsipkanProgramDonasi,
  jalankanAturTampilDonasi,
  jalankanSimpanProgramDonasi,
} from '#/lib/donasi/aksi'
import { muatHalamanDonasi } from '#/lib/donasi/baca'
import { daftarDonasiPublik, ringkasanDonasiTv } from '#/lib/donasi/publik'
import { batalkanTransaksi, catatTransaksi } from '#/lib/kas/aksi'
import { buatMasjidBaruUntukOwner, simpanMasjid } from '#/lib/masjid/repo'
import { muatBerandaPublik } from '#/lib/publik/beranda'
import { buatSnapshot } from '#/lib/tv/snapshot'
import {
  DURASI_SLIDE_MS,
  hitungTampilanNormal,
  kumpulkanSlide,
  PUTARAN_SOROTAN,
  siaranMurottalAktif,
} from '#/lib/tv/siklus'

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
const EDITOR = {
  id: 'u-editor',
  nama: 'Editor',
  peran: ['editor'],
  nonaktifPada: null,
  masjidId: 1,
}
const DEPS = {
  segarkanTv: async () => {},
  masjidId: 1,
  nowMs: Date.parse('2026-12-16T04:00:00Z'),
}

async function seedMasjidDanPos(
  db: Awaited<ReturnType<typeof buatDbUji>>['db'],
) {
  await simpanMasjid(db, {
    nama: 'Masjid Al Akhyar',
    alamat: 'Jl. Perintis',
    lat: -5.1,
    lng: 119.4,
    zonaWaktu: 'Asia/Makassar',
  })
  const [pos] = await db
    .insert(kasPos)
    .values({
      masjidId: 1,
      nama: 'Dana Pembangunan',
      saldoAwal: 1_000_000,
      saldoAwalTanggal: '2026-01-01',
      aktif: true,
      urutan: 1,
    })
    .returning()
  const [katMasuk] = await db
    .insert(kasKategori)
    .values({
      masjidId: 1,
      nama: 'Donasi Pembangunan',
      jenis: 'masuk',
      kode: 'donasi-pembangunan',
    })
    .returning()
  return { pos, katMasuk }
}

describe('Program Donasi & Progres Target Pembangunan (M9)', () => {
  it('sinkron otomatis dari kas_pos (termasuk >100% dibatasi bar 100%, batal kas mengurangi, dan editor hanya bisa atur tampil TV)', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      const { pos, katMasuk } = await seedMasjidDanPos(db)

      // Editor tidak bisa membuat program donasi
      await expect(
        jalankanSimpanProgramDonasi(
          db,
          EDITOR,
          {
            judul: 'Renovasi Wudhu',
            targetRp: 10_000_000,
            danaAwalRp: 0,
            mulaiTanggal: '2026-12-01',
          },
          DEPS,
        ),
      ).rejects.toThrow()

      // Bendahara membuat program tertaut ke pos Dana Pembangunan
      const { program } = await jalankanSimpanProgramDonasi(
        db,
        BENDAHARA,
        {
          judul: 'Renovasi Tempat Wudhu',
          deskripsi: 'Perbaikan 12 keran wudhu & keramik lantai',
          targetRp: 10_000_000,
          danaAwalRp: 2_000_000,
          kasPosId: pos.id,
          modeHitung: 'total_masuk',
          mulaiTanggal: '2026-12-01',
          tampilDiTv: true,
          sorotTv: false,
        },
        DEPS,
      )

      // Editor BOLEH mengaktifkan sorotTv
      await jalankanAturTampilDonasi(
        db,
        EDITOR,
        { id: program.id, sorotTv: true },
        DEPS,
      )

      // Bendahara mencatat 2 transaksi kas masuk (9 jt + 3 jt = 12 jt + 2 jt awal = 14 jt = 140%)
      const tx1Id = crypto.randomUUID()
      const tx2Id = crypto.randomUUID()
      await catatTransaksi(
        db,
        BENDAHARA,
        {
          id: tx1Id,
          tanggal: '2026-12-05',
          jenis: 'masuk',
          jumlah: 9_000_000,
          posId: pos.id,
          posTujuanId: null,
          kategoriId: katMasuk.id,
          keterangan: 'Hamba Allah 1',
        },
        DEPS,
      )
      await catatTransaksi(
        db,
        BENDAHARA,
        {
          id: tx2Id,
          tanggal: '2026-12-10',
          jenis: 'masuk',
          jumlah: 3_000_000,
          posId: pos.id,
          posTujuanId: null,
          kategoriId: katMasuk.id,
          keterangan: 'Hamba Allah 2',
        },
        DEPS,
      )

      // Cek >100%: persenAktual = 140, persenBar capped di 100
      let tvRes = await ringkasanDonasiTv(db, 1)
      expect(tvRes.programDonasi).toHaveLength(1)
      expect(tvRes.programDonasi[0]?.terkumpulRp).toBe(14_000_000)
      expect(tvRes.programDonasi[0]?.persenAktual).toBe(140)
      expect(tvRes.programDonasi[0]?.persenBar).toBe(100)
      expect(tvRes.programDonasi[0]?.sorot).toBe(true)

      // Batalkan tx2 -> terkumpul turun jadi 11 jt (110%)
      await batalkanTransaksi(
        db,
        BENDAHARA,
        { id: tx2Id, alasan: 'Duplikat entri' },
        DEPS,
      )
      tvRes = await ringkasanDonasiTv(db, 1)
      expect(tvRes.programDonasi[0]?.terkumpulRp).toBe(11_000_000)
      expect(tvRes.programDonasi[0]?.persenAktual).toBe(110)

      // Cek portal publik & snapshot TV (zero nama donatur)
      const nowMs = Date.parse('2026-12-16T04:00:00Z')
      const [snap, beranda, halAdmin] = await Promise.all([
        buatSnapshot(db, nowMs, 1),
        muatBerandaPublik(db, nowMs, 1),
        muatHalamanDonasi(db, 1, nowMs),
      ])
      expect(snap?.programDonasi?.[0]?.terkumpulRp).toBe(11_000_000)
      expect(beranda?.programDonasi?.[0]?.terkumpulRp).toBe(11_000_000)
      expect(halAdmin.program[0]?.kasPosNama).toBe('Dana Pembangunan')
      expect(JSON.stringify(snap)).not.toContain('Hamba Allah')

      // Cek slide & layar penuh donasiSorotan menjaga audio murottal tetap aktif
      const slides = kumpulkanSlide(snap!)
      expect(slides.some((s) => s.jenis === 'donasi')).toBe(true)

      const murottal = {
        id: 77,
        jenis: 'murottal' as const,
        judul: 'Murottal',
        pemateri: null,
        videoId: null,
        audioUrl: 'https://contoh.id/001.mp3',
        isSiaranLangsung: false,
        qari: '05',
        qariNama: 'Misyari',
        suratNomor: 1,
        suratNama: 'Al-Fatihah',
        mulai: '2026-12-16T00:00:00.000Z',
        selesai: '2026-12-16T23:59:59.000Z',
      }
      const snapDenganMurottal = { ...snap!, siaran: [murottal] }
      const siklusPanelMs =
        Math.max(slides.length, 1) * DURASI_SLIDE_MS * PUTARAN_SOROTAN
      const periode = siklusPanelMs + 15_000
      const basePeriode = Math.floor(nowMs / periode) * periode
      const waktuSorot = basePeriode + siklusPanelMs + 2000

      const tampilan = hitungTampilanNormal(
        snapDenganMurottal,
        {
          jenis: 'normal',
          berikutnya: { waktu: 'dzuhur', jam: '12:00', ms: nowMs + 3_600_000 },
          sebelumnyaMs: nowMs - 3_600_000,
        },
        waktuSorot,
      )
      expect(tampilan.mode).toBe('donasiSorotan')
      expect(siaranMurottalAktif(tampilan)?.id).toBe(77)

      // Arsipkan program -> tidak tampil di TV & publik
      await jalankanArsipkanProgramDonasi(db, ADMIN, program.id, DEPS)
      expect(await daftarDonasiPublik(db, 1)).toEqual([])
    } finally {
      await tutup()
    }
  })

  it('isolasi multi-masjid menolak menautkan kas_pos milik masjid lain', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      const { pos } = await seedMasjidDanPos(db)
      await db.insert(user).values({
        id: 'owner-1',
        name: 'Owner',
        email: 'owner@uji.local',
        emailVerified: true,
        peran: ['owner'],
      })
      const m2 = await buatMasjidBaruUntukOwner(db, 'owner-1', {
        nama: 'Masjid Dua',
        slug: 'masjid-dua',
        alamat: 'Jl. Dua',
        provinsi: null,
        kabkota: null,
        lat: -5.1,
        lng: 119.4,
        zonaWaktu: 'Asia/Makassar',
      })
      if (!m2.ok) throw new Error('Gagal membuat masjid 2')

      await expect(
        jalankanSimpanProgramDonasi(
          db,
          { ...ADMIN, masjidId: m2.masjid.id },
          {
            judul: 'Coba Taut Pos Masjid 1',
            targetRp: 5_000_000,
            danaAwalRp: 0,
            kasPosId: pos.id,
            mulaiTanggal: '2026-12-01',
          },
          { segarkanTv: async () => {}, masjidId: m2.masjid.id },
        ),
      ).rejects.toThrow(DonasiError)
    } finally {
      await tutup()
    }
  })
})
