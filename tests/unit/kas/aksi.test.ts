import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { eq } from 'drizzle-orm'
import {
  auditKasPos,
  kasKategori,
  kasPos,
  kasTransaksi,
  masjid,
} from '#/lib/db/schema'
import {
  batalkanTransaksi,
  catatTransaksi,
  simpanKategoriKas,
  simpanPosKas,
} from '#/lib/kas/aksi'
import { keEpoch, tambahHari } from '#/lib/waktu/zona'
import {
  ADMIN,
  BENDAHARA,
  EDITOR,
  HARI_INI,
  NOW,
  buatDbKas,
  buatPos,
  galatDb,
  harapkan403,
  idKategori,
  sisipTransaksi,
} from './helper'
import type { DbKas } from './helper'

let uji: DbKas
let segarkanTv: ReturnType<typeof vi.fn<() => Promise<void>>>
let deps: { segarkanTv: () => Promise<void>; nowMs: number }
let kotakAmal: number
let listrik: number

beforeEach(async () => {
  uji = await buatDbKas()
  segarkanTv = vi.fn(async () => {})
  deps = { segarkanTv, nowMs: NOW }
  kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
  listrik = await idKategori(uji.db, 'Listrik & air', 'keluar')
})
afterEach(() => uji.tutup())

function masuk(lebih: Record<string, unknown> = {}) {
  return {
    id: randomUUID(),
    tanggal: HARI_INI,
    jenis: 'masuk',
    jumlah: 150_000,
    posId: uji.umumId,
    kategoriId: kotakAmal,
    keterangan: 'Kotak amal Jumat',
    ...lebih,
  }
}

async function semuaTransaksi() {
  return uji.db.select().from(kasTransaksi)
}

describe('kontrol peran kas', () => {
  const aksiAksi: Array<
    [string, (p: typeof ADMIN | null) => Promise<unknown>]
  > = [
    ['catatTransaksi', (p) => catatTransaksi(uji.db, p, masuk(), deps)],
    [
      'batalkanTransaksi',
      async (p) => {
        const id = await sisipTransaksi(uji.db, {
          tanggal: HARI_INI,
          jenis: 'masuk',
          jumlah: 1000,
          posId: uji.umumId,
          kategoriId: kotakAmal,
        })
        return batalkanTransaksi(uji.db, p, { id, alasan: 'Salah input' }, deps)
      },
    ],
    [
      'simpanPosKas',
      (p) =>
        simpanPosKas(
          uji.db,
          p,
          { nama: 'Rekening', saldoAwal: 5000, aktif: true },
          deps,
        ),
    ],
    [
      'simpanKategoriKas',
      (p) =>
        simpanKategoriKas(
          uji.db,
          p,
          { nama: `Zakat ${randomUUID()}`, jenis: 'masuk', aktif: true },
          deps,
        ),
    ],
  ]

  for (const [nama, jalankan] of aksiAksi) {
    describe(nama, () => {
      it('tanpa sesi: redirect ke /masuk', async () => {
        try {
          await jalankan(null)
          expect.unreachable('Seharusnya melempar redirect')
        } catch (err) {
          expect(isRedirectError(err)).toBe(true)
        }
        expect(segarkanTv).not.toHaveBeenCalled()
      })
      it('editor: 403', async () => {
        await harapkan403(() => jalankan(EDITOR))
        expect(segarkanTv).not.toHaveBeenCalled()
      })
      it('bendahara dan admin berhasil', async () => {
        await jalankan(BENDAHARA)
        await jalankan(ADMIN)
        expect(segarkanTv).toHaveBeenCalledTimes(2)
      })
    })
  }

  it('pengguna nonaktif ditolak (403)', async () => {
    const nonaktif = { ...BENDAHARA, nonaktifPada: new Date(NOW) }
    await harapkan403(() => catatTransaksi(uji.db, nonaktif, masuk(), deps))
  })
})

