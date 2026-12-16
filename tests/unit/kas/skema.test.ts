import { describe, expect, it } from 'vitest'
import {
  JUMLAH_MAKS,
  SkemaBatalkanTransaksi,
  SkemaCatatTransaksi,
  SkemaKategoriKas,
  SkemaPosKas,
} from '#/lib/kas/skema'

const ID = '3f2b8c1e-9d4a-4b6e-8a1f-2c7d5e9f0a11'
const masuk = {
  id: ID,
  tanggal: '2026-12-11',
  jenis: 'masuk' as const,
  jumlah: 1000,
  posId: 1,
  kategoriId: 2,
}

describe('SkemaCatatTransaksi', () => {
  it('menerima masuk valid dan menormalkan opsional ke null', () => {
    const r = SkemaCatatTransaksi.parse(masuk)
    expect(r.posTujuanId).toBeNull()
    expect(r.keterangan).toBeNull()
  })
  it('menolak uuid, tanggal, dan jumlah tidak valid', () => {
    expect(SkemaCatatTransaksi.safeParse({ ...masuk, id: 'x' }).success).toBe(
      false,
    )
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, tanggal: '2026-02-30' })
        .success,
    ).toBe(false)
    for (const jumlah of [0, -1, 1.5, JUMLAH_MAKS + 1]) {
      expect(SkemaCatatTransaksi.safeParse({ ...masuk, jumlah }).success).toBe(
        false,
      )
    }
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, jumlah: JUMLAH_MAKS }).success,
    ).toBe(true)
  })
  it('menolak tanggal sebelum tahun 2000 (salah ketik tahun) dengan pesan jelas', () => {
    for (const tanggal of ['0202-12-01', '0000-01-01', '1999-12-31']) {
      const r = SkemaCatatTransaksi.safeParse({ ...masuk, tanggal })
      expect(r.success, tanggal).toBe(false)
      if (!r.success) {
        expect(r.error.issues.map((i) => i.message)).toEqual([
          'Tanggal tidak boleh sebelum tahun 2000',
        ])
      }
    }
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, tanggal: '2000-01-01' })
        .success,
    ).toBe(true)
    const rusak = SkemaCatatTransaksi.safeParse({
      ...masuk,
      tanggal: '2026-02-30',
    })
    expect(rusak.success).toBe(false)
    if (!rusak.success) {
      expect(rusak.error.issues.map((i) => i.message)).toEqual([
        'Tanggal harus berformat YYYY-MM-DD yang valid',
      ])
    }
  })
  it('id opsional memberi pesan yang menyebut bidangnya', () => {
    const kategori = SkemaCatatTransaksi.safeParse({ ...masuk, kategoriId: 0 })
    expect(kategori.success).toBe(false)
    if (!kategori.success) {
      expect(kategori.error.issues.map((i) => i.message)).toContain(
        'Kategori tidak valid',
      )
    }
    const tujuan = SkemaCatatTransaksi.safeParse({
      ...masuk,
      posTujuanId: 'x' as unknown as number,
    })
    expect(tujuan.success).toBe(false)
    if (!tujuan.success) {
      expect(tujuan.error.issues.map((i) => i.message)).toContain(
        'Pos tujuan tidak valid',
      )
    }
  })
  it('keterangan maksimal 200 karakter', () => {
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, keterangan: 'a'.repeat(201) })
        .success,
    ).toBe(false)
  })
  it('masuk/keluar butuh kategori dan tanpa pos tujuan', () => {
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, kategoriId: null }).success,
    ).toBe(false)
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, posTujuanId: 2 }).success,
    ).toBe(false)
    expect(
      SkemaCatatTransaksi.safeParse({ ...masuk, jenis: 'keluar' }).success,
    ).toBe(true)
  })
  it('pindah butuh pos tujuan berbeda dan tanpa kategori', () => {
    const pindah = {
      ...masuk,
      jenis: 'pindah' as const,
      kategoriId: null,
      posTujuanId: 2,
    }
    expect(SkemaCatatTransaksi.safeParse(pindah).success).toBe(true)
    expect(
      SkemaCatatTransaksi.safeParse({ ...pindah, posTujuanId: null }).success,
    ).toBe(false)
    expect(
      SkemaCatatTransaksi.safeParse({ ...pindah, posTujuanId: 1 }).success,
    ).toBe(false)
    expect(
      SkemaCatatTransaksi.safeParse({ ...pindah, kategoriId: 3 }).success,
    ).toBe(false)
  })
})

describe('skema kas lain', () => {
  it('SkemaBatalkanTransaksi', () => {
    expect(
      SkemaBatalkanTransaksi.parse({ id: ID, alasan: '  salah  ' }).alasan,
    ).toBe('salah')
    const r = SkemaBatalkanTransaksi.safeParse({ id: ID, alasan: ' ab ' })
    expect(r.success).toBe(false)
    if (!r.success)
      expect(r.error.issues[0].message).toBe(
        'Alasan wajib diisi (minimal 3 karakter)',
      )
    expect(
      SkemaBatalkanTransaksi.safeParse({ id: 'x', alasan: 'salah' }).success,
    ).toBe(false)
    expect(
      SkemaBatalkanTransaksi.safeParse({ id: ID, alasan: 'a'.repeat(201) })
        .success,
    ).toBe(false)
  })
  it('SkemaPosKas', () => {
    const ok = {
      nama: ' Kas umum ',
      saldoAwal: 0,
      saldoAwalTanggal: null,
      aktif: true,
    }
    expect(SkemaPosKas.parse(ok).nama).toBe('Kas umum')
    expect(SkemaPosKas.safeParse({ ...ok, nama: '  ' }).success).toBe(false)
    expect(SkemaPosKas.safeParse({ ...ok, nama: 'a'.repeat(61) }).success).toBe(
      false,
    )
    expect(SkemaPosKas.safeParse({ ...ok, saldoAwal: -1 }).success).toBe(false)
    expect(
      SkemaPosKas.safeParse({ ...ok, saldoAwalTanggal: '2026-13-01' }).success,
    ).toBe(false)
    expect(
      SkemaPosKas.parse({ ...ok, saldoAwalTanggal: '2026-01-01' })
        .saldoAwalTanggal,
    ).toBe('2026-01-01')
    const lama = SkemaPosKas.safeParse({
      ...ok,
      saldoAwalTanggal: '0202-01-01',
    })
    expect(lama.success).toBe(false)
    if (!lama.success) {
      expect(lama.error.issues[0].message).toBe(
        'Tanggal saldo awal tidak boleh sebelum tahun 2000',
      )
    }
    const tanpaAktif = SkemaPosKas.safeParse({
      nama: 'Kas',
      saldoAwal: 0,
      saldoAwalTanggal: null,
    })
    expect(tanpaAktif.success).toBe(false)
    if (!tanpaAktif.success) {
      expect(tanpaAktif.error.issues[0].message).toBe(
        'Status aktif tidak valid',
      )
    }
  })
  it('SkemaKategoriKas', () => {
    const ok = { nama: 'Donatur', jenis: 'masuk' as const, aktif: true }
    expect(SkemaKategoriKas.safeParse(ok).success).toBe(true)
    expect(SkemaKategoriKas.safeParse({ ...ok, jenis: 'pindah' }).success).toBe(
      false,
    )
    expect(SkemaKategoriKas.safeParse({ ...ok, nama: '' }).success).toBe(false)
  })
})
