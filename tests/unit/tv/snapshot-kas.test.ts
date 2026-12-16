import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatDbKas, HARI_INI, idKategori, NOW, WAKTU_SEED } from '../kas/helper'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import { batalkanTransaksi, catatTransaksi } from '#/lib/kas/aksi'
import { simpanMasjid } from '#/lib/masjid/repo'
import { kumpulkanSlide } from '#/lib/tv/siklus'
import { buatSnapshot } from '#/lib/tv/snapshot'
import type { TvSnapshot } from '#/lib/tv/snapshot'

const ADMIN = {
  id: 'u-admin',
  nama: 'Admin',
  peran: ['admin'],
  nonaktifPada: null,
}

describe('Snapshot & siklus slide kas TV', () => {
  let uji: Awaited<ReturnType<typeof buatDbKas>>

  beforeEach(async () => {
    uji = await buatDbKas()
    await simpanMasjid(uji.db, { dibuatPada: WAKTU_SEED })
  })

  afterEach(() => uji.tutup())

  it('buatSnapshot memuat kas tanpa membocorkan keterangan dan memajukan generatedAt saat catat & batal', async () => {
    const segarkanTv = vi.fn(async () => {})
    const infaqId = await idKategori(uji.db, 'Infaq Jumat', 'masuk')

    const awal = await buatSnapshot(uji.db, NOW)
    expect(awal?.kas).toEqual({
      saldo: 0,
      infaqJumat: { tanggal: HARI_INI, jumlah: 0 },
      bulan: '2026-12',
      masukBulanIni: 0,
      keluarBulanIni: 0,
      perPos: [{ nama: 'Kas umum', saldo: 0 }],
      sorot: false,
    })

    const txId = randomUUID()
    const waktuCatat = NOW + 60_000
    await catatTransaksi(
      uji.db,
      ADMIN,
      {
        id: txId,
        tanggal: HARI_INI,
        jenis: 'masuk',
        jumlah: 1_500_000,
        posId: uji.umumId,
        posTujuanId: null,
        kategoriId: infaqId,
        keterangan: 'Hamba Allah — Bpk. Fulan',
      },
      { segarkanTv, nowMs: waktuCatat },
    )

    const sesudahCatat = await buatSnapshot(uji.db, waktuCatat)
    expect(sesudahCatat?.kas).toEqual({
      saldo: 1_500_000,
      infaqJumat: { tanggal: HARI_INI, jumlah: 1_500_000 },
      bulan: '2026-12',
      masukBulanIni: 1_500_000,
      keluarBulanIni: 0,
      perPos: [{ nama: 'Kas umum', saldo: 1_500_000 }],
      sorot: false,
    })
    expect(sesudahCatat?.generatedAt).toBe(new Date(waktuCatat).toISOString())
    const mentah = JSON.stringify(sesudahCatat)
    expect(mentah).not.toContain('Hamba Allah')
    expect(mentah).not.toContain('Fulan')

    const waktuBatal = NOW + 120_000
    await batalkanTransaksi(
      uji.db,
      ADMIN,
      { id: txId, alasan: 'Salah ketik nominal' },
      { segarkanTv, nowMs: waktuBatal },
    )
    const sesudahBatal = await buatSnapshot(uji.db, waktuBatal)
    expect(sesudahBatal?.kas?.saldo).toBe(0)
    expect(sesudahBatal?.generatedAt).toBe(new Date(waktuBatal).toISOString())
  })

  it('buatSnapshot mengembalikan kas: null ketika tampilkanKasPublik false', async () => {
    await simpanMasjid(uji.db, { tampilkanKasPublik: false })
    const s = await buatSnapshot(uji.db, NOW)
    expect(s?.kas).toBeNull()
  })
})

function contohSnapshot(kas: TvSnapshot['kas']): TvSnapshot {
  return {
    versi: 1,
    generatedAt: '2026-12-10T00:00:00.000Z',
    masjid: {
      nama: 'Masjid Al Akhyar',
      alamat: 'Makassar',
      lat: -5.14,
      lng: 119.41,
      zonaWaktu: 'Asia/Makassar',
      koreksiHijriah: 0,
      tema: 'zaitun',
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: '',
    },
    jadwal: [],
    ramadan: null,
    petugasJumat: {
      tanggal: '2026-12-11',
      khatib: 'Ust. Ahmad',
      imam: 'Ust. Budi',
      muadzin: null,
      tema: null,
    },
    tayangan: [
      {
        id: 1,
        jenis: 'teks',
        judul: 'Info 1',
        isi: 'Isi 1',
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
    ],
    agenda: [
      {
        id: 2,
        judul: 'Kajian Malam',
        mulai: '2026-12-11T10:30:00.000Z',
        selesai: null,
        pemateri: null,
        tempat: null,
      },
    ],
    kas,
    qris: {
      url: '/api/media/qris.png',
      penerima: 'DKM Masjid',
      ajakan: null,
    },
    hariBesar: {
      id: 'isra-miraj',
      nama: "Isra Mi'raj",
      arab: 'الإسراء',
      tanggalHijriah: '27 Rajab',
      tanggalMasehi: '2027-01-05',
      hariLagi: 25,
      perkiraan: true,
    },
  }
}

describe('kumpulkanSlide kas', () => {
  it('menyisipkan slide kas antara agenda dan qris saat kas terisi', () => {
    const slides = kumpulkanSlide(
      contohSnapshot({
        saldo: 18_450_000,
        infaqJumat: { tanggal: '2026-12-11', jumlah: 1_850_000 },
      }),
    )
    expect(slides.map((s) => s.jenis)).toEqual([
      'jumat',
      'tayangan',
      'agenda',
      'kas',
      'qris',
      'haribesar',
    ])
  })

  it('tidak menyertakan slide kas bila kas null atau tidak ada di snapshot lama', () => {
    expect(kumpulkanSlide(contohSnapshot(null)).map((s) => s.jenis)).toEqual([
      'jumat',
      'tayangan',
      'agenda',
      'qris',
      'haribesar',
    ])
    expect(
      kumpulkanSlide(contohSnapshot(undefined)).map((s) => s.jenis),
    ).toEqual(['jumat', 'tayangan', 'agenda', 'qris', 'haribesar'])
  })
})
