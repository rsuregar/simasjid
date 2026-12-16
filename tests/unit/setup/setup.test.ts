import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PgDialect } from 'drizzle-orm/pg-core'
import type { SQL } from 'drizzle-orm'
import { count } from 'drizzle-orm'
import { buatDbUji } from '../db/helper'
import { jadwalSalat, masjid } from '#/lib/db/schema'
import { user } from '#/lib/db/auth-schema'
import { selesaikanSetup, sudahSetup } from '#/lib/setup/setup'
import type { InputSetup } from '#/lib/setup/setup'
import { EquranGagal } from '#/lib/equran/client'

const NOW = Date.parse('2026-12-11T05:00:00Z')
const input: InputSetup = {
  nama: 'Budi',
  email: ' Budi@Contoh.ID ',
  kataSandi: 'sandi-panjang-1',
  namaMasjid: 'Al Akhyar',
  alamat: 'Jl. Merdeka 1',
  provinsi: 'Sulawesi Selatan',
  kabkota: 'Kota Makassar',
  lat: -5.14,
  lng: 119.41,
  zonaWaktu: 'Asia/Makassar',
}
const equranMati = {
  ambilJadwalBulan: () => Promise.reject(new EquranGagal('jaringan', 'mati')),
  ambilImsakiyah: () => Promise.reject(new EquranGagal('jaringan', 'mati')),
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
})
afterEach(() => uji.tutup())

const jumlahUser = async () =>
  (await uji.db.select({ n: count() }).from(user))[0].n

describe('selesaikanSetup', () => {
  it('membuat admin dan masjid; sudahSetup menjadi true', async () => {
    expect(await sudahSetup(uji.db)).toBe(false)
    const r = await selesaikanSetup(uji.db, input, equranMati, NOW)
    expect(r).toEqual({ ok: true })
    expect(await sudahSetup(uji.db)).toBe(true)
    const [u] = await uji.db.select().from(user)
    expect(u.peran).toEqual(['owner', 'admin'])
    expect(u.email).toBe('budi@contoh.id')
    const [m] = await uji.db.select().from(masjid)
    expect(m.nama).toBe('Al Akhyar')
  })

  it('dua setup bersamaan → tepat satu admin', async () => {
    const hasil = await Promise.all([
      selesaikanSetup(uji.db, input, equranMati, NOW),
      selesaikanSetup(
        uji.db,
        { ...input, email: 'lain@contoh.id' },
        equranMati,
        NOW,
      ),
    ])
    expect(hasil.filter((h) => h.ok)).toHaveLength(1)
    expect(hasil.filter((h) => !h.ok)).toEqual([
      { ok: false, alasan: 'sudah-setup' },
    ])
    expect(await jumlahUser()).toBe(1)
  })

  it('transaksi dibuka dengan pg_advisory_xact_lock(4242) sebelum cek user', async () => {
    const dialek = new PgDialect()
    const urutan: string[] = []
    const asli = uji.db.transaction.bind(uji.db)
    vi.spyOn(uji.db, 'transaction').mockImplementation((fn, cfg) =>
      asli(async (tx) => {
        const exec = tx.execute.bind(tx) as (q: never) => unknown
        const sel = tx.select.bind(tx) as (...a: never[]) => unknown
        const t = tx as unknown as Record<string, unknown>
        t.execute = (q: SQL) => {
          urutan.push(dialek.sqlToQuery(q).sql)
          return exec(q as never)
        }
        t.select = (...a: never[]) => {
          urutan.push('select')
          return sel(...a)
        }
        return fn(tx)
      }, cfg),
    )
    await selesaikanSetup(uji.db, input, equranMati, NOW)
    expect(urutan[0]).toBe('select pg_advisory_xact_lock(4242)')
    expect(urutan[1]).toBe('select')
  })

  it('setup tetap selesai bila equran gagal: jadwal dari hitungan lokal', async () => {
    const r = await selesaikanSetup(uji.db, input, equranMati, NOW)
    expect(r.ok).toBe(true)
    const baris = await uji.db.select().from(jadwalSalat)
    expect(baris.length).toBeGreaterThan(0)
    expect(baris.every((b) => b.sumber === 'hitung')).toBe(true)
  })

  it('sinkron yang melempar tidak menggagalkan setup', async () => {
    const lempar = {
      ambilJadwalBulan: () => {
        throw new Error('meledak')
      },
      ambilImsakiyah: () => {
        throw new Error('meledak')
      },
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const r = await selesaikanSetup(uji.db, input, lempar, NOW)
    expect(r.ok).toBe(true)
    spy.mockRestore()
  })

  it('kata sandi pendek ditolak dan tidak meninggalkan apa pun', async () => {
    await expect(
      selesaikanSetup(uji.db, { ...input, kataSandi: 'pendek' }, equranMati),
    ).rejects.toThrow('Kata sandi minimal 10 karakter')
    expect(await jumlahUser()).toBe(0)
    expect(await uji.db.select().from(masjid)).toHaveLength(0)
  })

  it('user sudah ada → sudah-setup dan masjid tidak dibuat', async () => {
    await uji.db.insert(user).values({
      id: 'x',
      name: 'x',
      email: 'budi@contoh.id',
      emailVerified: true,
      peran: [],
    })
    const r = await selesaikanSetup(uji.db, input, equranMati, NOW)
    expect(r).toEqual({ ok: false, alasan: 'sudah-setup' })
    expect(await uji.db.select().from(masjid)).toHaveLength(0)
  })

  it('memperbarui masjid sisa setup yang separuh jalan', async () => {
    await uji.db.insert(masjid).values({
      nama: 'Lama',
      alamat: 'x',
      lat: 0,
      lng: 0,
      zonaWaktu: 'Asia/Jakarta',
    })
    expect((await selesaikanSetup(uji.db, input, equranMati, NOW)).ok).toBe(
      true,
    )
    const baris = await uji.db.select().from(masjid)
    expect(baris).toHaveLength(1)
    expect(baris[0].nama).toBe('Al Akhyar')
  })

  it.each([
    ['email', { email: 'bukan-email' }],
    ['koordinat', { lat: 91 }],
    ['zona', { zonaWaktu: 'Asia/Tokyo' }],
    ['nama masjid', { namaMasjid: '  ' }],
  ])('input tidak valid (%s) ditolak', async (_n, patch) => {
    await expect(
      selesaikanSetup(uji.db, { ...input, ...patch } as never, equranMati),
    ).rejects.toThrow()
    expect(await jumlahUser()).toBe(0)
  })
})
