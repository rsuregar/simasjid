// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TombolPerbaruiTv } from '#/app/admin/TombolPerbaruiTv'
import { ringkasHasilPerbarui } from '#/app/admin/ringkas-perbarui-tv'
import { EVENT_TV_DIPERBARUI } from '#/app/admin/tv-diperbarui'
import type { HasilSegarkanLayar } from '#/lib/remote/segarkan-layar'

const aksi = vi.hoisted(() => ({ perbarui: vi.fn() }))
vi.mock('#/app/admin/actions-tv', () => ({
  perbaruiLayarTvAction: aksi.perbarui,
}))

afterEach(() => {
  cleanup()
  aksi.perbarui.mockReset()
})

function hasil(p: Partial<HasilSegarkanLayar> = {}): HasilSegarkanLayar {
  return {
    hintAktif: true,
    totalPerangkat: 0,
    dikirim: 0,
    sudahMenunggu: 0,
    perangkat: [],
    ...p,
  }
}
const tv = (nama: string, status: 'dikirim' | 'sudah_menunggu') => ({
  id: nama,
  nama,
  status,
})

describe('ringkasHasilPerbarui', () => {
  it('hint aktif tanpa perangkat', () => {
    expect(ringkasHasilPerbarui(hasil())).toBe(
      'Perubahan akan tampil di semua layar TV dalam ±5 detik.',
    )
  })
  it('hint aktif dengan perintah terkirim', () => {
    const t = ringkasHasilPerbarui(
      hasil({
        totalPerangkat: 2,
        dikirim: 2,
        perangkat: [tv('TV A', 'dikirim'), tv('TV B', 'dikirim')],
      }),
    )
    expect(t).toContain('±5 detik')
    expect(t).toContain('TV Android (TV A, TV B)')
    expect(t).toContain('±15 detik')
  })
  it('hint nonaktif dengan perintah terkirim', () => {
    expect(
      ringkasHasilPerbarui(
        hasil({
          hintAktif: false,
          totalPerangkat: 1,
          dikirim: 1,
          perangkat: [tv('TV A', 'dikirim')],
        }),
      ),
    ).toBe(
      'Perintah muat ulang dikirim ke 1 TV (TV A). TV memperbarui dalam ±15 detik.',
    )
  })
  it('hint nonaktif tanpa perangkat', () => {
    expect(ringkasHasilPerbarui(hasil({ hintAktif: false }))).toContain(
      'Belum ada TV Android yang dipasangkan',
    )
  })
  it('perintah masih menunggu menambah kalimat', () => {
    const t = ringkasHasilPerbarui(
      hasil({
        totalPerangkat: 1,
        sudahMenunggu: 1,
        perangkat: [tv('TV A', 'sudah_menunggu')],
      }),
    )
    expect(t).toContain('Perintah sebelumnya masih menunggu TV TV A')
    expect(t).toContain('15 menit')
  })
})

describe('TombolPerbaruiTv', () => {
  it('keadaan awal: tombol aktif, belum ada pesan', () => {
    render(<TombolPerbaruiTv />)
    const b = screen.getByRole('button', { name: 'Perbarui layar TV sekarang' })
    expect(b).toHaveProperty('disabled', false)
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('pending: label berubah dan tombol nonaktif', async () => {
    aksi.perbarui.mockReturnValue(new Promise(() => {}))
    render(<TombolPerbaruiTv varian="sidebar" />)
    fireEvent.click(screen.getByRole('button'))
    const b = await screen.findByRole('button', { name: 'Memperbarui…' })
    expect(b).toHaveProperty('disabled', true)
  })

  it('sukses: tampil ringkasan (role=status) dan kirim event', async () => {
    aksi.perbarui.mockResolvedValue({ ok: true, ...hasil() })
    const dengar = vi.fn()
    window.addEventListener(EVENT_TV_DIPERBARUI, dengar)
    render(<TombolPerbaruiTv />)
    fireEvent.click(screen.getByRole('button'))
    const status = await screen.findByRole('status')
    expect(status.textContent).toContain('±5 detik')
    expect(dengar).toHaveBeenCalledTimes(1)
    window.removeEventListener(EVENT_TV_DIPERBARUI, dengar)
  })

  it('galat: role=alert dan tanpa event', async () => {
    aksi.perbarui.mockResolvedValue({ ok: false, error: 'Dilarang' })
    const dengar = vi.fn()
    window.addEventListener(EVENT_TV_DIPERBARUI, dengar)
    render(<TombolPerbaruiTv />)
    fireEvent.click(screen.getByRole('button'))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Dilarang')
    expect(dengar).not.toHaveBeenCalled()
    window.removeEventListener(EVENT_TV_DIPERBARUI, dengar)
  })
})
