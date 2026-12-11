import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jalankanPemulihan } from '#/lib/auth/pemulihan'

const TOKEN = 'token-pemulihan-rahasia'

function siapkan(over: { token?: string; peran?: string[] | null } = {}) {
  const aturKataSandi = vi.fn(async () => {})
  const deps = {
    tokenEnv: 'token' in over ? over.token : TOKEN,
    cariPeran: vi.fn(async (): Promise<string[] | null> =>
      'peran' in over ? (over.peran ?? null) : ['admin'],
    ),
    aturKataSandi,
  }
  return { deps, aturKataSandi }
}

const masukan = { token: TOKEN, userId: 'u1', kataSandi: 'sepuluhhuruf' }

describe('jalankanPemulihan', () => {
  let warn: ReturnType<typeof vi.spyOn>
  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => warn.mockRestore())

  it('menolak bila PEMULIHAN_TOKEN kosong atau tidak diatur', async () => {
    for (const token of ['', undefined]) {
      const { deps, aturKataSandi } = siapkan({ token })
      await expect(
        jalankanPemulihan({ ...masukan, token: '' }, deps),
      ).rejects.toThrow('Pemulihan tidak aktif')
      expect(aturKataSandi).not.toHaveBeenCalled()
    }
  })

  it('menolak token salah, juga yang beda panjang', async () => {
    for (const token of ['salah', TOKEN + 'x', TOKEN.replace('t', 'T')]) {
      const { deps, aturKataSandi } = siapkan()
      await expect(
        jalankanPemulihan({ ...masukan, token }, deps),
      ).rejects.toThrow('Token pemulihan salah')
      expect(aturKataSandi).not.toHaveBeenCalled()
    }
  })

  it('menolak pengguna yang bukan admin atau tidak ada', async () => {
    for (const peran of [['bendahara', 'editor'], [], null]) {
      const { deps, aturKataSandi } = siapkan({ peran })
      await expect(jalankanPemulihan(masukan, deps)).rejects.toThrow(
        'Pengguna bukan admin',
      )
      expect(aturKataSandi).not.toHaveBeenCalled()
    }
  })

  it('menolak kata sandi kurang dari 10 karakter', async () => {
    const { deps, aturKataSandi } = siapkan()
    await expect(
      jalankanPemulihan({ ...masukan, kataSandi: '123456789' }, deps),
    ).rejects.toThrow('Kata sandi minimal 10 karakter')
    expect(aturKataSandi).not.toHaveBeenCalled()
  })

  it('sukses: mengatur kata sandi dan mencatat peringatan', async () => {
    const { deps, aturKataSandi } = siapkan()
    await jalankanPemulihan(masukan, deps)
    expect(aturKataSandi).toHaveBeenCalledWith('u1', 'sepuluhhuruf')
    expect(warn).toHaveBeenCalledWith(
      '[pemulihan] kata sandi admin diatur ulang',
      'u1',
    )
  })
})
