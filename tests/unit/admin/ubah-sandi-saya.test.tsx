// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { ubah } = vi.hoisted(() => ({ ubah: vi.fn() }))
vi.mock('#/lib/auth/klien', () => ({
  authClient: { changePassword: (i: unknown) => ubah(i) },
}))

import { UbahSandiSayaCard } from '../../../src/app/admin/pengaturan/UbahSandiSayaCard'

function isi(saatIni: string, baru: string, ulang: string) {
  fireEvent.change(screen.getByLabelText('Kata sandi saat ini'), { target: { value: saatIni } })
  fireEvent.change(screen.getByLabelText('Kata sandi baru'), { target: { value: baru } })
  fireEvent.change(screen.getByLabelText('Ulangi kata sandi baru'), { target: { value: ulang } })
  fireEvent.submit(screen.getByLabelText('Kata sandi saat ini').closest('form')!)
}

beforeEach(() => {
  ubah.mockReset()
  render(<UbahSandiSayaCard />)
})
afterEach(cleanup)

describe('UbahSandiSayaCard', () => {
  it('atribut autoComplete sesuai', () => {
    expect(screen.getByLabelText('Kata sandi saat ini').getAttribute('autocomplete')).toBe(
      'current-password',
    )
    expect(screen.getByLabelText('Kata sandi baru').getAttribute('autocomplete')).toBe(
      'new-password',
    )
    expect(screen.queryByRole('button', { name: 'Buat acak' })).toBeNull()
  })

  it('ulangan berbeda: tidak memanggil changePassword', async () => {
    isi('lama-lama-lama', 'sandi-baru-123', 'sandi-baru-456')
    expect(await screen.findByText('Kata sandi dan ulangannya tidak sama')).toBeTruthy()
    expect(ubah).not.toHaveBeenCalled()
  })

  it('sandi saat ini salah', async () => {
    ubah.mockResolvedValue({ error: { status: 400, code: 'INVALID_PASSWORD' } })
    isi('salah-salah-1', 'sandi-baru-123', 'sandi-baru-123')
    expect(await screen.findByText('Kata sandi saat ini salah')).toBeTruthy()
  })

  it('429 dan galat lain', async () => {
    ubah.mockResolvedValueOnce({ error: { status: 429 } })
    isi('lama-lama-lama', 'sandi-baru-123', 'sandi-baru-123')
    expect(await screen.findByText(/Terlalu banyak percobaan/)).toBeTruthy()
    ubah.mockResolvedValueOnce({ error: { status: 500 } })
    isi('lama-lama-lama', 'sandi-baru-123', 'sandi-baru-123')
    expect(await screen.findByText(/Gagal mengubah kata sandi/)).toBeTruthy()
  })

  it('sukses: kirim revokeOtherSessions dan kosongkan kolom', async () => {
    ubah.mockResolvedValue({ data: {}, error: null })
    isi('lama-lama-lama', 'sandi-baru-123', 'sandi-baru-123')
    expect(
      await screen.findByText('Kata sandi berhasil diubah; perangkat lain dikeluarkan.'),
    ).toBeTruthy()
    expect(ubah).toHaveBeenCalledWith({
      currentPassword: 'lama-lama-lama',
      newPassword: 'sandi-baru-123',
      revokeOtherSessions: true,
    })
    await waitFor(() =>
      expect((screen.getByLabelText('Kata sandi saat ini') as HTMLInputElement).value).toBe(''),
    )
  })
})
