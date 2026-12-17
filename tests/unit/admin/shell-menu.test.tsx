import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AdminShell } from '#/app/admin/AdminShell'

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}))
vi.mock('#/lib/auth/klien', () => ({
  authClient: { signOut: vi.fn(async () => {}) },
}))
vi.mock('#/app/admin/actions-masjid', () => ({
  pilihMasjidAktifAction: vi.fn(async () => ({ ok: true, masjidId: 1 })),
}))

vi.mock('#/app/admin/actions-tv', () => ({
  perbaruiLayarTvAction: vi.fn(async () => ({ ok: false, error: 'x' })),
}))

beforeAll(() => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(cleanup)

function tampil(peran: string[]) {
  render(
    <AdminShell
      sesi={{ id: 'u1', nama: 'Pengguna Uji', email: 'uji@contoh.id', peran }}
    >
      <p>isi</p>
    </AdminShell>,
  )
}

function adaTautan(nama: string) {
  return screen
    .getAllByRole('navigation')
    .some((nav) => within(nav).queryByRole('link', { name: nama }) !== null)
}

describe('menu AdminShell', () => {
  it('bendahara: ada Kas, QRIS, ZISWAF & Kurban, dan Program Donasi; tidak ada Tayangan dan Inventaris', () => {
    tampil(['bendahara'])
    expect(adaTautan('Kas')).toBe(true)
    expect(adaTautan('QRIS')).toBe(true)
    expect(adaTautan('ZISWAF & Kurban')).toBe(true)
    expect(adaTautan('Program Donasi')).toBe(true)
    expect(adaTautan('Tayangan')).toBe(false)
    expect(adaTautan('Inventaris')).toBe(false)
  })

  it('editor: ada Tayangan, Inventaris, dan Program Donasi; tidak ada Kas dan ZISWAF & Kurban', () => {
    tampil(['editor'])
    expect(adaTautan('Tayangan')).toBe(true)
    expect(adaTautan('Inventaris')).toBe(true)
    expect(adaTautan('Program Donasi')).toBe(true)
    expect(adaTautan('Kas')).toBe(false)
    expect(adaTautan('ZISWAF & Kurban')).toBe(false)
  })

  it('admin: ada Kas', () => {
    tampil(['admin'])
    expect(adaTautan('Kas')).toBe(true)
  })

  it('Kas berada tepat sebelum QRIS', () => {
    tampil(['admin'])
    const nav = screen
      .getAllByRole('navigation')
      .find((n) => within(n).queryByRole('link', { name: 'Kas' }) !== null)
    expect(nav).toBeDefined()
    const label = within(nav as HTMLElement)
      .getAllByRole('link')
      .map((a) => a.textContent?.trim())
    expect(label.indexOf('Kas')).toBeGreaterThan(-1)
    expect(label.indexOf('Kas')).toBe(label.indexOf('QRIS') - 1)
  })

  it('Bantuan dan tautan Cara kerja tampil untuk semua peran', () => {
    for (const peran of [['admin'], ['editor'], ['bendahara']]) {
      cleanup()
      tampil(peran)
      expect(adaTautan('Bantuan')).toBe(true)
      expect(adaTautan('Kelola Masjid')).toBe(false)
      const tautanCaraKerja = screen.getByRole('link', { name: 'Cara kerja' })
      expect(tautanCaraKerja.getAttribute('href')).toBe(
        '/admin/bantuan#beranda',
      )
    }
  })

  it('owner: melihat Kelola Masjid dan seluruh menu operasional', () => {
    tampil(['owner'])
    expect(adaTautan('Kelola Masjid')).toBe(true)
    expect(adaTautan('Pengaturan')).toBe(true)
    expect(adaTautan('Kas')).toBe(true)
    expect(adaTautan('Tayangan')).toBe(true)
  })

  it('tombol Perbarui layar TV: ada untuk admin dan editor, tidak untuk bendahara', () => {
    for (const peran of [['admin'], ['editor']]) {
      tampil(peran)
      expect(
        screen.getAllByRole('button', { name: /Perbarui layar TV sekarang/ })
          .length,
      ).toBeGreaterThan(0)
      cleanup()
    }
    tampil(['bendahara'])
    expect(
      screen.queryByRole('button', { name: /Perbarui layar TV sekarang/ }),
    ).toBeNull()
  })
})
