import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  agenda,
  auditQris,
  masjid,
  pengumuman,
  petugasJumat,
  tayangan,
} from '#/lib/db/schema'
import { buatDbUji } from './helper'

const dasarMasjid = {
  nama: 'Al Akhyar',
  alamat: 'Jl. Contoh',
  lat: -5.1,
  lng: 119.4,
  zonaWaktu: 'Asia/Makassar',
}

describe('skema database M2', () => {
  let uji: Awaited<ReturnType<typeof buatDbUji>>

  beforeAll(async () => {
    uji = await buatDbUji()
  })

  afterAll(() => uji.tutup())

  it('menyimpan default kolom M2 pada tabel masjid', async () => {
    await uji.db.insert(masjid).values(dasarMasjid)
    const [baris] = await uji.db.select().from(masjid)

    expect(baris.qrisTampil).toBe(false)
    expect(baris.qrisUrl).toBeNull()
    expect(baris.qrisPenerima).toBeNull()
    expect(baris.qrisAjakan).toBeNull()
    expect(baris.qrisDiperbaruiPada).toBeNull()
    expect(baris.qrisDiperbaruiOleh).toBeNull()
    expect(baris.temaThumbnails).toEqual({})
  })

  it('menyimpan petugas_jumat dan menegakkan keunikan tanggal', async () => {
    const [inserted] = await uji.db
      .insert(petugasJumat)
      .values({
        tanggal: '2026-12-18',
        khatib: 'Ust. Ahmad',
        imam: 'Ust. Budi',
      })
      .returning()

    expect(inserted.id).toBeGreaterThan(0)
    expect(inserted.muadzin).toBeNull()
    expect(inserted.tema).toBeNull()
    expect(inserted.diperbaruiPada).toBeInstanceOf(Date)

    await expect(
      uji.db.insert(petugasJumat).values({
        tanggal: '2026-12-18',
        khatib: 'Ust. Candra',
        imam: 'Ust. Dodi',
      }),
    ).rejects.toThrow()
  })

  it('menyimpan agenda dengan default dan menegakkan check constraint berulang', async () => {
    const [baris] = await uji.db
      .insert(agenda)
      .values({
        judul: 'Kajian Subuh',
        mulai: new Date('2026-12-19T05:30:00Z'),
      })
      .returning()

    expect(baris.id).toBeGreaterThan(0)
    expect(baris.tayangDiTv).toBe(true)
    expect(baris.berulang).toBe('tidak')
    expect(baris.dibuatPada).toBeInstanceOf(Date)

    const [mingguan] = await uji.db
      .insert(agenda)
      .values({
        judul: 'Tahsin Pekanan',
        mulai: new Date('2026-12-20T08:00:00Z'),
        berulang: 'mingguan',
        berulangSampai: '2027-03-31',
      })
      .returning()
    expect(mingguan.berulang).toBe('mingguan')

    await expect(
      uji.db.insert(agenda).values({
        judul: 'Agenda Salah',
        mulai: new Date('2026-12-21T08:00:00Z'),
        berulang: 'bulanan',
      }),
    ).rejects.toThrow()
  })

  it('menyimpan tayangan dengan default dan menegakkan check constraint jenis', async () => {
    for (const jenis of ['teks', 'poster', 'ayat', 'doa'] as const) {
      const [baris] = await uji.db
        .insert(tayangan)
        .values({
          jenis,
          judul: `Tayangan ${jenis}`,
          mulaiTanggal: '2026-12-11',
        })
        .returning()

      expect(baris.jenis).toBe(jenis)
      expect(baris.sorot).toBe(false)
      expect(baris.urutan).toBe(0)
      expect(baris.aktif).toBe(true)
      expect(baris.dibuatPada).toBeInstanceOf(Date)
    }

    await expect(
      uji.db.insert(tayangan).values({
        jenis: 'video',
        judul: 'Tidak valid',
        mulaiTanggal: '2026-12-11',
      }),
    ).rejects.toThrow()
  })

  it('menyimpan pengumuman dengan default dan menegakkan check constraint jenis', async () => {
    const selesai = new Date('2026-12-12T12:00:00Z')

    const [darurat] = await uji.db
      .insert(pengumuman)
      .values({
        jenis: 'darurat',
        judul: 'Pemadaman Listrik',
        isi: 'Genset sedang disiapkan.',
        selesai,
      })
      .returning()
    expect(darurat.jenis).toBe('darurat')
    expect(darurat.mulai).toBeInstanceOf(Date)
    expect(darurat.dibuatPada).toBeInstanceOf(Date)

    const [duka] = await uji.db
      .insert(pengumuman)
      .values({
        jenis: 'duka',
        judul: 'Berita Duka',
        isi: 'Innalillahi wa inna ilaihi rajiun.',
        namaAlmarhum: 'H. Fulan',
        keteranganDuka: 'Dimakamkan ba’da Ashar',
        selesai,
      })
      .returning()
    expect(duka.jenis).toBe('duka')

    await expect(
      uji.db.insert(pengumuman).values({
        jenis: 'biasa',
        judul: 'Tidak valid',
        isi: 'Isi',
        selesai,
      }),
    ).rejects.toThrow()
  })

  it('menyimpan audit_qris dengan waktu default', async () => {
    const [baris] = await uji.db
      .insert(auditQris)
      .values({
        qrisUrl: '/api/media/qris.png',
        qrisPenerima: 'DKM Al Akhyar',
        qrisAjakan: 'Salurkan infaq terbaik Anda',
        qrisTampil: true,
        olehUserId: 'user-1',
        olehNama: 'Bendahara',
      })
      .returning()

    expect(baris.id).toBeGreaterThan(0)
    expect(baris.qrisTampil).toBe(true)
    expect(baris.waktu).toBeInstanceOf(Date)
  })
})
