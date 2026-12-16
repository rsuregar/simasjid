import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RemoteClient } from '#/app/remote/RemoteClient'

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string
    children: React.ReactNode
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe('RemoteClient PWA (/remote)', () => {
  it('menampilkan form masuk inline bila pengguna belum login', () => {
    render(<RemoteClient penggunaAwal={null} namaMasjid="Masjid Al Akhyar" />)
    expect(screen.getByText('SiMasjid Remote')).toBeInTheDocument()
    expect(screen.getByLabelText('Email pengurus')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Masuk ke Remote' }),
    ).toBeInTheDocument()
  })

  it('menolak pengguna bendahara murni dengan pesan akses terbatas', () => {
    render(
      <RemoteClient
        penggunaAwal={{
          id: 'u-b',
          nama: 'Bendahara',
          email: 'bendahara@masjid.id',
          peran: ['bendahara'],
          diizinkan: false,
          adalahAdmin: false,
        }}
        namaMasjid="Masjid Al Akhyar"
      />,
    )
    expect(screen.getByText('Akses terbatas')).toBeInTheDocument()
    expect(screen.getByText(/khusus untuk peran/i)).toBeInTheDocument()
  })

  it('menampilkan kontrol remote dan tombol hubungkan TV untuk admin/editor', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          perangkat: [],
          masjid: {
            nama: 'Masjid Al Akhyar',
            alamat: 'Makassar',
            zonaWaktu: 'Asia/Makassar',
            tema: 'zaitun',
          },
          waktuServerMs: Date.now(),
          keadaanLayar: 'normal',
          terkunciSalat: false,
          daruratAktif: null,
          siaranMurottal: null,
        }),
      })),
    )

    render(
      <RemoteClient
        penggunaAwal={{
          id: 'u-a',
          nama: 'Admin',
          email: 'admin@masjid.id',
          peran: ['admin'],
          diizinkan: true,
          adalahAdmin: true,
        }}
        namaMasjid="Masjid Al Akhyar"
      />,
    )

    expect(screen.getByText('Perangkat TV Masjid')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Hubungkan TV/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Putar \/ Jeda/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Darurat' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Diagnostik' }),
    ).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
