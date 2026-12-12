import { describe, expect, it, vi } from 'vitest'
import { DrizzleQueryError } from 'drizzle-orm/errors'
import { z } from 'zod'

vi.mock('#/lib/auth/sesi', () => ({ wajibPeran: vi.fn() }))

const { pesanGalat } = await import('#/app/admin/sesi-aksi')

describe('pesanGalat', () => {
  it('galat zod: pesan isu pertama', () => {
    const hasil = z
      .object({ nama: z.string({ error: 'Nama wajib diisi' }) })
      .safeParse({})
    expect(hasil.success).toBe(false)
    expect(pesanGalat(hasil.error, 'cadangan')).toBe('Nama wajib diisi')
  })

  it('respons 403 menjadi Dilarang', () => {
    expect(pesanGalat(new Response('x', { status: 403 }), 'cadangan')).toBe(
      'Dilarang',
    )
  })

  it('Error biasa dari kode kita: pesannya sendiri', () => {
    expect(pesanGalat(new Error('Transaksi tidak ditemukan'), 'cadangan')).toBe(
      'Transaksi tidak ditemukan',
    )
  })

  it('galat query Drizzle: hanya cadangan, tanpa SQL dan parameter, dan dicatat di server', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const galat = new DrizzleQueryError(
      'insert into "kas_transaksi" ("keterangan") values ($1)',
      ['Hamba Allah'],
      new Error('invalid byte sequence'),
    )
    const pesan = pesanGalat(galat, 'Gagal mencatat transaksi')
    expect(pesan).toBe('Gagal mencatat transaksi')
    expect(log).toHaveBeenCalledTimes(1)
    log.mockRestore()
  })

  it('nilai yang bukan Error: cadangan', () => {
    expect(pesanGalat('aneh', 'cadangan')).toBe('cadangan')
    expect(pesanGalat(new Error(''), 'cadangan')).toBe('cadangan')
  })
})