describe('catatTransaksi', () => {
  it('mencatat masuk, menyimpan pencatat dan waktu dari nowMs, memanggil segarkanTv sekali', async () => {
    const input = masuk()
    const hasil = await catatTransaksi(uji.db, BENDAHARA, input, deps)
    expect(hasil).toEqual({ ok: true, id: input.id, ulang: false })
    const [baris] = await semuaTransaksi()
    expect(baris).toMatchObject({
      id: input.id,
      tanggal: HARI_INI,
      jenis: 'masuk',
      jumlah: 150_000,
      posId: uji.umumId,
      posTujuanId: null,
      kategoriId: kotakAmal,
      keterangan: 'Kotak amal Jumat',
      dibuatOleh: 'u-bendahara',
      dibuatOlehNama: 'Bendahara Masjid',
      dibatalkanPada: null,
    })
    expect(baris.dibuatPada.getTime()).toBe(NOW)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('mencatat keluar bertanggal mundur', async () => {
    const input = masuk({
      jenis: 'keluar',
      kategoriId: listrik,
      tanggal: '2026-11-03',
      keterangan: '  ',
    })
    await catatTransaksi(uji.db, ADMIN, input, deps)
    const [baris] = await semuaTransaksi()
    expect(baris).toMatchObject({
      jenis: 'keluar',
      tanggal: '2026-11-03',
      kategoriId: listrik,
      keterangan: null,
    })
  })

  it('mencatat pindah antar-pos tanpa kategori', async () => {
    const bank = await buatPos(uji.db, { nama: 'Rekening bank', urutan: 1 })
    const input = {
      id: randomUUID(),
      tanggal: HARI_INI,
      jenis: 'pindah',
      jumlah: 400_000,
      posId: uji.umumId,
      posTujuanId: bank,
    }
    await catatTransaksi(uji.db, BENDAHARA, input, deps)
    const [baris] = await semuaTransaksi()
    expect(baris).toMatchObject({
      jenis: 'pindah',
      posId: uji.umumId,
      posTujuanId: bank,
      kategoriId: null,
    })
  })

  it('tanggal hari ini menurut zona masjid diterima, besok ditolak', async () => {
    // Pukul 23:30 WITA: besok belum tiba. Pukul 00:30 WITA besok (= 16:30Z hari
    // ini, UTC belum berganti hari): di zona masjid besok sudah hari ini.
    const larut = keEpoch(HARI_INI, '23:30', 'Asia/Makassar')
    await catatTransaksi(uji.db, ADMIN, masuk({ tanggal: HARI_INI }), {
      segarkanTv,
      nowMs: larut,
    })
    const besok = tambahHari(HARI_INI, 1)
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ tanggal: besok }), {
        segarkanTv,
        nowMs: larut,
      }),
    ).rejects.toThrow('Tanggal transaksi tidak boleh di masa depan')
    const lewatTengahMalam = keEpoch(besok, '00:30', 'Asia/Makassar')
    await catatTransaksi(uji.db, ADMIN, masuk({ tanggal: besok }), {
      segarkanTv,
      nowMs: lewatTengahMalam,
    })
    expect(await semuaTransaksi()).toHaveLength(2)
  })

  it('submit ganda dengan id sama: satu baris, ulang true, segarkanTv sekali', async () => {
    const input = masuk()
    const pertama = await catatTransaksi(uji.db, ADMIN, input, deps)
    const kedua = await catatTransaksi(uji.db, ADMIN, input, deps)
    expect(pertama.ulang).toBe(false)
    expect(kedua).toEqual({ ok: true, id: input.id, ulang: true })
    expect(await semuaTransaksi()).toHaveLength(1)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('isian sama setelah normalisasi (spasi di keterangan) tetap dianggap ulang', async () => {
    const input = masuk({ keterangan: 'Kotak amal Jumat' })
    await catatTransaksi(uji.db, ADMIN, input, deps)
    const ulang = await catatTransaksi(
      uji.db,
      BENDAHARA,
      { ...input, keterangan: '  Kotak amal Jumat  ' },
      deps,
    )
    expect(ulang.ulang).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('ulangan tetap berhasil walau pos sudah dinonaktifkan sesudahnya', async () => {
    const bank = await buatPos(uji.db, { nama: 'Rekening bank', urutan: 1 })
    const input = masuk({ posId: bank })
    await catatTransaksi(uji.db, ADMIN, input, deps)
    await uji.db.update(kasPos).set({ aktif: false }).where(eq(kasPos.id, bank))
    const ulang = await catatTransaksi(uji.db, ADMIN, input, deps)
    expect(ulang.ulang).toBe(true)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('dua permintaan serentak dengan id sama menghasilkan satu baris', async () => {
    const input = masuk()
    const hasil = await Promise.all([
      catatTransaksi(uji.db, ADMIN, input, deps),
      catatTransaksi(uji.db, ADMIN, input, deps),
    ])
    expect(hasil.map((h) => h.ulang).sort()).toEqual([false, true])
    expect(await semuaTransaksi()).toHaveLength(1)
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('id sama dengan jumlah berbeda: galat', async () => {
    const input = masuk()
    await catatTransaksi(uji.db, ADMIN, input, deps)
    await expect(
      catatTransaksi(uji.db, ADMIN, { ...input, jumlah: 150_001 }, deps),
    ).rejects.toThrow('ID transaksi sudah dipakai dengan isian yang berbeda')
    await expect(
      catatTransaksi(uji.db, ADMIN, { ...input, keterangan: 'lain' }, deps),
    ).rejects.toThrow('ID transaksi sudah dipakai dengan isian yang berbeda')
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('menolak tanggal di masa depan', async () => {
    await expect(
      catatTransaksi(
        uji.db,
        ADMIN,
        masuk({ tanggal: tambahHari(HARI_INI, 1) }),
        deps,
      ),
    ).rejects.toThrow('Tanggal transaksi tidak boleh di masa depan')
    expect(await semuaTransaksi()).toHaveLength(0)
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('menolak pos nonaktif atau tidak ada', async () => {
    const lama = await buatPos(uji.db, { nama: 'Lama', aktif: false })
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ posId: lama }), deps),
    ).rejects.toThrow('Pos tidak ditemukan atau tidak aktif')
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ posId: 9999 }), deps),
    ).rejects.toThrow('Pos tidak ditemukan atau tidak aktif')
  })

  it('menolak pos tujuan nonaktif', async () => {
    const lama = await buatPos(uji.db, { nama: 'Lama', aktif: false })
    await expect(
      catatTransaksi(
        uji.db,
        ADMIN,
        {
          id: randomUUID(),
          tanggal: HARI_INI,
          jenis: 'pindah',
          jumlah: 1000,
          posId: uji.umumId,
          posTujuanId: lama,
        },
        deps,
      ),
    ).rejects.toThrow('Pos tujuan tidak ditemukan atau tidak aktif')
  })

  it('menolak tanggal sebelum saldoAwalTanggal pos, juga untuk pos tujuan', async () => {
    const bank = await buatPos(uji.db, {
      nama: 'Rekening bank',
      urutan: 1,
      saldoAwalTanggal: '2026-12-05',
    })
    await expect(
      catatTransaksi(
        uji.db,
        ADMIN,
        masuk({ posId: bank, tanggal: '2026-12-04' }),
        deps,
      ),
    ).rejects.toThrow('sebelum tanggal saldo awal pos (2026-12-05)')
    await expect(
      catatTransaksi(
        uji.db,
        ADMIN,
        {
          id: randomUUID(),
          tanggal: '2026-12-04',
          jenis: 'pindah',
          jumlah: 1000,
          posId: uji.umumId,
          posTujuanId: bank,
        },
        deps,
      ),
    ).rejects.toThrow('sebelum tanggal saldo awal pos tujuan (2026-12-05)')
    // pas pada tanggal saldo awal diterima
    await catatTransaksi(
      uji.db,
      ADMIN,
      masuk({ posId: bank, tanggal: '2026-12-05' }),
      deps,
    )
  })

  it('menolak kategori dengan jenis berbeda, nonaktif, atau tidak ada', async () => {
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ kategoriId: listrik }), deps),
    ).rejects.toThrow('Jenis kategori tidak sesuai dengan jenis transaksi')
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ kategoriId: 9999 }), deps),
    ).rejects.toThrow('Kategori tidak ditemukan')
    await uji.db
      .update(kasKategori)
      .set({ aktif: false })
      .where(eq(kasKategori.id, kotakAmal))
    await expect(catatTransaksi(uji.db, ADMIN, masuk(), deps)).rejects.toThrow(
      'Kategori tidak aktif',
    )
  })

  it('menolak pindah ke pos yang sama', async () => {
    await expect(
      catatTransaksi(
        uji.db,
        ADMIN,
        {
          id: randomUUID(),
          tanggal: HARI_INI,
          jenis: 'pindah',
          jumlah: 1000,
          posId: uji.umumId,
          posTujuanId: uji.umumId,
        },
        deps,
      ),
    ).rejects.toThrow(/Pos tujuan wajib diisi dan berbeda dari pos asal/)
  })

  it('menolak jumlah 0 dan pecahan', async () => {
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ jumlah: 0 }), deps),
    ).rejects.toThrow(/Jumlah harus lebih dari 0/)
    await expect(
      catatTransaksi(uji.db, ADMIN, masuk({ jumlah: 1500.5 }), deps),
    ).rejects.toThrow(/Jumlah harus bilangan bulat/)
    expect(await semuaTransaksi()).toHaveLength(0)
  })

  it('sesi tanpa id ditolak; tanpa nama memakai id sebagai nama', async () => {
    await expect(
      catatTransaksi(
        uji.db,
        { peran: ['admin'], nonaktifPada: null },
        masuk(),
        deps,
      ),
    ).rejects.toThrow('Sesi tidak valid')
    await catatTransaksi(
      uji.db,
      { id: 'u-tanpa-nama', peran: ['admin'], nonaktifPada: null },
      masuk(),
      deps,
    )
    const [baris] = await semuaTransaksi()
    expect(baris.dibuatOlehNama).toBe('u-tanpa-nama')
  })

  it('masjid belum diatur: galat', async () => {
    await uji.db.delete(kasTransaksi)
    await uji.db.delete(masjid)
    await expect(catatTransaksi(uji.db, ADMIN, masuk(), deps)).rejects.toThrow(
      'Masjid belum diatur',
    )
  })
})

