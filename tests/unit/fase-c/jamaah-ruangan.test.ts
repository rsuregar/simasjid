import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import { agenda, masjid } from '#/lib/db/schema'
import {
  jalankanHapusDonaturTetap,
  jalankanHapusMustahik,
  jalankanSimpanDonaturTetap,
  jalankanSimpanMustahik,
  muatHalamanJamaah,
} from '#/lib/jamaah/aksi'
import { simpanMasjid } from '#/lib/masjid/repo'
import {
  jalankanSimpanBooking,
  jalankanSimpanRuangan,
  jalankanUbahStatusBooking,
  muatHalamanRuangan,
  waktuBeririsan,
} from '#/lib/ruangan/aksi'
import { buatDbUji } from '../db/helper'

let tes: Awaited<ReturnType<typeof buatDbUji>>

const ADMIN: PenggunaSesi = {
  id: 'u-admin',
  peran: ['admin'],
  nonaktifPada: null,
  masjidId: 1,
}

const EDITOR: PenggunaSesi = {
  id: 'u-editor',
  peran: ['editor'],
  nonaktifPada: null,
  masjidId: 1,
}

const BENDAHARA: PenggunaSesi = {
  id: 'u-bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
  masjidId: 1,
}

beforeAll(async () => {
  tes = await buatDbUji()
  await simpanMasjid(
    tes.db,
    {
      nama: 'Masjid Uji Fase C',
      alamat: 'Jl. Uji No. 1',
      lat: -5.14,
      lng: 119.43,
      zonaWaktu: 'Asia/Makassar',
    },
    1,
  )
  await tes.db.insert(masjid).values({
    slug: 'masjid-kedua-fase-c',
    nama: 'Masjid Kedua Fase C',
    alamat: 'Jl. Uji No. 2',
    lat: -6.2,
    lng: 106.8,
    zonaWaktu: 'Asia/Jakarta',
  })
})

afterAll(async () => {
  await tes.tutup()
})

describe('Fase C: Mustahik, Donatur Tetap, & Booking Ruangan', () => {
  it('mengelola direktori mustahik & donatur tetap dengan pembatasan peran dan isolasi masjid', async () => {
    // Editor tidak boleh mengakses direktori privat mustahik/donatur
    await expect(
      jalankanSimpanMustahik(
        tes.db,
        EDITOR,
        { nama: 'Tidak Boleh', asnaf: 'fakir', jumlahTanggungan: 2 },
        1,
      ),
    ).rejects.toThrow()

    const m = await jalankanSimpanMustahik(
      tes.db,
      BENDAHARA,
      {
        nama: 'Bapak Fulan',
        asnaf: 'miskin',
        alamat: 'RT 02 / RW 05',
        jumlahTanggungan: 4,
      },
      1,
    )
    const d = await jalankanSimpanDonaturTetap(
      tes.db,
      ADMIN,
      {
        nama: 'Ibu Amanah',
        nominalBulananRp: 250_000,
        posTujuan: 'Kas Umum',
        tanggalJatuhTempo: 10,
      },
      1,
    )

    const halamanM1 = await muatHalamanJamaah(tes.db, 1)
    expect(halamanM1.ringkasan.mustahikAktif).toBe(1)
    expect(halamanM1.ringkasan.totalJiwaMustahik).toBe(4)
    expect(halamanM1.ringkasan.donaturAktif).toBe(1)
    expect(halamanM1.ringkasan.komitmenBulananRp).toBe(250_000)

    // Isolasi masjid ke-2 tidak melihat data masjid 1
    const halamanM2 = await muatHalamanJamaah(tes.db, 2)
    expect(halamanM2.mustahik).toHaveLength(0)
    expect(halamanM2.donatur).toHaveLength(0)

    await jalankanHapusMustahik(tes.db, ADMIN, m.id, 1)
    await jalankanHapusDonaturTetap(tes.db, ADMIN, d.id, 1)
  })

  it('mendeteksi bentrok booking di ruangan yang sama serta peringatan irisan agenda masjid', async () => {
    expect(waktuBeririsan(10, 20, 15, 25)).toBe(true)
    expect(waktuBeririsan(10, 20, 20, 30)).toBe(false)

    // Bendahara tidak boleh mengelola booking ruangan
    await expect(
      jalankanSimpanRuangan(
        tes.db,
        BENDAHARA,
        { nama: 'Aula Ditolak', kapasitas: 100 },
        1,
      ),
    ).rejects.toThrow()

    const aula = await jalankanSimpanRuangan(
      tes.db,
      EDITOR,
      { nama: 'Aula Serbaguna', kapasitas: 150, fasilitas: 'AC & Sound' },
      1,
    )

    // Tambahkan agenda masjid jam 09:00 - 11:00 UTC
    await tes.db.insert(agenda).values({
      masjidId: 1,
      judul: 'Kajian Ahad Pagi',
      mulai: new Date('2026-12-27T09:00:00Z'),
      selesai: new Date('2026-12-27T11:00:00Z'),
    })

    // Booking 1: 08:00 - 10:00 UTC -> berhasil tapi memberi peringatan irisan agenda
    const b1 = await jalankanSimpanBooking(
      tes.db,
      EDITOR,
      {
        ruanganId: aula.id,
        judulAcara: 'Akad Nikah Bpk. Ahmad',
        penanggungJawab: 'Ahmad',
        mulaiIso: '2026-12-27T08:00:00.000Z',
        selesaiIso: '2026-12-27T10:00:00.000Z',
        status: 'disetujui',
      },
      1,
    )
    expect(b1.peringatanAgenda).toContain('Kajian Ahad Pagi')

    // Booking 2: 09:30 - 11:30 UTC di ruangan sama -> wajib ditolak (bentrok!)
    await expect(
      jalankanSimpanBooking(
        tes.db,
        EDITOR,
        {
          ruanganId: aula.id,
          judulAcara: 'Rapat Bentrok',
          penanggungJawab: 'Budi',
          mulaiIso: '2026-12-27T09:30:00.000Z',
          selesaiIso: '2026-12-27T11:30:00.000Z',
          status: 'disetujui',
        },
        1,
      ),
    ).rejects.toThrow(/bentrok/i)

    // Setelah Booking 1 dibatalkan, slot 09:30 - 11:30 tersedia
    await jalankanUbahStatusBooking(tes.db, ADMIN, b1.booking.id, 'batal', 1)
    const b3 = await jalankanSimpanBooking(
      tes.db,
      EDITOR,
      {
        ruanganId: aula.id,
        judulAcara: 'Rapat Pengurus',
        penanggungJawab: 'Budi',
        mulaiIso: '2026-12-27T09:30:00.000Z',
        selesaiIso: '2026-12-27T11:30:00.000Z',
        status: 'disetujui',
      },
      1,
    )
    expect(b3.booking.judulAcara).toBe('Rapat Pengurus')

    const halaman = await muatHalamanRuangan(tes.db, 1)
    expect(halaman.ruangan).toHaveLength(1)
    expect(halaman.booking).toHaveLength(2)
  })
})
