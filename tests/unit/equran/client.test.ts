import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  EquranGagal,
  ambilImsakiyah,
  ambilJadwalBulan,
  ambilKabkota,
  ambilProvinsi,
} from '../../../src/lib/equran/client'

const fixture = (nama: string) =>
  readFileSync(
    new URL(`../../fixtures/equran/${nama}.json`, import.meta.url),
    'utf8',
  )

const jawab = (body: string, status = 200) =>
  vi.fn().mockResolvedValue(new Response(body, { status }))

afterEach(() => vi.unstubAllGlobals())

describe('ambilJadwalBulan', () => {
  it('memetakan jadwal ke JadwalHari', async () => {
    const fetchMock = jawab(fixture('shalat-makassar-2026-12'))
    vi.stubGlobal('fetch', fetchMock)
    const hasil = await ambilJadwalBulan(
      'Sulawesi Selatan',
      'Kota Makassar',
      12,
      2026,
    )
    expect(hasil).toHaveLength(31)
    const hari = hasil.find((h) => h.tanggal === '2026-12-11')
    expect(hari).toMatchObject({ sumber: 'kemenag' })
    for (const k of [
      'imsak',
      'subuh',
      'terbit',
      'dhuha',
      'dzuhur',
      'ashar',
      'maghrib',
      'isya',
    ]) {
      expect(hari).toHaveProperty(k, expect.stringMatching(/^\d{2}:\d{2}$/))
    }
    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.pathname).toBe('/api/v2/shalat')
    expect(url.searchParams.get('kabkota')).toBe('Kota Makassar')
    expect(url.searchParams.get('bulan')).toBe('12')
  })

  it('code bukan 200 → EquranGagal format', async () => {
    const body = JSON.parse(fixture('shalat-makassar-2026-12'))
    body.code = 500
    vi.stubGlobal('fetch', jawab(JSON.stringify(body)))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'format',
    })
  })

  it('jadwal kosong → EquranGagal wilayah', async () => {
    const body = JSON.parse(fixture('shalat-makassar-2026-12'))
    body.data.jadwal = []
    vi.stubGlobal('fetch', jawab(JSON.stringify(body)))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'wilayah',
    })
  })

  it('jam tidak valid → EquranGagal format', async () => {
    const body = JSON.parse(fixture('shalat-makassar-2026-12'))
    body.data.jadwal[0].subuh = '4:18'
    vi.stubGlobal('fetch', jawab(JSON.stringify(body)))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'format',
    })
  })

  it('fetch reject → EquranGagal jaringan', async () => {
    const err = new TypeError('gagal')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(err))
    const e = await ambilJadwalBulan('a', 'b', 12, 2026).catch((x) => x)
    expect(e).toBeInstanceOf(EquranGagal)
    expect(e.alasan).toBe('jaringan')
    expect(e.cause).toBe(err)
  })

  it('HTTP non-OK → jaringan', async () => {
    vi.stubGlobal('fetch', jawab('x', 503))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'jaringan',
    })
  })

  it('200 tapi bulan lain (equran jatuh ke bulan berjalan) → format', async () => {
    const body = JSON.parse(fixture('shalat-makassar-2026-12'))
    body.data.bulan = 11
    vi.stubGlobal('fetch', jawab(JSON.stringify(body)))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'format',
    })
  })

  it('tanggal di luar bulan yang diminta → format', async () => {
    const body = JSON.parse(fixture('shalat-makassar-2026-12'))
    body.data.jadwal[3].tanggal_lengkap = '2026-11-04'
    vi.stubGlobal('fetch', jawab(JSON.stringify(body)))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'format',
    })
  })

  it('HTTP 404 (kab/kota salah eja) → wilayah', async () => {
    vi.stubGlobal('fetch', jawab('{"code":404,"data":null}', 404))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'wilayah',
    })
  })

  it('body bukan JSON → format; koneksi putus saat membaca body → jaringan', async () => {
    vi.stubGlobal('fetch', jawab('<html>'))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'format',
    })
    const putus = {
      ok: true,
      status: 200,
      json: () => Promise.reject(new DOMException('t', 'TimeoutError')),
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(putus))
    await expect(ambilJadwalBulan('a', 'b', 12, 2026)).rejects.toMatchObject({
      alasan: 'jaringan',
    })
  })

  it('memakai GET dan sinyal timeout', async () => {
    const f = jawab(fixture('shalat-makassar-2026-12'))
    vi.stubGlobal('fetch', f)
    await ambilJadwalBulan('Sulawesi Selatan', 'Kota Makassar', 12, 2026)
    expect(f.mock.calls[0][1]).toMatchObject({
      method: 'GET',
      signal: expect.any(AbortSignal),
    })
  })
})

describe('daftar wilayah', () => {
  it('ambilProvinsi dan ambilKabkota', async () => {
    vi.stubGlobal('fetch', jawab(fixture('provinsi')))
    expect(await ambilProvinsi()).toContain('Sulawesi Selatan')
    const f = jawab(fixture('kabkota-sulsel'))
    vi.stubGlobal('fetch', f)
    expect(await ambilKabkota('Sulawesi Selatan')).toContain('Kota Makassar')
    expect(new URL(f.mock.calls[0][0]).searchParams.get('provinsi')).toBe(
      'Sulawesi Selatan',
    )
  })
})

describe('ambilImsakiyah', () => {
  it('memetakan respons', async () => {
    vi.stubGlobal('fetch', jawab(fixture('imsakiyah-makassar')))
    const r = await ambilImsakiyah('Sulawesi Selatan', 'Kota Makassar')
    expect(r).toEqual({
      tahunHijriah: 1448,
      mulai: '2027-02-08',
      selesai: '2027-03-09',
      perkiraan: true,
    })
  })

  it('imsakiyah 404 → null', async () => {
    vi.stubGlobal('fetch', jawab('{"code":404}', 404))
    expect(await ambilImsakiyah('a', 'b')).toBeNull()
  })
})
