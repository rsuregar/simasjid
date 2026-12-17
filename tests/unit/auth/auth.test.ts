import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { verifyPassword } from 'better-auth/crypto'
import { buatAuth, buatPengguna, aturKataSandiDengan } from '#/lib/auth/auth'
import { account, session, user } from '#/lib/db/auth-schema'
import { buatDbUji } from '../db/helper'

const SECRET = 'x'.repeat(32)
let h: Awaited<ReturnType<typeof buatDbUji>>
beforeAll(async () => {
  h = await buatDbUji()
})
afterAll(() => h.tutup())

describe('buatPengguna', () => {
  it('membuat satu user berperan dan akun credential dengan kata sandi valid', async () => {
    const id = await buatPengguna(h.db, {
      nama: 'Pak Admin',
      email: 'Admin@Contoh.id',
      kataSandi: 'kata-sandi-panjang',
      peran: ['admin', 'editor'],
    })
    const users = await h.db.select().from(user).where(eq(user.id, id))
    expect(users).toHaveLength(1)
    expect(users[0]).toMatchObject({
      email: 'admin@contoh.id',
      peran: ['admin', 'editor'],
      nonaktifPada: null,
    })
    const akun = await h.db.select().from(account).where(eq(account.userId, id))
    expect(akun).toHaveLength(1)
    expect(akun[0].providerId).toBe('credential')
    expect(
      await verifyPassword({
        hash: akun[0].password!,
        password: 'kata-sandi-panjang',
      }),
    ).toBe(true)
  })

  it('menolak kata sandi kurang dari 10 karakter', async () => {
    await expect(
      buatPengguna(h.db, {
        nama: 'X',
        email: 'x@contoh.id',
        kataSandi: '123456789',
        peran: [],
      }),
    ).rejects.toThrow('Kata sandi minimal 10 karakter')
  })
})

describe('buatAuth', () => {
  it('gagal dengan pesan Indonesia bila secret kosong atau pendek', () => {
    for (const s of ['', undefined, 'pendek']) {
      expect(() => buatAuth(h.db, s)).toThrow(/BETTER_AUTH_SECRET/)
    }
  })

  it('login dengan akun buatPengguna dan peran terbaca kembali', async () => {
    const auth = buatAuth(h.db, SECRET)
    await buatPengguna(h.db, {
      nama: 'Bendahara',
      email: 'bendahara@contoh.id',
      kataSandi: 'kata-sandi-panjang',
      peran: ['bendahara'],
    })
    const hasil = await auth.api.signInEmail({
      body: { email: 'bendahara@contoh.id', password: 'kata-sandi-panjang' },
    })
    expect(hasil.user.peran).toEqual(['bendahara'])
    await expect(
      auth.api.signInEmail({
        body: { email: 'bendahara@contoh.id', password: 'salah-salah-salah' },
      }),
    ).rejects.toThrow()
  })

  it('menolak pendaftaran lewat HTTP', async () => {
    const auth = buatAuth(h.db, SECRET)
    const res = await auth.handler(
      new Request('http://localhost:3000/api/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          name: 'Penyusup',
          email: 'penyusup@contoh.id',
          password: 'kata-sandi-panjang',
        }),
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ message: 'Pendaftaran ditutup' })
    const ada = await h.db
      .select()
      .from(user)
      .where(eq(user.email, 'penyusup@contoh.id'))
    expect(ada).toHaveLength(0)
  })

  it('tetap mengizinkan pendaftaran lewat auth.api dari server', async () => {
    const auth = buatAuth(h.db, SECRET)
    const hasil = await auth.api.signUpEmail({
      body: {
        name: 'Server',
        email: 'server@contoh.id',
        password: 'kata-sandi-panjang',
      },
    })
    expect(hasil.user.email).toBe('server@contoh.id')
    expect(hasil.user.peran).toEqual([])
  })

  it('menolak sign-in pengguna nonaktif', async () => {
    const auth = buatAuth(h.db, SECRET)
    const id = await buatPengguna(h.db, {
      nama: 'Nonaktif',
      email: 'nonaktif@contoh.id',
      kataSandi: 'kata-sandi-panjang',
      peran: ['editor'],
    })
    await h.db
      .update(user)
      .set({ nonaktifPada: new Date() })
      .where(eq(user.id, id))
    await expect(
      auth.api.signInEmail({
        body: { email: 'nonaktif@contoh.id', password: 'kata-sandi-panjang' },
      }),
    ).rejects.toThrow()
    const sesi = await h.db.select().from(session).where(eq(session.userId, id))
    expect(sesi).toHaveLength(0)
  })
})

describe('aturKataSandiDengan', () => {
  it('mengganti kata sandi dan mencabut sesi', async () => {
    const auth = buatAuth(h.db, SECRET)
    const id = await buatPengguna(h.db, {
      nama: 'Reset',
      email: 'reset@contoh.id',
      kataSandi: 'kata-sandi-lama1',
      peran: ['admin'],
    })
    await auth.api.signInEmail({
      body: { email: 'reset@contoh.id', password: 'kata-sandi-lama1' },
    })
    await aturKataSandiDengan(auth, id, 'kata-sandi-baru1')
    expect(
      await h.db.select().from(session).where(eq(session.userId, id)),
    ).toHaveLength(0)
    await expect(
      auth.api.signInEmail({
        body: { email: 'reset@contoh.id', password: 'kata-sandi-lama1' },
      }),
    ).rejects.toThrow()
    await auth.api.signInEmail({
      body: { email: 'reset@contoh.id', password: 'kata-sandi-baru1' },
    })
  })

  it('melempar bila pengguna tidak punya akun credential', async () => {
    const auth = buatAuth(h.db, SECRET)
    const id = crypto.randomUUID()
    await h.db.insert(user).values({
      id,
      name: 'Tanpa Akun',
      email: 'tanpaakun@contoh.id',
      emailVerified: true,
    })
    await expect(
      aturKataSandiDengan(auth, id, 'kata-sandi-baru1'),
    ).rejects.toThrow('Akun kata sandi pengguna tidak ditemukan')
    await expect(
      aturKataSandiDengan(auth, 'tidak-ada', 'kata-sandi-baru1'),
    ).rejects.toThrow('Akun kata sandi pengguna tidak ditemukan')
  })

  it('mengenali IP klien dari x-real-ip meski x-forwarded-for berisi lebih dari satu alamat', async () => {
    const auth = buatAuth(h.db, SECRET)
    expect(auth.options.advanced?.ipAddress?.ipAddressHeaders).toEqual([
      'x-real-ip',
      'x-forwarded-for',
    ])
    const id = await buatPengguna(h.db, {
      nama: 'Penguji IP',
      email: 'ip@contoh.id',
      kataSandi: 'kata-sandi-panjang',
      peran: ['admin'],
    })
    const res = await auth.handler(
      new Request('http://localhost:3000/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-real-ip': '203.0.113.42',
          'x-forwarded-for': '203.0.113.42, 172.71.0.10',
        },
        body: JSON.stringify({
          email: 'ip@contoh.id',
          password: 'kata-sandi-panjang',
        }),
      }),
    )
    expect(res.status).toBe(200)
    const sesi = await h.db.select().from(session).where(eq(session.userId, id))
    expect(sesi).toHaveLength(1)
    expect(sesi[0].ipAddress).toBe('203.0.113.42')
  })
})
