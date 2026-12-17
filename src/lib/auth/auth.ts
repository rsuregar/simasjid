import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { hashPassword } from 'better-auth/crypto'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { nextCookies } from 'better-auth/next-js'
import { bearer } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { account, user } from '#/lib/db/auth-schema'
import type { Db } from '#/lib/db/types'
import { daftarOriginDiizinkan } from '#/lib/remote/cors'
import { KATA_SANDI_MINIMAL } from './peran'
import type { Peran } from './peran'

export const PANJANG_SECRET_MINIMAL = 32

export function buatAuth(db: Db, secret = process.env.BETTER_AUTH_SECRET) {
  if (!secret || secret.length < PANJANG_SECRET_MINIMAL)
    throw new Error(
      `BETTER_AUTH_SECRET belum diatur atau kurang dari ${PANJANG_SECRET_MINIMAL} karakter. Buat dengan: openssl rand -base64 32`,
    )
  return betterAuth({
    secret,
    trustedOrigins: daftarOriginDiizinkan(),
    database: drizzleAdapter(db, { provider: 'pg' }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: KATA_SANDI_MINIMAL,
    },
    user: {
      additionalFields: {
        peran: {
          type: 'string[]',
          required: false,
          defaultValue: [],
          input: false,
        },
        nonaktifPada: { type: 'date', required: false, input: false },
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: { '/sign-in/email': { window: 60, max: 5 } },
    },
    advanced: {
      // Nginx/reverse-proxy menyetel X-Real-IP satu alamat (`$remote_addr`),
      // sehingga tetap terbaca meski `X-Forwarded-For` berisi > 1 hop (Cloudflare).
      ipAddress: {
        ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'],
      },
    },
    hooks: {
      // Akun hanya dibuat lewat setup/admin (server). Pendaftaran publik lewat
      // HTTP ditolak; panggilan `auth.api` dari server tidak membawa request.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-up/email' && ctx.request)
          throw new APIError('FORBIDDEN', {
            message: 'Pendaftaran ditutup',
          })
      }),
    },
    databaseHooks: {
      session: {
        create: {
          // Pengguna nonaktif tidak boleh mendapat sesi baru.
          before: async (sesi) => {
            const baris = await db
              .select({ nonaktifPada: user.nonaktifPada })
              .from(user)
              .where(eq(user.id, sesi.userId))
            if (baris.at(0)?.nonaktifPada)
              throw new APIError('FORBIDDEN', { message: 'Akun nonaktif' })
          },
        },
      },
    },
    // Harus plugin terakhir: nextCookies(). Plugin bearer() mendukung Remote APK & PWA lintas origin.
    plugins: [bearer(), nextCookies()],
  })
}

export type Auth = ReturnType<typeof buatAuth>

let instans: Promise<Auth> | undefined
let instansDb: Db | undefined

/** Instans produksi, dibuat saat pertama dipakai (tidak saat import). */
export function getAuth(): Promise<Auth> {
  return import('#/lib/db/client').then(({ db }) => {
    if (!instans || instansDb !== db) {
      instansDb = db
      instans = Promise.resolve(buatAuth(db)).catch((err: unknown) => {
        instans = undefined // jangan menyimpan kegagalan
        instansDb = undefined
        throw err
      })
    }
    return instans
  })
}

/**
 * Membuat pengguna dengan kata sandi lewat `db` yang diberikan, sehingga ikut
 * transaksi pemanggil (setup memegang advisory lock). Hash memakai hasher
 * default Better Auth, jadi login biasa memverifikasinya.
 */
export async function buatPengguna(
  db: Db,
  input: { nama: string; email: string; kataSandi: string; peran: Peran[] },
): Promise<string> {
  if (input.kataSandi.length < KATA_SANDI_MINIMAL)
    throw new Error(`Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`)
  const id = crypto.randomUUID()
  const hash = await hashPassword(input.kataSandi)
  await db.insert(user).values({
    id,
    name: input.nama,
    email: input.email.trim().toLowerCase(),
    emailVerified: true,
    peran: input.peran,
  })
  await db.insert(account).values({
    id: crypto.randomUUID(),
    accountId: id,
    providerId: 'credential',
    userId: id,
    password: hash,
  })
  return id
}

/** Atur ulang kata sandi dan cabut semua sesi pengguna itu. */
export async function aturKataSandi(
  userId: string,
  kataSandi: string,
): Promise<void> {
  await aturKataSandiDengan(await getAuth(), userId, kataSandi)
}

export async function aturKataSandiDengan(
  auth: Auth,
  userId: string,
  kataSandi: string,
): Promise<void> {
  const ctx = await auth.$context
  const akun = await ctx.internalAdapter.findAccounts(userId)
  if (!akun.some((a) => a.providerId === 'credential'))
    throw new Error('Akun kata sandi pengguna tidak ditemukan')
  const hash = await ctx.password.hash(kataSandi)
  await ctx.internalAdapter.updatePassword(userId, hash)
  await ctx.internalAdapter.deleteUserSessions(userId)
}

export async function cariPeran(userId: string): Promise<string[] | null> {
  const { db } = await import('#/lib/db/client')
  const baris = await db
    .select({ peran: user.peran })
    .from(user)
    .where(eq(user.id, userId))
  return baris.at(0)?.peran ?? null
}