describe('batalkanTransaksi', () => {
  async function catatSatu() {
    const input = masuk()
    await catatTransaksi(uji.db, ADMIN, input, deps)
    segarkanTv.mockClear()
    return input.id
  }

  it('mengisi data pembatalan dan menyegarkan TV', async () => {
    const id = await catatSatu()
    const nanti = NOW + 3_600_000
    const hasil = await batalkanTransaksi(
      uji.db,
      BENDAHARA,
      { id, alasan: '  Salah nominal ' },
      { segarkanTv, nowMs: nanti },
    )
    expect(hasil).toEqual({ ok: true })
    const [baris] = await semuaTransaksi()
    expect(baris.dibatalkanPada?.getTime()).toBe(nanti)
    expect(baris).toMatchObject({
      dibatalkanOleh: 'u-bendahara',
      dibatalkanOlehNama: 'Bendahara Masjid',
      alasanBatal: 'Salah nominal',
      jumlah: 150_000,
    })
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('pembatalan kedua ditolak, id tidak ada ditolak', async () => {
    const id = await catatSatu()
    await batalkanTransaksi(uji.db, ADMIN, { id, alasan: 'Salah input' }, deps)
    segarkanTv.mockClear()
    await expect(
      batalkanTransaksi(uji.db, ADMIN, { id, alasan: 'Sekali lagi' }, deps),
    ).rejects.toThrow('Transaksi sudah dibatalkan')
    await expect(
      batalkanTransaksi(
        uji.db,
        ADMIN,
        { id: randomUUID(), alasan: 'Tidak ada' },
        deps,
      ),
    ).rejects.toThrow('Transaksi tidak ditemukan')
    expect(segarkanTv).not.toHaveBeenCalled()
    const [baris] = await semuaTransaksi()
    expect(baris.alasanBatal).toBe('Salah input')
  })

  it('alasan kosong atau terlalu pendek ditolak', async () => {
    const id = await catatSatu()
    await expect(
      batalkanTransaksi(uji.db, ADMIN, { id, alasan: '' }, deps),
    ).rejects.toThrow(/Alasan wajib diisi/)
    await expect(
      batalkanTransaksi(uji.db, ADMIN, { id, alasan: '  ab ' }, deps),
    ).rejects.toThrow(/Alasan wajib diisi/)
    const [baris] = await semuaTransaksi()
    expect(baris.dibatalkanPada).toBeNull()
  })

  it('sesi tanpa id ditolak', async () => {
    const id = await catatSatu()
    await expect(
      batalkanTransaksi(
        uji.db,
        { peran: ['admin'], nonaktifPada: null },
        { id, alasan: 'Salah input' },
        deps,
      ),
    ).rejects.toThrow('Sesi tidak valid')
  })

  it('UPDATE dan DELETE langsung pada transaksi tetap ditolak trigger', async () => {
    const id = await catatSatu()
    expect(
      await galatDb(
        uji.db
          .update(kasTransaksi)
          .set({ jumlah: 5 })
          .where(eq(kasTransaksi.id, id)),
      ),
    ).toMatch(/Transaksi kas tidak boleh diubah/)
    expect(
      await galatDb(uji.db.delete(kasTransaksi).where(eq(kasTransaksi.id, id))),
    ).toMatch(/Transaksi kas tidak boleh dihapus/)
  })
})

describe('simpanPosKas', () => {
  it('bendahara membuat pos dengan saldo awal; urutan = maks + 1; tanpa audit', async () => {
    const a = await simpanPosKas(
      uji.db,
      BENDAHARA,
      {
        nama: ' Rekening bank ',
        saldoAwal: 2_000_000,
        saldoAwalTanggal: '2026-12-01',
        aktif: true,
      },
      deps,
    )
    const b = await simpanPosKas(
      uji.db,
      ADMIN,
      { nama: 'Dana pembangunan', saldoAwal: 0, aktif: true },
      deps,
    )
    expect(a.pos).toMatchObject({
      nama: 'Rekening bank',
      saldoAwal: 2_000_000,
      saldoAwalTanggal: '2026-12-01',
      urutan: 1,
      aktif: true,
    })
    expect(a.pos.dibuatPada.getTime()).toBe(NOW)
    expect(b.pos).toMatchObject({ urutan: 2, saldoAwalTanggal: null })
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
    expect(segarkanTv).toHaveBeenCalledTimes(2)
  })

  it('menolak tanggal saldo awal di masa depan (buat dan ubah)', async () => {
    const besok = tambahHari(HARI_INI, 1)
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        { nama: 'Baru', saldoAwal: 1, saldoAwalTanggal: besok, aktif: true },
        deps,
      ),
    ).rejects.toThrow('Tanggal saldo awal tidak boleh di masa depan')
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        {
          id: uji.umumId,
          nama: 'Kas umum',
          saldoAwal: 0,
          saldoAwalTanggal: besok,
          aktif: true,
        },
        deps,
      ),
    ).rejects.toThrow('Tanggal saldo awal tidak boleh di masa depan')
    // hari ini diterima
    await simpanPosKas(
      uji.db,
      ADMIN,
      { nama: 'Baru', saldoAwal: 1, saldoAwalTanggal: HARI_INI, aktif: true },
      deps,
    )
  })

  it('bendahara mengubah saldo awal atau tanggalnya: 403; mengganti nama: boleh', async () => {
    await harapkan403(() =>
      simpanPosKas(
        uji.db,
        BENDAHARA,
        { id: uji.umumId, nama: 'Kas umum', saldoAwal: 1000, aktif: true },
        deps,
      ),
    )
    await harapkan403(() =>
      simpanPosKas(
        uji.db,
        BENDAHARA,
        {
          id: uji.umumId,
          nama: 'Kas umum',
          saldoAwal: 0,
          saldoAwalTanggal: '2026-12-01',
          aktif: true,
        },
        deps,
      ),
    )
    expect(segarkanTv).not.toHaveBeenCalled()
    const hasil = await simpanPosKas(
      uji.db,
      BENDAHARA,
      { id: uji.umumId, nama: 'Kas masjid', saldoAwal: 0, aktif: true },
      deps,
    )
    expect(hasil.pos.nama).toBe('Kas masjid')
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
  })

  it('admin mengubah saldo awal: tersimpan beserta baris audit lama dan baru', async () => {
    await simpanPosKas(
      uji.db,
      ADMIN,
      {
        id: uji.umumId,
        nama: 'Kas umum',
        saldoAwal: 750_000,
        saldoAwalTanggal: '2026-12-01',
        aktif: true,
      },
      deps,
    )
    const waktu = NOW + 60_000
    await simpanPosKas(
      uji.db,
      ADMIN,
      {
        id: uji.umumId,
        nama: 'Kas umum',
        saldoAwal: 800_000,
        saldoAwalTanggal: '2026-11-15',
        aktif: true,
      },
      { segarkanTv, nowMs: waktu },
    )
    const [pos] = await uji.db.select().from(kasPos)
    expect(pos).toMatchObject({
      saldoAwal: 800_000,
      saldoAwalTanggal: '2026-11-15',
    })
    const audit = await uji.db
      .select()
      .from(auditKasPos)
      .orderBy(auditKasPos.id)
    expect(audit).toHaveLength(2)
    expect(audit[0]).toMatchObject({
      posId: uji.umumId,
      saldoAwalLama: 0,
      saldoAwalBaru: 750_000,
      tanggalLama: null,
      tanggalBaru: '2026-12-01',
      olehUserId: 'u-admin',
      olehNama: 'Admin Masjid',
    })
    expect(audit[1]).toMatchObject({
      saldoAwalLama: 750_000,
      saldoAwalBaru: 800_000,
      tanggalLama: '2026-12-01',
      tanggalBaru: '2026-11-15',
    })
    expect(audit[1].waktu.getTime()).toBe(waktu)
  })

  it('admin menyimpan tanpa mengubah saldo awal: tanpa audit', async () => {
    await simpanPosKas(
      uji.db,
      ADMIN,
      { id: uji.umumId, nama: 'Kas utama', saldoAwal: 0, aktif: true },
      deps,
    )
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
  })

  it('id tidak ada: Pos tidak ditemukan', async () => {
    await expect(
      simpanPosKas(
        uji.db,
        BENDAHARA,
        { id: 9999, nama: 'X', saldoAwal: 0, aktif: true },
        deps,
      ),
    ).rejects.toThrow('Pos tidak ditemukan')
  })

  it('tanggal saldo awal tidak boleh lebih baru dari transaksi pertama; batal dan null diabaikan', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await sisipTransaksi(uji.db, {
      tanggal: '2026-11-20',
      jenis: 'pindah',
      jumlah: 5000,
      posId: uji.umumId,
      posTujuanId: bank,
    })
    // transaksi lebih awal yang dibatalkan tidak dihitung
    await sisipTransaksi(uji.db, {
      tanggal: '2026-11-01',
      jenis: 'masuk',
      jumlah: 5000,
      posId: bank,
      kategoriId: kotakAmal,
      dibatalkanPada: new Date(NOW),
      dibatalkanOleh: 'u-admin',
      dibatalkanOlehNama: 'Admin Masjid',
      alasanBatal: 'Salah',
    })
    const ubah = (tanggal: string | null) =>
      simpanPosKas(
        uji.db,
        ADMIN,
        {
          id: bank,
          nama: 'Bank',
          saldoAwal: 0,
          saldoAwalTanggal: tanggal,
          aktif: true,
        },
        deps,
      )
    // transaksi pertama bank adalah pindah masuk 2026-11-20 (sebagai posTujuan)
    await expect(ubah('2026-11-21')).rejects.toThrow(
      'Tanggal saldo awal tidak boleh lebih baru dari transaksi pertama (2026-11-20)',
    )
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
    await ubah('2026-11-20')
    await ubah(null)
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(2)
  })

  it('tidak bisa menonaktifkan pos yang saldonya tidak nol', async () => {
    const bank = await buatPos(uji.db, {
      nama: 'Bank',
      urutan: 1,
      saldoAwal: 100,
    })
    await expect(
      simpanPosKas(
        uji.db,
        BENDAHARA,
        { id: bank, nama: 'Bank', saldoAwal: 100, aktif: false },
        deps,
      ),
    ).rejects.toThrow(
      'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan',
    )
    // pindahkan semuanya: saldo 0 sehingga boleh
    await sisipTransaksi(uji.db, {
      tanggal: HARI_INI,
      jenis: 'pindah',
      jumlah: 100,
      posId: bank,
      posTujuanId: uji.umumId,
    })
    const hasil = await simpanPosKas(
      uji.db,
      BENDAHARA,
      { id: bank, nama: 'Bank', saldoAwal: 100, aktif: false },
      deps,
    )
    expect(hasil.pos.aktif).toBe(false)
  })

  it('transaksi yang dibatalkan tidak dihitung dalam saldo untuk menonaktifkan', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await sisipTransaksi(uji.db, {
      tanggal: HARI_INI,
      jenis: 'masuk',
      jumlah: 900,
      posId: bank,
      kategoriId: kotakAmal,
      dibatalkanPada: new Date(NOW),
      dibatalkanOleh: 'u-admin',
      dibatalkanOlehNama: 'Admin Masjid',
      alasanBatal: 'Salah',
    })
    const hasil = await simpanPosKas(
      uji.db,
      ADMIN,
      { id: bank, nama: 'Bank', saldoAwal: 0, aktif: false },
      deps,
    )
    expect(hasil.pos.aktif).toBe(false)
  })

  it('tidak bisa menonaktifkan pos aktif terakhir', async () => {
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        { id: uji.umumId, nama: 'Kas umum', saldoAwal: 0, aktif: false },
        deps,
      ),
    ).rejects.toThrow('Harus ada minimal satu pos aktif')
    const [pos] = await uji.db.select().from(kasPos)
    expect(pos.aktif).toBe(true)
  })

  it('saldo untuk menonaktifkan dihitung dengan saldo awal yang akan disimpan', async () => {
    // saldo awal lama 0, tetapi 500 yang baru membuat saldonya tidak nol
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        { id: bank, nama: 'Bank', saldoAwal: 500, aktif: false },
        deps,
      ),
    ).rejects.toThrow(
      'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan',
    )

    // saldo lama 100 - 100 = 0, tetapi saldo awal baru 0 membuatnya -100
    const kasKecil = await buatPos(uji.db, {
      nama: 'Kas kecil',
      urutan: 2,
      saldoAwal: 100,
    })
    await sisipTransaksi(uji.db, {
      tanggal: HARI_INI,
      jenis: 'keluar',
      jumlah: 100,
      posId: kasKecil,
      kategoriId: listrik,
    })
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        { id: kasKecil, nama: 'Kas kecil', saldoAwal: 0, aktif: false },
        deps,
      ),
    ).rejects.toThrow(
      'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan',
    )

    const baris = await uji.db.select().from(kasPos)
    expect(baris.find((p) => p.id === bank)).toMatchObject({
      aktif: true,
      saldoAwal: 0,
    })
    expect(baris.find((p) => p.id === kasKecil)).toMatchObject({
      aktif: true,
      saldoAwal: 100,
    })
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
  })

  it('saldo awal pos nonaktif tidak boleh diubah hingga saldonya tidak nol', async () => {
    const lama = await buatPos(uji.db, {
      nama: 'Lama',
      urutan: 1,
      aktif: false,
    })
    await expect(
      simpanPosKas(
        uji.db,
        ADMIN,
        { id: lama, nama: 'Lama', saldoAwal: 700, aktif: false },
        deps,
      ),
    ).rejects.toThrow('Pos nonaktif harus bersaldo nol')
    const [tetap] = await uji.db
      .select()
      .from(kasPos)
      .where(eq(kasPos.id, lama))
    expect(tetap.saldoAwal).toBe(0)
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)

    // hanya tanggalnya yang berubah dan saldo tetap 0: boleh, dan tercatat di audit
    const hasil = await simpanPosKas(
      uji.db,
      ADMIN,
      {
        id: lama,
        nama: 'Lama',
        saldoAwal: 0,
        saldoAwalTanggal: '2026-12-01',
        aktif: false,
      },
      deps,
    )
    expect(hasil.pos).toMatchObject({
      aktif: false,
      saldoAwal: 0,
      saldoAwalTanggal: '2026-12-01',
    })
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(1)
  })

  it('mengganti nama pos nonaktif tetap boleh walau saldo awalnya tidak disentuh', async () => {
    const lama = await buatPos(uji.db, {
      nama: 'Lama',
      urutan: 1,
      aktif: false,
      saldoAwal: 300,
    })
    const hasil = await simpanPosKas(
      uji.db,
      BENDAHARA,
      { id: lama, nama: 'Lama (arsip)', saldoAwal: 300, aktif: false },
      deps,
    )
    expect(hasil.pos).toMatchObject({
      nama: 'Lama (arsip)',
      aktif: false,
      saldoAwal: 300,
    })
  })

  it('pos baru yang nonaktif harus bersaldo awal 0', async () => {
    await expect(
      simpanPosKas(
        uji.db,
        BENDAHARA,
        { nama: 'Arsip', saldoAwal: 700, aktif: false },
        deps,
      ),
    ).rejects.toThrow('Pos nonaktif harus bersaldo nol')
    // hanya Kas umum dari seed yang ada
    expect(await uji.db.select().from(kasPos)).toHaveLength(1)

    const hasil = await simpanPosKas(
      uji.db,
      BENDAHARA,
      { nama: 'Arsip', saldoAwal: 0, aktif: false },
      deps,
    )
    expect(hasil.pos).toMatchObject({
      nama: 'Arsip',
      aktif: false,
      saldoAwal: 0,
    })
  })

  it('bendahara yang mengubah saldo awal sekaligus menonaktifkan mendapat 403 sebelum pemeriksaan saldo', async () => {
    const bank = await buatPos(uji.db, { nama: 'Bank', urutan: 1 })
    await harapkan403(() =>
      simpanPosKas(
        uji.db,
        BENDAHARA,
        { id: bank, nama: 'Bank', saldoAwal: 500, aktif: false },
        deps,
      ),
    )
    const [tetap] = await uji.db
      .select()
      .from(kasPos)
      .where(eq(kasPos.id, bank))
    expect(tetap).toMatchObject({ aktif: true, saldoAwal: 0 })
    expect(await uji.db.select().from(auditKasPos)).toHaveLength(0)
  })

  it('pos nonaktif boleh diaktifkan kembali', async () => {
    const lama = await buatPos(uji.db, {
      nama: 'Lama',
      urutan: 1,
      aktif: false,
    })
    const hasil = await simpanPosKas(
      uji.db,
      BENDAHARA,
      { id: lama, nama: 'Lama', saldoAwal: 0, aktif: true },
      deps,
    )
    expect(hasil.pos.aktif).toBe(true)
  })
})

