import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ADMIN,
  BENDAHARA,
  EDITOR,
  NOW,
  buatDbKas,
  idKategori,
  sisipTransaksi,
} from './helper'
import type { DbKas } from './helper'

const keadaan = vi.hoisted(() => ({
  db: null as unknown,
  sesi: null as unknown,
}))

vi.mock('#/lib/db/client', () => ({
  get db() {
    return keadaan.db
  },
}))
vi.mock('#/lib/auth/sesi', () => ({
  ambilSesi: vi.fn(async () => keadaan.sesi),
}))

const { GET } = await import('#/app/admin/kas/ekspor/route')

const HEADER =
  'Tanggal,Jenis,Pos,Pos tujuan,Kategori,Jumlah,Keterangan,Dicatat oleh,Dicatat pada,Status,Dibatalkan oleh,Dibatalkan pada,Alasan batal'

let uji: DbKas

function sesiDari(p: {
  id: string
  nama: string
  peran: string[]
  nonaktifPada: Date | null
}) {
  return {
    user: {
      id: p.id,
      name: p.nama,
      peran: p.peran,
      nonaktifPada: p.nonaktifPada,
    },
  }
}

function minta(bulan?: string) {
  const url = new URL('http://localhost/admin/kas/ekspor')
  if (bulan !== undefined) url.searchParams.set('bulan', bulan)
  return GET(new Request(url))
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  uji = await buatDbKas()
  keadaan.db = uji.db
  const kotakAmal = await idKategori(uji.db, 'Kotak amal', 'masuk')
  await sisipTransaksi(uji.db, {
    tanggal: '2026-12-05',
    jenis: 'masuk',
    jumlah: 250_000,
    posId: uji.umumId,
    kategoriId: kotakAmal,
    keterangan: 'Kotak amal Jumat',
  })
})
afterEach(async () => {
  vi.useRealTimers()
  await uji.tutup()
})

describe('GET /admin/kas/ekspor', () => {
  it('tanpa sesi: 401 JSON, bukan CSV', async () => {
    keadaan.sesi = null
    const res = await minta('2026-12')
    expect(res.status).toBe(401)
    expect(res.headers.get('Content-Type')).toContain('application/json')
    expect(await res.json()).toEqual({ error: 'Harus masuk terlebih dahulu' })
  })

  it('pengguna nonaktif: 401', async () => {
    keadaan.sesi = sesiDari({ ...BENDAHARA, nonaktifPada: new Date(NOW) })
    const res = await minta('2026-12')
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Harus masuk terlebih dahulu' })
  })

  it('editor: 403 JSON, bukan CSV', async () => {
    keadaan.sesi = sesiDari(EDITOR)
    const res = await minta('2026-12')
    expect(res.status).toBe(403)
    expect(res.headers.get('Content-Type')).toContain('application/json')
    expect(await res.json()).toEqual({ error: 'Dilarang' })
  })

  it.each([
    ['tanpa parameter', undefined],
    ['kosong', ''],
    ['bulan 13', '2026-13'],
    ['format salah', '12-2026'],
  ])('bulan %s: 400', async (_nama, bulan) => {
    keadaan.sesi = sesiDari(BENDAHARA)
    const res = await minta(bulan)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Bulan tidak valid' })
  })

  it('bendahara: 200 dengan header, BOM, dan baris data', async () => {
    keadaan.sesi = sesiDari(BENDAHARA)
    const res = await minta('2026-12')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/csv; charset=utf-8')
    expect(res.headers.get('Content-Disposition')).toBe(
      'attachment; filename="kas-2026-12.csv"',
    )
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const byte = new Uint8Array(await res.arrayBuffer())
    expect(Array.from(byte.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf])
    const isi = new TextDecoder('utf-8', { ignoreBOM: true }).decode(byte)
    const baris = isi.replace(/^﻿/, '').split('\r\n')
    expect(baris[0]).toBe(HEADER)
    expect(baris[1]).toContain('2026-12-05')
    expect(baris[1]).toContain('250000')
    expect(baris[1]).toContain('Kotak amal Jumat')
  })

  it('admin: 200', async () => {
    keadaan.sesi = sesiDari(ADMIN)
    const res = await minta('2026-12')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Disposition')).toBe(
      'attachment; filename="kas-2026-12.csv"',
    )
  })
})
