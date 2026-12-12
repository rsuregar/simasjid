import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isRedirectError } from 'next/dist/client/components/redirect-error'

const keadaan = vi.hoisted(() => ({ galat: null as unknown }))

vi.mock('#/lib/auth/sesi', () => ({
  wajibPeran: vi.fn(async () => {
    throw keadaan.galat
  }),
}))

const { wajibPeranAtauRedirect } = await import('#/app/admin/akses')

beforeEach(() => {
  keadaan.galat = null
})

describe('wajibPeranAtauRedirect', () => {
  it('403 dialihkan ke /admin?akses=ditolak', async () => {
    keadaan.galat = new Response('Dilarang', { status: 403 })
    let tertangkap: unknown
    try {
      await wajibPeranAtauRedirect('admin')
    } catch (err) {
      tertangkap = err
    }
    expect(isRedirectError(tertangkap)).toBe(true)
    expect((tertangkap as { digest: string }).digest).toContain(
      '/admin?akses=ditolak',
    )
  })

  it('galat lain dilempar ulang tanpa diubah', async () => {
    const galat = new Error('db putus')
    keadaan.galat = galat
    await expect(wajibPeranAtauRedirect('admin')).rejects.toBe(galat)
  })
})
