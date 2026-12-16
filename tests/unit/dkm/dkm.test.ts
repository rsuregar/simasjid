import { describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { user } from '#/lib/db/auth-schema'
import {
  jalankanAturTampilPetugasHarianTv,
  jalankanCatatLogPiket,
  jalankanSimpanPengurusDkm,
  jalankanSimpanPetugasHarianKhusus,
  jalankanSimpanPiketMarbot,
  jalankanSimpanPolaHarianHari,
} from '#/lib/dkm/aksi'
import { muatHalamanDkm } from '#/lib/dkm/baca'
import {
  daftarPengurusDkmPublik,
  hariDariTanggalIso,
  resolvePetugasHarian,
} from '#/lib/dkm/publik'
import { buatMasjidBaruUntukOwner, simpanMasjid } from '#/lib/masjid/repo'
import { muatBerandaPublik } from '#/lib/publik/beranda'
import { buatSnapshot } from '#/lib/tv/snapshot'
import { kumpulkanSlide } from '#/lib/tv/siklus'

const ADMIN = {
  id: 'u-admin',
  nama: 'Admin Takmir',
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

async function seedMasjid1(db: Awaited<ReturnType<typeof buatDbUji>>['db']) {
  await simpanMasjid(db, {
    nama: 'Masjid Satu',
    alamat: 'Jl. Satu',
    lat: -5.1,
    lng: 119.4,
    zonaWaktu: 'Asia/Makassar',
  })
}

describe('Petugas Harian, Piket Marbot & Direktori DKM (M8)', () => {
  it('pola mingguan dipetakan ke hari berjalan & override menimpa hanya slot tanggal tersebut', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await seedMasjid1(db)

      // 2026-12-16 adalah Rabu (hari = 3)
      const tanggal = '2026-12-16'
      expect(hariDariTanggalIso(tanggal)).toBe(3)

      // Bendahara ditolak
      await expect(
        jalankanSimpanPolaHarianHari(
          db,
          BENDAHARA,
          { hari: 3, slots: [{ waktu: 'subuh', imam: 'Ust. A', muadzin: null }] },
          DEPS,
        ),
      ).rejects.toThrow()

      await jalankanSimpanPolaHarianHari(
        db,
        ADMIN,
        {
          hari: 3,
          slots: [
            { waktu: 'subuh', imam: 'Ust. Subuh', muadzin: 'Pak Bilal' },
            { waktu: 'maghrib', imam: 'Ust. Maghrib', muadzin: 'Pak Hasan' },
          ],
        },
        DEPS,
      )

      // Override khusus hanya Maghrib 2026-12-16
      await jalankanSimpanPetugasHarianKhusus(
        db,
        ADMIN,
        {
          tanggal,
          waktu: 'maghrib',
          imam: 'Syaikh Tamu',
          muadzin: null,
          catatan: 'Safari Dakwah',
        },
        DEPS,
      )

      const res = await resolvePetugasHarian(db, 1, tanggal)
      expect(res.data).not.toBeNull()
      const subuh = res.data?.slots.find((s) => s.waktu === 'subuh')
      const maghrib = res.data?.slots.find((s) => s.waktu === 'maghrib')
      expect(subuh).toEqual({
        waktu: 'subuh',
        imam: 'Ust. Subuh',
        muadzin: 'Pak Bilal',
        khusus: false,
      })
      expect(maghrib).toEqual({
        waktu: 'maghrib',
        imam: 'Syaikh Tamu',
        muadzin: 'Pak Hasan',
        khusus: true,
      })

      // TV: default false tidak muncul; setelah diaktifkan muncul di snapshot & slide
      const snapOff = await buatSnapshot(
        db,
        Date.parse('2026-12-16T04:00:00Z'),
        1,
      )
      expect(snapOff?.petugasHarian).toBeNull()

      await jalankanAturTampilPetugasHarianTv(db, ADMIN, true, DEPS)
      const snapOn = await buatSnapshot(
        db,
        Date.parse('2026-12-16T04:00:00Z'),
        1,
      )
      expect(snapOn?.petugasHarian?.slots).toHaveLength(5)
      expect(
        kumpulkanSlide(snapOn!).some((s) => s.jenis === 'petugasHarian'),
      ).toBe(true)
    } finally {
      await tutup()
    }
  })

  it('piket marbot tetap privat (tidak bocor ke TV maupun portal publik), DKM publik terurut, & isolasi masjid', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await seedMasjid1(db)

      const { piket } = await jalankanSimpanPiketMarbot(
        db,
        ADMIN,
        {
          namaPetugas: 'Marbot Rahasia',
          hari: null,
          shift: 'Pagi',
          area: 'Tempat Wudhu & Ruang Utama',
          aktif: true,
        },
        DEPS,
      )
      await jalankanCatatLogPiket(
        db,
        ADMIN,
        { piketId: piket.id, tanggal: '2026-12-16', selesai: true },
        DEPS,
      )

      // Pengurus DKM: 2 publik (urutan 2 lalu 1) dan 1 internal
      await jalankanSimpanPengurusDkm(
        db,
        ADMIN,
        {
          nama: 'Sekretaris Kedua',
          jabatan: 'Sekretaris',
          urutan: 2,
          tampilPublik: true,
        },
        DEPS,
      )
      await jalankanSimpanPengurusDkm(
        db,
        ADMIN,
        {
          nama: 'Ketua Pertama',
          jabatan: 'Ketua DKM',
          urutan: 1,
          tampilPublik: true,
        },
        DEPS,
      )
      await jalankanSimpanPengurusDkm(
        db,
        ADMIN,
        {
          nama: 'Pengurus Internal Rahasia',
          jabatan: 'Staf',
          urutan: 3,
          tampilPublik: false,
        },
        DEPS,
      )

      const nowMs = Date.parse('2026-12-16T04:00:00Z')
      const [snap, beranda, halAdmin] = await Promise.all([
        buatSnapshot(db, nowMs, 1),
        muatBerandaPublik(db, nowMs, 1),
        muatHalamanDkm(db, 1, nowMs),
      ])

      // Admin melihat checklist piket selesai
      expect(halAdmin.piket[0]?.selesaiHariIni).toBe(true)

      // Marbot & pengurus internal TIDAK pernah bocor ke TV maupun portal publik
      const jsonTv = JSON.stringify(snap)
      const jsonBeranda = JSON.stringify(beranda)
      expect(jsonTv).not.toContain('Marbot Rahasia')
      expect(jsonBeranda).not.toContain('Marbot Rahasia')
      expect(jsonBeranda).not.toContain('Pengurus Internal Rahasia')

      // Pengurus DKM publik terurut sesuai urutan ASC
      expect(beranda?.pengurusDkm?.map((p) => p.nama)).toEqual([
        'Ketua Pertama',
        'Sekretaris Kedua',
      ])

      // Multi-masjid isolation
      await db.insert(user).values({
        id: 'owner-1',
        name: 'Owner',
        email: 'owner@uji.local',
        emailVerified: true,
        peran: ['owner'],
      })
      const dibuat = await buatMasjidBaruUntukOwner(db, 'owner-1', {
        nama: 'Masjid Dua',
        slug: 'masjid-dua',
        alamat: 'Jl. Dua',
        provinsi: null,
        kabkota: null,
        lat: -5.1,
        lng: 119.4,
        zonaWaktu: 'Asia/Makassar',
      })
      if (!dibuat.ok) throw new Error('Gagal membuat masjid 2')
      expect(await daftarPengurusDkmPublik(db, dibuat.masjid.id)).toEqual([])
    } finally {
      await tutup()
    }
  })
})
