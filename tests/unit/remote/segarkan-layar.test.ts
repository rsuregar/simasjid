import { eq } from 'drizzle-orm'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { buatDbUji } from '../db/helper'
import { tvPerangkat, tvPerintah } from '#/lib/db/schema'
import {
  catatAckTv,
  GalatRemoteError,
  TTL_PERINTAH_SISTEM_MS,
  type PenggunaRemote,
} from '#/lib/remote/aksi'
import { segarkanLayarTvMasjid } from '#/lib/remote/segarkan-layar'

const ADMIN: PenggunaRemote = {
  id: 'u-admin',
  name: 'Admin Masjid',
  peran: ['admin'],
  nonaktifPada: null,
}
const BENDAHARA: PenggunaRemote = { ...ADMIN, id: 'u-b', peran: ['bendahara'] }
const NONAKTIF: PenggunaRemote = {
  ...ADMIN,
  nonaktifPada: new Date('2026-01-01T00:00:00Z'),
}
const NOW = Date.parse('2026-12-16T02:00:00Z')

describe('segarkanLayarTvMasjid', () => {
  let db: Awaited<ReturnType<typeof buatDbUji>>['db']
  let tutup: () => Promise<void>

  beforeAll(async () => {
    const uji = await buatDbUji()
    db = uji.db
    tutup = uji.tutup
  })
  afterAll(async () => {
    await tutup()
  })
  beforeEach(async () => {
    await db.delete(tvPerintah)
    await db.delete(tvPerangkat)
  })

  async function buatTv(
    nama: string,
    opsi: { masjidId?: number; dicabut?: boolean } = {},
  ) {
    const [p] = await db
      .insert(tvPerangkat)
      .values({
        masjidId: opsi.masjidId ?? 1,
        nama,
        tokenHash: `hash-${nama}`,
        dibuatOleh: 'u-admin',
        dicabutPada: opsi.dicabut ? new Date(NOW) : null,
      })
      .returning()
    return p
  }

  function deps() {
    return {
      nowMs: NOW,
      segarkanTv: vi.fn(async () => {}),
      segarkanSinyal: vi.fn(async () => {}),
    }
  }
  const semuaPerintah = () => db.select().from(tvPerintah)

  it('admin: satu perintah per perangkat aktif milik masjidnya', async () => {
    const a = await buatTv('TV A')
    const b = await buatTv('TV B')
    const lain = await buatTv('TV Lain', { masjidId: 2 })
    const cabut = await buatTv('TV Cabut', { dicabut: true })
    const d = deps()

    const hasil = await segarkanLayarTvMasjid(db, ADMIN, d)

    expect(hasil.totalPerangkat).toBe(2)
    expect(hasil.dikirim).toBe(2)
    expect(hasil.sudahMenunggu).toBe(0)
    expect(hasil.perangkat.map((p) => p.nama).sort()).toEqual(['TV A', 'TV B'])
    const baris = await semuaPerintah()
    expect(baris).toHaveLength(2)
    expect(baris.map((r) => r.perangkatId).sort()).toEqual([a.id, b.id].sort())
    for (const r of baris) {
      expect(r.jenis).toBe('segarkan_snapshot')
      expect(r.status).toBe('menunggu')
      expect(r.dibuatOlehNama).toBe('Admin Masjid')
      expect(r.payload).toEqual({ sumber: 'admin-web' })
      expect(r.kadaluwarsaPada.getTime()).toBe(NOW + TTL_PERINTAH_SISTEM_MS)
    }
    const [aBaru] = await db
      .select()
      .from(tvPerangkat)
      .where(eq(tvPerangkat.id, a.id))
    expect(aBaru.versiPerintah).toBe(a.versiPerintah + 1)
    for (const id of [lain.id, cabut.id]) {
      const [x] = await db
        .select()
        .from(tvPerangkat)
        .where(eq(tvPerangkat.id, id))
      expect(x.versiPerintah).toBe(0)
    }
    expect(d.segarkanTv).toHaveBeenCalledWith(1)
    expect(d.segarkanSinyal).toHaveBeenCalledTimes(2)
  })

  it('panggilan kedua saat masih menunggu → sudah_menunggu tanpa baris baru', async () => {
    await buatTv('TV A')
    await segarkanLayarTvMasjid(db, ADMIN, deps())
    const hasil = await segarkanLayarTvMasjid(db, ADMIN, deps())
    expect(hasil.dikirim).toBe(0)
    expect(hasil.sudahMenunggu).toBe(1)
    expect(hasil.perangkat[0].status).toBe('sudah_menunggu')
    expect(await semuaPerintah()).toHaveLength(1)
  })

  it('setelah dieksekusi → baris baru dibuat', async () => {
    await buatTv('TV A')
    await segarkanLayarTvMasjid(db, ADMIN, deps())
    await db.update(tvPerintah).set({ status: 'dieksekusi' })
    const hasil = await segarkanLayarTvMasjid(db, ADMIN, deps())
    expect(hasil.dikirim).toBe(1)
    expect(await semuaPerintah()).toHaveLength(2)
  })

  it('perintah kedaluwarsa tidak dihitung menunggu', async () => {
    await buatTv('TV A')
    await segarkanLayarTvMasjid(db, ADMIN, deps())
    const hasil = await segarkanLayarTvMasjid(db, ADMIN, {
      ...deps(),
      nowMs: NOW + TTL_PERINTAH_SISTEM_MS + 1000,
    })
    expect(hasil.dikirim).toBe(1)
  })

  it('tanpa perangkat → total 0 dan purge tetap dipanggil', async () => {
    const d = deps()
    const hasil = await segarkanLayarTvMasjid(db, ADMIN, d)
    expect(hasil.totalPerangkat).toBe(0)
    expect(hasil.dikirim).toBe(0)
    expect(d.segarkanTv).toHaveBeenCalledTimes(1)
  })

  it('bendahara, anonim, dan nonaktif ditolak', async () => {
    await buatTv('TV A')
    for (const [p, status] of [
      [BENDAHARA, 403],
      [null, 401],
      [NONAKTIF, 403],
    ] as const) {
      const err = await segarkanLayarTvMasjid(db, p, deps()).catch((e) => e)
      expect(err).toBeInstanceOf(GalatRemoteError)
      expect(err.status).toBe(status)
    }
    expect(await semuaPerintah()).toHaveLength(0)
  })

  it('setelah ack TV (dieksekusi), perintah baru boleh dikirim', async () => {
    const a = await buatTv('TV A')
    await segarkanLayarTvMasjid(db, ADMIN, deps())
    const [r] = await semuaPerintah()
    await catatAckTv(
      db,
      a.id,
      {},
      { perintahId: r.id, status: 'dieksekusi' },
      {
        nowMs: NOW,
      },
    )
    expect((await segarkanLayarTvMasjid(db, ADMIN, deps())).dikirim).toBe(1)
    expect(await semuaPerintah()).toHaveLength(2)
  })
})
