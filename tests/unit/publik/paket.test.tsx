// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import PaketPage from '#/app/paket/page'

afterEach(() => {
  cleanup()
})

describe('Halaman /paket', () => {
  it('menampilkan paket server masjid lokal, bundel TV, dan tautan WA resmi', () => {
    render(<PaketPage />)

    expect(
      screen.getByRole('heading', {
        name: /Bayar Sekali, Layar Masjid Menyala Selamanya/i,
      }),
    ).toBeDefined()
    expect(screen.getByText('Gratis (Self-Host)')).toBeDefined()
    expect(screen.getByText('Desktop Pro')).toBeDefined()
    expect(screen.getByText('Box Server Masjid')).toBeDefined()
    expect(screen.getByText('Rp3.490.000')).toBeDefined()
    expect(screen.getByText('Layar Tambahan')).toBeDefined()
    expect(
      screen.getByRole('heading', { name: /Kenapa tidak ada biaya bulanan/i }),
    ).toBeDefined()
    expect(screen.queryByText(/Layanan Online/i)).toBeNull()
    expect(screen.getByText('TV 32 Inci')).toBeDefined()
    expect(screen.getByText('TV 43 Inci')).toBeDefined()
    expect(screen.getByText('TV 55 Inci')).toBeDefined()

    expect(screen.getByText('Rp5.490.000')).toBeDefined()
    expect(screen.getByText('Rp6.990.000')).toBeDefined()
    expect(screen.getByText('Rp1.190.000')).toBeDefined()
    expect(screen.getByText('Garansi perangkat 1 tahun')).toBeDefined()
    expect(screen.getByText('Rp9.490.000')).toBeDefined()
    expect(
      screen.getByText(/Bracket dinding & pemasangan di masjid/i),
    ).toBeDefined()
    expect(screen.getByText('SiMasjid Layar')).toBeDefined()
    expect(screen.getByText('Segera Hadir')).toBeDefined()
    expect(screen.getByRole('link', { name: /Daftar Antrean/i })).toBeDefined()
    expect(
      screen.queryByRole('link', { name: /Pesan SiMasjid Layar/i }),
    ).toBeNull()

    const linkWa = screen
      .getAllByRole('link')
      .find((el) =>
        el.getAttribute('href')?.startsWith('https://wa.me/6285342116212'),
      )
    expect(linkWa).toBeDefined()

    // Uji penggantian tema pada pratinjau TV interaktif
    fireEvent.click(screen.getByRole('button', { name: /Raudhah/i }))
    const iframe = screen.getByTitle(/Pratinjau langsung layar SiMasjid TV/i)
    expect(iframe.getAttribute('src')).toBe('/tv?pratinjau=1&tema=raudhah')
  })
})
