import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatPembatas, jalankanPemulihan } from '#/lib/auth/pemulihan'
import { pesanPemulihanAman } from '#/lib/auth/pesan-pemulihan'

const TOKEN = 'token-pemulihan-rahasia-panjang-32+'

function siapkan(over: { token?: string; peran?: string[] | null } = {}) {
  const aturKataSandi = vi.fn(async () => {})
  const deps = {
    tokenEnv: 'token' in over ? over.token : TOKEN,
    cariPeran: vi.fn(async (): Promise<string[] | null> =>
      'peran' in over ? (over.peran ?? null) : ['admin'],
    ),
    aturKataSandi,
    pembatas: buatPembatas(),
    tunda: vi.fn(async () => {}),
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

  it('menolak token terkonfigurasi kurang dari 32 karakter', async () => {
    const { deps, aturKataSandi } = siapkan({ token: 'pendek-pendek' })
    await expect(
      jalankanPemulihan({ ...masukan, token: 'pendek-pendek' }, deps),
    ).rejects.toThrow('PEMULIHAN_TOKEN minimal 32 karakter')
    expect(aturKataSandi).not.toHaveBeenCalled()
  })

  it('membatasi percobaan gagal: 5 gagal lalu ditolak, pulih setelah jendela', async () => {
    let t = 0
    const { deps, aturKataSandi } = siapkan()
    deps.pembatas = buatPembatas(5, 15 * 60_000, () => t)
    for (let i = 0; i < 5; i++)
      await expect(
        jalankanPemulihan({ ...masukan, token: 'salah' }, deps),
      ).rejects.toThrow('Token pemulihan salah')
    expect(deps.tunda).toHaveBeenCalledTimes(5)
    expect(deps.tunda).toHaveBeenCalledWith(500)
    // Token benar pun ditolak selama terkunci.
    await expect(jalankanPemulihan(masukan, deps)).rejects.toThrow(
      'Terlalu banyak percobaan. Coba lagi nanti',
    )
    expect(aturKataSandi).not.toHaveBeenCalled()
    t = 15 * 60_000 + 1
    await jalankanPemulihan(masukan, deps)
    expect(aturKataSandi).toHaveBeenCalledTimes(1)
  })

  it('pesan galat tak dikenal diganti pesan umum', () => {
    expect(pesanPemulihanAman(new Error('connection refused 10.0.0.1'))).toBe(
      'Terjadi gangguan. Coba lagi sebentar lagi',
    )
    expect(pesanPemulihanAman(new Error('Token pemulihan salah'))).toBe(
      'Token pemulihan salah',
    )
    expect(pesanPemulihanAman('x')).toBe(
      'Terjadi gangguan. Coba lagi sebentar lagi',
    )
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
