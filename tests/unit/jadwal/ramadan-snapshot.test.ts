import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from '../db/helper'
import { bacaKartuRamadan } from '#/lib/jadwal/ramadan-kartu'
import { apakahRamadan } from '#/lib/jadwal/ramadan'
import { ramadan } from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { buatSnapshot } from '#/lib/tv/snapshot'

const MASJID = {
  nama: 'Al Akhyar',
  alamat: 'Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
}
/** 2027-02-06 10:00 WITA */
const NOW = Date.parse('2027-02-06T02:00:00Z')

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await uji.db.insert(ramadan).values({
    tahunHijriah: 1448,
    mulai: '2027-02-08',
    selesai: '2027-03-09',
    perkiraan: true,
  })
})
afterEach(() => uji.tutup())

describe('selisih awal Ramadan di snapshot TV', () => {
  it('selisih 0: periode apa adanya, bentuk payload tidak berubah', async () => {
    await simpanMasjid(uji.db, MASJID)
    const s = await buatSnapshot(uji.db, NOW)
    expect(s?.ramadan).toEqual({
      mulai: '2027-02-08',
      selesai: '2027-03-09',
      perkiraan: true,
    })
  })

  it('selisih +1 menggeser mulai dan selesai', async () => {
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 1 })
    const s = await buatSnapshot(uji.db, NOW)
    expect(s?.ramadan).toEqual({
      mulai: '2027-02-09',
      selesai: '2027-03-10',
      perkiraan: true,
    })
  })

  it('baris tetap terpilih bila geserannya masuk jendela walau data mentah di luar', async () => {
    // Hari ini 2027-03-10: data mentah sudah selesai (03-09), tergeser +1 masih berjalan.
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 1 })
    const s = await buatSnapshot(uji.db, Date.parse('2027-03-10T02:00:00Z'))
    expect(s?.ramadan?.selesai).toBe('2027-03-10')
    expect(apakahRamadan('2027-03-10', s?.ramadan)).toBe(true)
  })

  it('baris tidak terpilih bila geserannya keluar jendela 7 hari', async () => {
    // Mentah mulai 02-08 sudah di dalam jendela (02-06..02-12); geser +3 → 02-11, masih masuk.
    // Hari ini 01-02 → jendela s.d. 02-06; geser -3 → mulai 02-05 (masuk), tanpa geser 02-08 (di luar).
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: -3 })
    const s = await buatSnapshot(uji.db, Date.parse('2027-01-02T02:00:00Z'))
    expect(s?.ramadan?.mulai).toBe('2027-02-05')
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 0 })
    const s0 = await buatSnapshot(uji.db, Date.parse('2027-01-02T02:00:00Z'))
    expect(s0?.ramadan).toBeNull()
  })

  it('status Ramadan aktif konsisten dengan selisih', async () => {
    const hariIni = '2027-02-08'
    const now = Date.parse('2027-02-08T02:00:00Z')
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 0 })
    expect(
      apakahRamadan(hariIni, (await buatSnapshot(uji.db, now))?.ramadan),
    ).toBe(true)
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 1 })
    expect(
      apakahRamadan(hariIni, (await buatSnapshot(uji.db, now))?.ramadan),
    ).toBe(false)
  })
})

describe('hari besar "Awal Ramadan" mengikuti baris ramadan', () => {
  // 2026-12-... Ramadan 1448 ≈ 2027-02-08; ambil hari ketika hari besar 'ramadan' terdeteksi.
  it('mengganti tanggalMasehi dan hariLagi dengan mulai tergeser', async () => {
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 2 })
    // 10 hari sebelum awal Ramadan (kalender Umm al-Qura ≈ 1 Ramadan 1448)
    const s = await buatSnapshot(uji.db, Date.parse('2027-01-30T02:00:00Z'))
    const hb = s?.hariBesar
    expect(hb?.id).toBe('ramadan')
    expect(hb?.tanggalMasehi).toBe('2027-02-10')
    expect(hb?.hariLagi).toBe(11)
    expect(hb?.perkiraan).toBe(true)
  })

  it('tanpa baris ramadan: perilaku lama (tanggal dari kalender)', async () => {
    await uji.db.delete(ramadan)
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 2 })
    const s = await buatSnapshot(uji.db, Date.parse('2027-01-30T02:00:00Z'))
    expect(s?.hariBesar?.id).toBe('ramadan')
    expect(s?.hariBesar?.tanggalMasehi).not.toBe('2027-02-10')
  })
})

describe('bacaKartuRamadan', () => {
  it('null bila tabel ramadan kosong', async () => {
    await uji.db.delete(ramadan)
    await simpanMasjid(uji.db, MASJID)
    expect(await bacaKartuRamadan(uji.db, NOW, 1)).toBeNull()
  })

  it('memuat tanggal asli vs tergeser, hari lagi, dan 30 baris imsakiyah', async () => {
    await simpanMasjid(uji.db, { ...MASJID, ramadanSelisihHari: 1 })
    const k = await bacaKartuRamadan(uji.db, NOW, 1)
    expect(k).toMatchObject({
      perkiraan: true,
      selisihHari: 1,
      mulaiAsli: '2027-02-08',
      mulai: '2027-02-09',
      selesai: '2027-03-10',
      hariLagi: 3,
      hariKe: null,
    })
    expect(k?.imsakiyah).toHaveLength(30)
    expect(k?.imsakiyah[0]).toMatchObject({ hariKe: 1 })
    expect(k?.imsakiyah[0].jadwal.tanggal).toBe('2027-02-09')
  })

  it('hari ke-n saat Ramadan berjalan', async () => {
    await simpanMasjid(uji.db, MASJID)
    const k = await bacaKartuRamadan(
      uji.db,
      Date.parse('2027-02-10T02:00:00Z'),
      1,
    )
    expect(k?.hariKe).toBe(3)
    expect(k?.hariLagi).toBeNull()
  })
})
