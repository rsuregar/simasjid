// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import PaketPage from '#/app/paket/page'

afterEach(() => {
  cleanup()
})

describe('Halaman /paket', () => {
  it('menampilkan paket open source, cloud, STB, bundel TV, dan tautan WA resmi', () => {
    render(<PaketPage />)

    expect(
      screen.getByRole('heading', {
        name: /Ubah TV Masjid Jadi Pusat Informasi/i,
      }),
    ).toBeDefined()
    expect(screen.getByText('Open Source / Self-Host')).toBeDefined()
    expect(screen.getByText('Cloud Terkelola')).toBeDefined()
    expect(screen.getByText('Box / STB Siap Colok')).toBeDefined()
    expect(screen.getByText('TV 32 Inci')).toBeDefined()
    expect(screen.getByText('TV 43 Inci')).toBeDefined()
    expect(screen.getByText('TV 55 Inci')).toBeDefined()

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
