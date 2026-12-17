import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eksporBackupMasjid, pulihkanBackupMasjid } from '#/lib/admin/backup'
import {
  agenda,
  kasKategori,
  kasPos,
  kasTransaksi,
  masjid,
  petugasJumat,
} from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatDbUji } from '../db/helper'

let tes: Awaited<ReturnType<typeof buatDbUji>>

beforeAll(async () => {
  tes = await buatDbUji()
})

afterAll(async () => {
  await tes.tutup()
})

const MASJID_DASAR = {
  nama: 'Masjid Selisih',
  alamat: 'Jl. Uji',
  lat: -5.14,
  lng: 119.43,
  zonaWaktu: 'Asia/Makassar',
}

describe('Backup selisih awal Ramadan', () => {
  it('ekspor memuat field; impor backup lama tanpa field tetap sukses (default 0)', async () => {
    await simpanMasjid(tes.db, { ...MASJID_DASAR, ramadanSelisihHari: 2 }, 1)
    const { backup } = await eksporBackupMasjid(tes.db, 1)
    expect(backup.masjid.ramadanSelisihHari).toBe(2)

    await simpanMasjid(tes.db, { ramadanSelisihHari: 0 }, 1)
    await pulihkanBackupMasjid(tes.db, 1, backup)
    const [pulih] = await tes.db.select().from(masjid).where(eq(masjid.id, 1))
    expect(pulih.ramadanSelisihHari).toBe(2)

    const { ramadanSelisihHari: _buang, ...masjidLama } = backup.masjid
    const lama = { ...backup, masjid: masjidLama }
    await simpanMasjid(tes.db, { ramadanSelisihHari: 0 }, 1)
    await expect(pulihkanBackupMasjid(tes.db, 1, lama)).resolves.toBeTruthy()
    const [setelah] = await tes.db.select().from(masjid).where(eq(masjid.id, 1))
    expect(setelah.ramadanSelisihHari).toBe(0)
  })
})

describe('Backup & Restore Data Masjid (JSON)', () => {
  it('mengekspor lalu memulihkan data operasional masjid secara atomik tanpa mengganggu masjid lain', async () => {
    const m1 = await simpanMasjid(
      tes.db,
      {
        nama: 'Masjid Utama Backup',
        alamat: 'Jl. Amanah No. 1',
        lat: -5.14,
        lng: 119.43,
        zonaWaktu: 'Asia/Makassar',
        audioTarhimUrl: '/api/media/audio-tarhim/subuh.mp3',
        audioTarhimMenitSebelum: 12,
        audioTarhimWaktu: ['subuh', 'maghrib'],
      },
      1,
    )

    // Seed masjid kedua untuk menguji isolasi multi-masjid
    const [m2] = await tes.db
      .insert(masjid)
      .values({
        slug: 'masjid-kedua-isolasi',
        nama: 'Masjid Kedua Tetap Aman',
        alamat: 'Jl. Tetangga No. 2',
        lat: -6.2,
        lng: 106.8,
        zonaWaktu: 'Asia/Jakarta',
      })
      .returning()

    const [pos1] = await tes.db
      .insert(kasPos)
      .values({ masjidId: m1.id, nama: 'Kas Backup Uji', saldoAwal: 1_000_000 })
      .returning()
    const [kat1] = await tes.db
      .insert(kasKategori)
      .values({ masjidId: m1.id, jenis: 'masuk', nama: 'Infaq Backup Uji' })
      .returning()
    await tes.db.insert(kasTransaksi).values({
      id: crypto.randomUUID(),
      masjidId: m1.id,
      tanggal: '2026-12-12',
      jenis: 'masuk',
      jumlah: 500_000,
      posId: pos1.id,
      kategoriId: kat1.id,
      keterangan: 'Infaq pekanaan',
      dibuatOleh: 'admin-1',
      dibuatOlehNama: 'Admin',
    })
    await tes.db.insert(petugasJumat).values({
      masjidId: m1.id,
      tanggal: '2026-12-18',
      khatib: 'Ust. Fulan',
      imam: 'Ust. Ahmad',
    })
    await tes.db.insert(agenda).values({
      masjidId: m1.id,
      judul: 'Kajian Tafsir',
      mulai: new Date('2026-12-20T10:00:00Z'),
    })
    await tes.db.insert(agenda).values({
      masjidId: m2.id,
      judul: 'Agenda Masjid Kedua',
      mulai: new Date('2026-12-21T10:00:00Z'),
    })

    // 1. Ekspor
    const { backup } = await eksporBackupMasjid(tes.db, m1.id)
    expect(backup.versi).toBe(1)
    expect(backup.masjid.audioTarhimUrl).toBe(
      '/api/media/audio-tarhim/subuh.mp3',
    )
    expect(backup.data.kasTransaksi).toHaveLength(1)
    expect(backup.data.agenda).toHaveLength(1)

    // 2. Ubah data masjid 1 dan tambahkan transaksi ekstra setelah backup
    await tes.db
      .update(masjid)
      .set({ nama: 'Nama Sementara Rusak', audioTarhimUrl: null })
      .where(eq(masjid.id, m1.id))
    await tes.db.delete(agenda).where(eq(agenda.masjidId, m1.id))
    await tes.db.insert(kasTransaksi).values({
      id: crypto.randomUUID(),
      masjidId: m1.id,
      tanggal: '2026-12-15',
      jenis: 'masuk',
      jumlah: 999_000,
      posId: pos1.id,
      kategoriId: kat1.id,
      keterangan: 'Transaksi ekstra pasca backup',
      dibuatOleh: 'admin-1',
      dibuatOlehNama: 'Admin',
    })

    // 3. Pulihkan dari backup (otomatis menggantikan data pasca backup & mengaktifkan kembali trigger imutabilitas)
    const hasil = await pulihkanBackupMasjid(tes.db, m1.id, backup)
    expect(hasil.dipulihkan.kasTransaksi).toBe(1)
    expect(hasil.dipulihkan.agenda).toBe(1)
    expect(hasil.dipulihkan.petugasJumat).toBe(1)

    // Pastikan trigger imutabilitas tetap aktif setelah restore
    await expect(
      tes.db.delete(kasTransaksi).where(eq(kasTransaksi.masjidId, m1.id)),
    ).rejects.toThrow()

    const [m1Pulih] = await tes.db
      .select()
      .from(masjid)
      .where(eq(masjid.id, m1.id))
    expect(m1Pulih.nama).toBe('Masjid Utama Backup')
    expect(m1Pulih.audioTarhimUrl).toBe('/api/media/audio-tarhim/subuh.mp3')
    expect(m1Pulih.audioTarhimMenitSebelum).toBe(12)

    const txPulih = await tes.db
      .select()
      .from(kasTransaksi)
      .where(eq(kasTransaksi.masjidId, m1.id))
    expect(txPulih).toHaveLength(1)
    expect(txPulih[0]?.jumlah).toBe(500_000)

    // 4. Pastikan masjid kedua tidak tersentuh sama sekali
    const agendaM2 = await tes.db
      .select()
      .from(agenda)
      .where(eq(agenda.masjidId, m2.id))
    expect(agendaM2).toHaveLength(1)
    expect(agendaM2[0]?.judul).toBe('Agenda Masjid Kedua')
  })
})
