// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { refresh, tambah, reset } = vi.hoisted(() => ({
  refresh: vi.fn(),
  tambah: vi.fn(),
  reset: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('../../../src/app/admin/actions-masjid', () => ({
  tambahPengurusMasjidAction: (i: unknown) => tambah(i),
  resetSandiPengurusMasjidAction: (i: unknown) => reset(i),
  hapusAksesPengurusMasjidAction: vi.fn(),
}))

import type { ItemPengurusMasjid } from '#/lib/admin/pengurus'
import { PengurusMasjidCard } from '../../../src/app/admin/pengaturan/PengurusMasjidCard'

const DAFTAR: ItemPengurusMasjid[] = [
  {
    userId: 'u-owner',
    nama: 'Pemilik',
    email: 'o@x.id',
    peran: ['owner'],
    adalahOwner: true,
    nonaktif: false,
    bolehResetSandi: false,
  },
  {
    userId: 'u-edit',
    nama: 'Bu Editor',
    email: 'e@x.id',
    peran: ['editor'],
    adalahOwner: false,
    nonaktif: false,
    bolehResetSandi: true,
  },
  {
    userId: 'u-multi',
    nama: 'Pak Multi',
    email: 'm@x.id',
    peran: ['editor'],
    adalahOwner: false,
    nonaktif: false,
    bolehResetSandi: false,
  },
]

function tampil() {
  return render(
    <PengurusMasjidCard
      namaMasjid="Al Akhyar"
      pengurusAwal={DAFTAR}
      userIdAktif="u-owner"
    />,
  )
}

beforeEach(() => {
  refresh.mockClear()
  tambah.mockReset()
  reset.mockReset()
})
afterEach(cleanup)

describe('PengurusMasjidCard: reset sandi', () => {
  it('tombol Reset sandi hanya tampil bila bolehResetSandi', () => {
    tampil()
    const tombol = screen.getAllByRole('button', { name: /^Reset sandi/ })
    expect(tombol).toHaveLength(1)
    expect(tombol[0].getAttribute('aria-label')).toBe('Reset sandi Bu Editor')
  })

  it('dialog: autoComplete benar, galat bila ulangan beda atau pendek, tidak memanggil aksi', async () => {
    tampil()
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog = await screen.findByRole('dialog')
    const baru = within(dialog).getByLabelText('Kata sandi baru') as HTMLInputElement
    const ulang = within(dialog).getByLabelText(
      'Ulangi kata sandi baru',
    ) as HTMLInputElement
    expect(baru.getAttribute('autocomplete')).toBe('new-password')
    expect(ulang.getAttribute('autocomplete')).toBe('new-password')
    expect(baru.minLength).toBe(10)

    fireEvent.change(baru, { target: { value: 'sandi-panjang-1' } })
    fireEvent.change(ulang, { target: { value: 'sandi-panjang-2' } })
    fireEvent.submit(baru.closest('form')!)
    expect(
      await within(dialog).findByText('Kata sandi dan ulangannya tidak sama'),
    ).toBeTruthy()
    expect(reset).not.toHaveBeenCalled()
  })

  it('sukses: memanggil aksi, menampilkan pesan, dan sandi hilang setelah ditutup', async () => {
    reset.mockResolvedValue({ ok: true })
    tampil()
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Kata sandi baru'), {
      target: { value: 'sandi-panjang-1' },
    })
    fireEvent.change(within(dialog).getByLabelText('Ulangi kata sandi baru'), {
      target: { value: 'sandi-panjang-1' },
    })
    fireEvent.submit(within(dialog).getByLabelText('Kata sandi baru').closest('form')!)
    await waitFor(() =>
      expect(reset).toHaveBeenCalledWith({
        userId: 'u-edit',
        kataSandi: 'sandi-panjang-1',
      }),
    )
    expect(
      await screen.findByText(
        'Sandi Bu Editor berhasil diatur ulang. Sampaikan sandi baru secara langsung kepada yang bersangkutan; sesi lamanya sudah dikeluarkan.',
      ),
    ).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByDisplayValue('sandi-panjang-1')).toBeNull()

    // Dibuka lagi: kolom kosong.
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog2 = await screen.findByRole('dialog')
    expect(
      (within(dialog2).getByLabelText('Kata sandi baru') as HTMLInputElement).value,
    ).toBe('')
  })

  it('galat server ditampilkan di dalam dialog', async () => {
    reset.mockResolvedValue({ ok: false, error: 'Sandi Owner tidak dapat diatur ulang di sini' })
    tampil()
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Buat acak' }))
    fireEvent.submit(within(dialog).getByLabelText('Kata sandi baru').closest('form')!)
    expect(
      await within(dialog).findByText('Sandi Owner tidak dapat diatur ulang di sini'),
    ).toBeTruthy()
  })

  it('Buat acak mengisi kedua kolom dengan 14 karakter tanpa karakter ambigu dan menampilkannya', async () => {
    tampil()
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Buat acak' }))
    const baru = within(dialog).getByLabelText('Kata sandi baru') as HTMLInputElement
    const ulang = within(dialog).getByLabelText('Ulangi kata sandi baru') as HTMLInputElement
    expect(baru.value).toHaveLength(14)
    expect(baru.value).not.toMatch(/[0OlI1]/)
    expect(ulang.value).toBe(baru.value)
    expect(baru.type).toBe('text')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sembunyikan sandi' }))
    expect(baru.type).toBe('password')
  })

  it('Salin menulis ke clipboard', async () => {
    const tulis = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText: tulis } })
    tampil()
    fireEvent.click(screen.getByRole('button', { name: 'Reset sandi Bu Editor' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Buat acak' }))
    const nilai = (within(dialog).getByLabelText('Kata sandi baru') as HTMLInputElement).value
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salin' }))
    await waitFor(() => expect(tulis).toHaveBeenCalledWith(nilai))
  })
})

