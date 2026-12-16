import { describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { user } from '#/lib/db/auth-schema'
import { buatMasjidBaruUntukOwner, simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'
import { kumpulkanSlide } from '#/lib/tv/siklus'
import {
  jalankanAturTampilTvKurban,
  jalankanAturTampilTvZakat,
  jalankanBatalPesertaKurban,
  jalankanBatalZakatTerima,
  jalankanBuatKurbanPeriode,
  jalankanBuatZakatPeriode,
  jalankanCatatDistribusiKurban,
  jalankanCatatZakatSalur,
  jalankanCatatZakatTerima,
  jalankanDaftarPesertaKurban,
  jalankanLunasiPesertaKurban,
  jalankanTambahHewanKurban,
  ZiswafError,
} from '#/lib/ziswaf/aksi'
import { muatHalamanZiswaf } from '#/lib/ziswaf/baca'
import { buatBerkasCsvZiswaf } from '#/lib/ziswaf/ekspor'
import { ringkasanZiswafTv } from '#/lib/ziswaf/publik'

const ADMIN = {
  id: 'u-admin',
  nama: 'Takmir Admin',
  peran: ['admin'],
  nonaktifPada: null,
  masjidId: 1,
}
const BENDAHARA = {
  id: 'u-bendahara',
  nama: 'Bendahara Masjid',
  peran: ['bendahara'],
  nonaktifPada: null,
  masjidId: 1,
}
const EDITOR = {
  id: 'u-editor',
  nama: 'Editor Konten',
  peran: ['editor'],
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

describe('ZISWAF & Kurban (M7)', () => {
  it('RBAC: bendahara/admin diizinkan, editor ditolak', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await seedMasjid1(db)
      await expect(
        jalankanBuatZakatPeriode(
          db,
          EDITOR,
          {
            nama: 'Zakat Fitrah 1448 H',
            tahunHijriah: '1448 H',
            standarBerasGram: 2500,
            standarUangRp: 45000,
          },
          DEPS,
        ),
      ).rejects.toThrow()

      const res = await jalankanBuatZakatPeriode(
        db,
        BENDAHARA,
        {
          nama: 'Zakat Fitrah 1448 H',
          tahunHijriah: '1448 H',
          standarBerasGram: 2500,
          standarUangRp: 45000,
          tampilDiTv: true,
        },
        DEPS,
      )
      expect(res.ok).toBe(true)
    } finally {
      await tutup()
    }
  })

  it('Zakat: presisi gram, pembatalan void-only, dan ZERO PII pada snapshot TV', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await seedMasjid1(db)
      const { periode } = await jalankanBuatZakatPeriode(
        db,
        ADMIN,
        {
          nama: 'Zakat Fitrah 1448 H',
          tahunHijriah: '1448 H',
          standarBerasGram: 2500,
          standarUangRp: 45000,
          tampilDiTv: false,
        },
        DEPS,
      )

      const t1 = await jalankanCatatZakatTerima(
        db,
        BENDAHARA,
        {
          periodeId: periode.id,
          jenis: 'fitrah',
          bentuk: 'beras',
          namaMuzakki: 'H. Rahmat Rahasia',
          jumlahJiwa: 4,
          beratBerasGram: 10000,
          nominalRp: 0,
          tanggal: '2026-03-20',
        },
        DEPS,
      )
      const t2 = await jalankanCatatZakatTerima(
        db,
        BENDAHARA,
        {
          periodeId: periode.id,
          jenis: 'mal',
          bentuk: 'uang',
          namaMuzakki: 'Ibu Siti Rahasia',
          jumlahJiwa: 1,
          beratBerasGram: 0,
          nominalRp: 2_500_000,
          tanggal: '2026-03-20',
        },
        DEPS,
      )
      await jalankanCatatZakatSalur(
        db,
        BENDAHARA,
        {
          periodeId: periode.id,
          namaMustahik: 'Pak Fulan Mustahik',
          asnaf: 'fakir',
          beratBerasGram: 5000,
          nominalRp: 500_000,
          tanggal: '2026-03-21',
          status: 'tersalurkan',
        },
        DEPS,
      )

      // Batalkan t2 (void-only)
      await jalankanBatalZakatTerima(
        db,
        BENDAHARA,
        { id: t2.baris.id, alasanBatal: 'Salah input nominal' },
        DEPS,
      )

      // Sebelum tampilDiTv=true, TV tidak menampilkan zakat
      const tvOff = await ringkasanZiswafTv(db, 1)
      expect(tvOff.ziswaf).toBeNull()

      // Aktifkan tampilDiTv
      await jalankanAturTampilTvZakat(db, ADMIN, periode.id, true, DEPS)
      const tvOn = await ringkasanZiswafTv(db, 1)
      expect(tvOn.ziswaf?.zakat).toEqual({
        periodeNama: 'Zakat Fitrah 1448 H',
        totalJiwa: 4,
        totalBerasGram: 10000,
        totalUangRp: 0,
        tersalurkanBerasGram: 5000,
        tersalurkanUangRp: 500_000,
        jumlahMustahik: 1,
      })

      // Pastikan ZERO PII di seluruh payload TvSnapshot & slide TV
      const snap = await buatSnapshot(
        db,
        Date.parse('2026-03-21T06:00:00Z'),
        1,
      )
      expect(snap?.ziswaf?.zakat?.totalBerasGram).toBe(10000)
      const jsonSnap = JSON.stringify(snap)
      expect(jsonSnap).not.toContain('Rahmat Rahasia')
      expect(jsonSnap).not.toContain('Siti Rahasia')
      expect(jsonSnap).not.toContain('Fulan Mustahik')

      const slides = kumpulkanSlide(snap!)
      expect(slides.some((s) => s.jenis === 'zakat')).toBe(true)

      // Audit void tetap tercatat di admin view
      const hal = await muatHalamanZiswaf(
        db,
        1,
        Date.parse('2026-03-21T06:00:00Z'),
      )
      expect(hal.zakat.terima).toHaveLength(2)
      const dibatalkan = hal.zakat.terima.find((x) => x.id === t2.baris.id)
      expect(dibatalkan?.dibatalkan).toBe(true)
      expect(dibatalkan?.alasanBatal).toBe('Salah input nominal')
      expect(t1.baris.beratBerasGram).toBe(10000)
    } finally {
      await tutup()
    }
  })

  it('Kurban: kunci maksimal 7 peserta per sapi, status penuh/terbuka otomatis, isolasi multi-masjid, dan CSV aman', async () => {
    const { db, tutup } = await buatDbUji()
    try {
      await seedMasjid1(db)
      const { periode } = await jalankanBuatKurbanPeriode(
        db,
        ADMIN,
        {
          nama: 'Idul Adha 1448 H',
          tahunHijriah: '1448 H',
          hargaPatunganSapiRp: 3_200_000,
          hargaKambingRp: 3_000_000,
          tampilDiTv: true,
        },
        DEPS,
      )

      const { hewan } = await jalankanTambahHewanKurban(
        db,
        ADMIN,
        { periodeId: periode.id, jenis: 'sapi' },
        DEPS,
      )
      expect(hewan.kode).toBe('SAPI-01')
      expect(hewan.kapasitasPeserta).toBe(7)

      let pesertaKe7Id = 0
      for (let i = 1; i <= 7; i++) {
        const res = await jalankanDaftarPesertaKurban(
          db,
          BENDAHARA,
          {
            hewanId: hewan.id,
            namaPeserta: i === 1 ? '=SUM(A1:A2) Budi' : `Peserta ${i}`,
            nominalRp: 3_200_000,
            statusBayar: i <= 3 ? 'lunas' : 'belum_lunas',
            tanggalDaftar: '2026-06-01',
          },
          DEPS,
        )
        if (i === 7) pesertaKe7Id = res.peserta.id
      }

      // Peserta ke-8 harus ditolak karena kapasitas 7 penuh
      await expect(
        jalankanDaftarPesertaKurban(
          db,
          BENDAHARA,
          {
            hewanId: hewan.id,
            namaPeserta: 'Peserta 8',
            nominalRp: 3_200_000,
            statusBayar: 'lunas',
            tanggalDaftar: '2026-06-01',
          },
          DEPS,
        ),
      ).rejects.toThrow(ZiswafError)

      let hal = await muatHalamanZiswaf(db, 1, Date.parse('2026-06-02T06:00:00Z'))
      expect(hal.kurban.hewan[0]?.status).toBe('penuh')
      expect(hal.kurban.ringkasan.slotTersedia).toBe(0)

      // Lunasi peserta ke-7 lalu batalkan -> hewan kembali terbuka (1 slot tersedia)
      await jalankanLunasiPesertaKurban(db, BENDAHARA, pesertaKe7Id, DEPS)
      await jalankanBatalPesertaKurban(
        db,
        BENDAHARA,
        { id: pesertaKe7Id, alasanBatal: 'Pindah domisili' },
        DEPS,
      )

      await jalankanCatatDistribusiKurban(
        db,
        BENDAHARA,
        {
          periodeId: periode.id,
          kelompokPenerima: 'Warga RT 01',
          jumlahPaket: 60,
          estimasiGramPerPaket: 1000,
          status: 'terjadwal',
        },
        DEPS,
      )

      hal = await muatHalamanZiswaf(db, 1, Date.parse('2026-06-02T06:00:00Z'))
      expect(hal.kurban.hewan[0]?.status).toBe('terbuka')
      expect(hal.kurban.ringkasan.slotTersedia).toBe(1)
      expect(hal.kurban.ringkasan.totalPaketDistribusi).toBe(60)

      // CSV aman dari formula injection
      const csv = await buatBerkasCsvZiswaf(
        db,
        BENDAHARA,
        'kurban',
        Date.parse('2026-06-02T06:00:00Z'),
      )
      expect(csv.isi).toContain("'=SUM(A1:A2) Budi")

      // Multi-masjid isolation: masjid 2 tidak melihat data masjid 1
      await db.insert(user).values({
        id: 'owner-1',
        name: 'Owner Uji',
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
      const tvM2 = await ringkasanZiswafTv(db, dibuat.masjid.id)
      expect(tvM2.ziswaf).toBeNull()

      await expect(
        jalankanAturTampilTvKurban(
          db,
          { ...ADMIN, masjidId: dibuat.masjid.id },
          periode.id,
          false,
          { segarkanTv: async () => {}, masjidId: dibuat.masjid.id },
        ),
      ).rejects.toThrow(ZiswafError)
    } finally {
      await tutup()
    }
  })
})