describe('simpanKategoriKas', () => {
  it('bendahara membuat kategori baru (kode kosong); nama dipangkas', async () => {
    const { kategori } = await simpanKategoriKas(
      uji.db,
      BENDAHARA,
      { nama: ' Zakat fitrah ', jenis: 'masuk', aktif: true },
      deps,
    )
    expect(kategori).toMatchObject({
      nama: 'Zakat fitrah',
      jenis: 'masuk',
      kode: null,
      aktif: true,
    })
    expect(segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('nama sama dengan jenis berbeda boleh; (nama, jenis) sama ditolak', async () => {
    await simpanKategoriKas(
      uji.db,
      ADMIN,
      { nama: 'Zakat', jenis: 'masuk', aktif: true },
      deps,
    )
    await simpanKategoriKas(
      uji.db,
      ADMIN,
      { nama: 'Zakat', jenis: 'keluar', aktif: true },
      deps,
    )
    segarkanTv.mockClear()
    await expect(
      simpanKategoriKas(
        uji.db,
        ADMIN,
        { nama: 'Zakat', jenis: 'masuk', aktif: true },
        deps,
      ),
    ).rejects.toThrow('Kategori sudah ada')
    await expect(
      simpanKategoriKas(
        uji.db,
        ADMIN,
        { nama: 'Donatur', jenis: 'masuk', aktif: true },
        deps,
      ),
    ).rejects.toThrow('Kategori sudah ada')
    expect(segarkanTv).not.toHaveBeenCalled()
  })

  it('mengubah nama dan aktif saja; jenis dan kode tetap', async () => {
    const infaq = await idKategori(uji.db, 'Infaq Jumat', 'masuk')
    const { kategori } = await simpanKategoriKas(
      uji.db,
      BENDAHARA,
      { id: infaq, nama: 'Infaq Jumat Pekanan', jenis: 'keluar', aktif: false },
      deps,
    )
    expect(kategori).toMatchObject({
      id: infaq,
      nama: 'Infaq Jumat Pekanan',
      jenis: 'masuk',
      kode: 'infaq-jumat',
      aktif: false,
    })
  })

  it('ganti nama menjadi nama yang sudah ada pada jenis yang sama ditolak', async () => {
    const donatur = await idKategori(uji.db, 'Donatur', 'masuk')
    await expect(
      simpanKategoriKas(
        uji.db,
        ADMIN,
        { id: donatur, nama: 'Kotak amal', jenis: 'masuk', aktif: true },
        deps,
      ),
    ).rejects.toThrow('Kategori sudah ada')
    // nama yang sama pada jenis lain tidak bentrok (Lain-lain ada di kedua jenis)
    const lainMasuk = await idKategori(uji.db, 'Lain-lain', 'masuk')
    await simpanKategoriKas(
      uji.db,
      ADMIN,
      { id: lainMasuk, nama: 'Kebersihan', jenis: 'masuk', aktif: true },
      deps,
    )
    // menyimpan tanpa mengganti nama tidak dianggap bentrok dengan dirinya sendiri
    await simpanKategoriKas(
      uji.db,
      ADMIN,
      { id: donatur, nama: 'Donatur', jenis: 'masuk', aktif: false },
      deps,
    )
  })

  it('id tidak ada: Kategori tidak ditemukan', async () => {
    await expect(
      simpanKategoriKas(
        uji.db,
        ADMIN,
        { id: 9999, nama: 'X', jenis: 'masuk', aktif: true },
        deps,
      ),
    ).rejects.toThrow('Kategori tidak ditemukan')
  })
})
