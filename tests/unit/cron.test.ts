import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buatDbUji } from './db/helper'
import { simpanMasjid } from '#/lib/masjid/repo'
import { tanganiCronHarian } from '#/lib/cron/harian'
import { EquranGagal } from '#/lib/equran/client'

const NOW = Date.parse('2026-12-11T05:00:00Z')
const equranMati = {
  ambilJadwalBulan: () => Promise.reject(new EquranGagal('jaringan', 'mati')),
  ambilImsakiyah: () => Promise.reject(new EquranGagal('jaringan', 'mati')),
}
const req = (auth?: string) =>
  new Request('http://x/api/cron/harian', {
    headers: auth ? { authorization: auth } : {},
  })

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await simpanMasjid(uji.db, {
    nama: 'A',
    alamat: 'B',
    lat: -5,
    lng: 119,
    zonaWaktu: 'Asia/Makassar',
  })
})
afterEach(() => uji.tutup())

const jalan = (auth: string | undefined, secret: string | undefined) =>
  tanganiCronHarian(uji.db, req(auth), secret, NOW, equranMati)

describe('cron harian', () => {
  it('tanpa bearer → 401', async () => {
    expect((await jalan(undefined, 's3cret')).status).toBe(401)
  })
  it('bearer salah → 401', async () => {
    expect((await jalan('Bearer salah', 's3cret')).status).toBe(401)
  })
  it('CRON_SECRET kosong atau tak diatur → selalu 401', async () => {
    expect((await jalan('Bearer ', '')).status).toBe(401)
    expect((await jalan('Bearer undefined', undefined)).status).toBe(401)
    expect((await jalan('', '')).status).toBe(401)
  })
  it('bearer benar → 200 + ringkasan', async () => {
    const r = await jalan('Bearer s3cret', 's3cret')
    expect(r.status).toBe(200)
    const j = await r.json()
    expect(j.ok).toBe(true)
    expect(j.hasil.bulan).toHaveLength(2)
  })
  it('masjid belum diatur → 500 tanpa membocorkan galat', async () => {
    const kosong = await buatDbUji()
    const r = await tanganiCronHarian(
      kosong.db,
      req('Bearer s'),
      's',
      NOW,
      equranMati,
    )
    expect(r.status).toBe(500)
    expect(await r.json()).toEqual({ ok: false })
    await kosong.tutup()
  })
})
