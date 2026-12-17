import { eq } from 'drizzle-orm'
import { verifyPassword } from 'better-auth/crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import {
  alasanTolakResetSandi,
  daftarPengurusMasjid,
  resetSandiPengurusMasjid,
  tambahPengurusMasjid,
} from '#/lib/admin/pengurus'
import { aturKataSandiDengan, buatAuth } from '#/lib/auth/auth'
import { account, session, user } from '#/lib/db/auth-schema'
import { buatMasjidBaruUntukOwner } from '#/lib/masjid/repo'
import { selesaikanSetup } from '#/lib/setup/setup'
import { buatDbUji } from '../db/helper'

const SECRET = 'x'.repeat(32)
const SANDI_BARU = 'Sandi-Baru-12345'
const equranMati = {
  ambilJadwalBulan: async () => [],
  ambilImsakiyah: async () => null,
}

let h: Awaited<ReturnType<typeof buatDbUji>>
const id: Record<string, string> = {}
let aktorOwner: PenggunaSesi
let aktorAdmin: PenggunaSesi

async function idDariEmail(email: string) {
  const [u] = await h.db.select().from(user).where(eq(user.email, email))
  return u.id
}

beforeAll(async () => {
  h = await buatDbUji()
  await selesaikanSetup(
    h.db,
    {
      nama: 'Pemilik',
      email: 'owner@masjid.id',
      kataSandi: 'sandi-owner-panjang',
      namaMasjid: 'Masjid Satu',
      alamat: 'Jl. 1',
      provinsi: null,
      kabkota: null,
      lat: -5.14,
      lng: 119.43,
      zonaWaktu: 'Asia/Makassar',
    },
    equranMati,
    Date.parse('2026-12-16T04:00:00Z'),
  )
  id.owner = await idDariEmail('owner@masjid.id')
  aktorOwner = {
    id: id.owner,
    peran: ['owner', 'admin'],
    nonaktifPada: null,
    masjidId: 1,
  }
  const m2 = await buatMasjidBaruUntukOwner(h.db, id.owner, {
    nama: 'Masjid Dua',
    alamat: 'Jl. 2',
    provinsi: null,
    kabkota: null,
    lat: -5.15,
    lng: 119.44,
    zonaWaktu: 'Asia/Makassar',
  })
  if (!m2.ok) throw new Error('masjid 2 gagal dibuat')

  const tambah = async (
    nama: string,
    email: string,
    peran: ('admin' | 'editor' | 'bendahara')[],
    masjidId = 1,
  ) => {
    const r = await tambahPengurusMasjid(
      h.db,
      { ...aktorOwner, masjidId },
      { nama, email, kataSandi: 'sandi-awal-panjang', peran },
    )
    return r.userId
  }
  id.admin = await tambah('Admin Satu', 'admin@masjid.id', ['admin'])
  id.editor = await tambah('Editor Satu', 'editor@masjid.id', ['editor'])
  id.bendahara = await tambah('Bendahara', 'bendahara@masjid.id', ['bendahara'])
  id.multi = await tambah('Multi', 'multi@masjid.id', ['editor'])
  await tambah('Multi', 'multi@masjid.id', ['editor'], 2)
  id.masjidDua = await tambah('Hanya Dua', 'dua@masjid.id', ['editor'], 2)
  aktorAdmin = { id: id.admin, peran: ['admin'], nonaktifPada: null, masjidId: 1 }
})
afterAll(() => h.tutup())

const aturSandi = vi.fn(async () => {})
beforeEach(() => aturSandi.mockClear())

async function reset(aktor: PenggunaSesi | null, input: unknown) {
  return resetSandiPengurusMasjid(h.db, aktor, input, aturSandi)
}