describe('PengurusMasjidCard: form Tambah pengurus', () => {
  function form() {
    return screen.getByLabelText('Nama lengkap').closest('form')!
  }
  function isi(sandi: string, ulang: string) {
    fireEvent.change(screen.getByLabelText('Nama lengkap'), { target: { value: 'Pak Baru' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'baru@x.id' } })
    fireEvent.change(screen.getByLabelText('Kata sandi (min. 10 karakter)'), {
      target: { value: sandi },
    })
    fireEvent.change(screen.getByLabelText('Ulangi kata sandi'), { target: { value: ulang } })
  }

  it('atribut autoComplete: off pada nama/email, new-password pada kedua sandi', () => {
    tampil()
    expect(screen.getByLabelText('Nama lengkap').getAttribute('autocomplete')).toBe('off')
    expect(screen.getByLabelText('Email').getAttribute('autocomplete')).toBe('off')
    expect(
      screen.getByLabelText('Kata sandi (min. 10 karakter)').getAttribute('autocomplete'),
    ).toBe('new-password')
    expect(screen.getByLabelText('Ulangi kata sandi').getAttribute('autocomplete')).toBe(
      'new-password',
    )
  })

  it('menolak bila ulangan sandi berbeda', async () => {
    tampil()
    isi('sandi-panjang-1', 'sandi-panjang-2')
    fireEvent.submit(form())
    expect(await screen.findByText('Kata sandi dan ulangannya tidak sama')).toBeTruthy()
    expect(tambah).not.toHaveBeenCalled()
  })

  it('sukses: kirim, kosongkan sandi, dan ingatkan menyampaikan kredensial', async () => {
    tambah.mockResolvedValue({ ok: true, userId: 'u9', akunBaru: true })
    tampil()
    isi('sandi-panjang-1', 'sandi-panjang-1')
    fireEvent.submit(form())
    await waitFor(() => expect(tambah).toHaveBeenCalledTimes(1))
    expect(tambah.mock.calls[0][0]).toMatchObject({
      nama: 'Pak Baru',
      email: 'baru@x.id',
      kataSandi: 'sandi-panjang-1',
    })
    expect(
      await screen.findByText(
        /Sampaikan email dan kata sandi ini kepada pengurus\. Mereka dapat menggantinya lewat menu Ubah kata sandi saya\./,
      ),
    ).toBeTruthy()
    expect(
      (screen.getByLabelText('Ulangi kata sandi') as HTMLInputElement).value,
    ).toBe('')
  })
})