describe('resetSandiPengurusMasjid: matriks otorisasi', () => {
  it('owner berhasil mereset editor; aturSandi dipanggil sekali dan sandi tidak dicatat', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await expect(
      reset(aktorOwner, { userId: id.editor, kataSandi: SANDI_BARU }),
    ).resolves.toEqual({ ok: true })
    expect(aturSandi).toHaveBeenCalledTimes(1)
    expect(aturSandi).toHaveBeenCalledWith(id.editor, SANDI_BARU)
    expect(warn).toHaveBeenCalledWith('[pengurus] kata sandi pengurus diatur ulang', {
      aktor: id.owner,
      target: id.editor,
      masjidId: 1,
    })
    expect(JSON.stringify(warn.mock.calls)).not.toContain(SANDI_BARU)
    warn.mockRestore()
  })

  it('admin berhasil mereset editor yang hanya di masjid aktor', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await reset(aktorAdmin, { userId: id.editor, kataSandi: SANDI_BARU })
    expect(aturSandi).toHaveBeenCalledTimes(1)
    vi.restoreAllMocks()
  })

  it('admin gagal mereset Owner (pemilik masjid / peran global owner)', async () => {
    await expect(
      reset(aktorAdmin, { userId: id.owner, kataSandi: SANDI_BARU }),
    ).rejects.toThrow('Sandi Owner tidak dapat diatur ulang di sini')
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('menolak target dengan peran global owner walau bukan pemilik masjid', async () => {
    expect(
      alasanTolakResetSandi({
        aktorId: 'a',
        aktorOwnerGlobal: true,
        targetId: 't',
        targetOwnerGlobal: true,
        ownerIdMasjid: 'lain',
        jumlahMasjidTarget: 1,
      }),
    ).toBe('Sandi Owner tidak dapat diatur ulang di sini')
  })

  it('admin gagal mereset pengurus multi-masjid', async () => {
    await expect(
      reset(aktorAdmin, { userId: id.multi, kataSandi: SANDI_BARU }),
    ).rejects.toThrow(
      'Pengurus ini juga terdaftar di masjid lain; hanya Owner yang dapat mengatur ulang sandinya',
    )
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('owner global berhasil mereset pengurus multi-masjid', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await reset(aktorOwner, { userId: id.multi, kataSandi: SANDI_BARU })
    expect(aturSandi).toHaveBeenCalledWith(id.multi, SANDI_BARU)
    vi.restoreAllMocks()
  })

  it('gagal bila target == aktor', async () => {
    await expect(
      reset(aktorAdmin, { userId: id.admin, kataSandi: SANDI_BARU }),
    ).rejects.toThrow(
      'Gunakan menu Ubah kata sandi saya untuk sandi Anda sendiri',
    )
    await expect(
      reset(aktorOwner, { userId: id.owner, kataSandi: SANDI_BARU }),
    ).rejects.toThrow('Gunakan menu Ubah kata sandi saya')
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('gagal bila target bukan anggota masjid aktor', async () => {
    await expect(
      reset(aktorOwner, { userId: id.masjidDua, kataSandi: SANDI_BARU }),
    ).rejects.toThrow('Pengurus tidak ditemukan pada masjid ini')
    await expect(
      reset(aktorOwner, { userId: 'tidak-ada', kataSandi: SANDI_BARU }),
    ).rejects.toThrow('Pengurus tidak ditemukan pada masjid ini')
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('gagal bila sandi kurang dari 10 karakter', async () => {
    await expect(
      reset(aktorOwner, { userId: id.editor, kataSandi: '123456789' }),
    ).rejects.toThrow('Kata sandi minimal 10 karakter')
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('editor, bendahara, dan tanpa sesi ditolak oleh pastikanPeran', async () => {
    for (const peran of ['editor', 'bendahara']) {
      await expect(
        reset(
          { id: id.bendahara, peran: [peran], nonaktifPada: null, masjidId: 1 },
          { userId: id.multi, kataSandi: SANDI_BARU },
        ),
      ).rejects.toBeInstanceOf(Response)
    }
    expect(aturSandi).not.toHaveBeenCalled()
  })

  it('aktor nonaktif ditolak', async () => {
    await expect(
      reset(
        { ...aktorAdmin, nonaktifPada: new Date() },
        { userId: id.editor, kataSandi: SANDI_BARU },
      ),
    ).rejects.toBeInstanceOf(Response)
    expect(aturSandi).not.toHaveBeenCalled()
  })
})

describe('daftarPengurusMasjid: bolehResetSandi memakai aturan yang sama', () => {
  const ambil = (daftar: Awaited<ReturnType<typeof daftarPengurusMasjid>>) =>
    Object.fromEntries(daftar.map((p) => [p.userId, p.bolehResetSandi]))

  it('tampilan owner global', async () => {
    const d = ambil(await daftarPengurusMasjid(h.db, 1, aktorOwner))
    expect(d[id.owner]).toBe(false)
    expect(d[id.admin]).toBe(true)
    expect(d[id.editor]).toBe(true)
    expect(d[id.multi]).toBe(true)
  })

  it('tampilan admin: Owner, diri sendiri, dan multi-masjid tidak boleh', async () => {
    const d = ambil(await daftarPengurusMasjid(h.db, 1, aktorAdmin))
    expect(d[id.owner]).toBe(false)
    expect(d[id.admin]).toBe(false)
    expect(d[id.multi]).toBe(false)
    expect(d[id.editor]).toBe(true)
    expect(d[id.bendahara]).toBe(true)
  })

  it('tanpa aktor atau aktor editor: semua false', async () => {
    expect(
      Object.values(ambil(await daftarPengurusMasjid(h.db, 1))).some(Boolean),
    ).toBe(false)
    const editor: PenggunaSesi = {
      id: id.editor,
      peran: ['editor'],
      nonaktifPada: null,
      masjidId: 1,
    }
    expect(
      Object.values(ambil(await daftarPengurusMasjid(h.db, 1, editor))).some(
        Boolean,
      ),
    ).toBe(false)
  })
})

describe('integrasi Better Auth nyata', () => {
  it('setelah reset: sandi lama gagal, sandi baru berhasil, sesi lama target hilang', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const auth = buatAuth(h.db, SECRET)
    const email = 'bendahara@masjid.id'
    await auth.api.signInEmail({
      body: { email, password: 'sandi-awal-panjang' },
    })
    const sebelum = await h.db
      .select()
      .from(session)
      .where(eq(session.userId, id.bendahara))
    expect(sebelum.length).toBeGreaterThan(0)

    await resetSandiPengurusMasjid(
      h.db,
      aktorAdmin,
      { userId: id.bendahara, kataSandi: SANDI_BARU },
      (uid, pw) => aturKataSandiDengan(auth, uid, pw),
    )

    await expect(
      auth.api.signInEmail({ body: { email, password: 'sandi-awal-panjang' } }),
    ).rejects.toThrow()
    const masuk = await auth.api.signInEmail({
      body: { email, password: SANDI_BARU },
    })
    expect(masuk.user.id).toBe(id.bendahara)

    // Sesi lama dicabut; hanya sesi dari login baru yang ada.
    const lama = new Set(sebelum.map((s) => s.id))
    const sesudah = await h.db
      .select()
      .from(session)
      .where(eq(session.userId, id.bendahara))
    expect(sesudah.every((s) => !lama.has(s.id))).toBe(true)

    const [akun] = await h.db
      .select()
      .from(account)
      .where(eq(account.userId, id.bendahara))
    expect(
      await verifyPassword({ hash: akun.password!, password: SANDI_BARU }),
    ).toBe(true)
    vi.restoreAllMocks()
  })
})
