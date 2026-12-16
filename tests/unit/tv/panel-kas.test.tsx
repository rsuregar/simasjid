import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PanelInfo } from '#/components/tv/PanelInfo'
import { TEMA } from '#/lib/tv/tema'

describe('PanelInfo SlideKas', () => {
  it('merender tanggal Jumat, nominal Infaq Jumat ini, dan Saldo kas via formatRupiah', () => {
    render(
      <PanelInfo
        slides={[
          {
            id: 'kas',
            jenis: 'kas',
            data: {
              saldo: 18_450_000,
              infaqJumat: { tanggal: '2026-12-11', jumlah: 1_850_000 },
            },
          },
        ]}
        activeIndex={0}
        nama="Masjid Dzulkifli"
        alamat="Kota Makassar"
        t={TEMA.zaitun}
      />,
    )

    expect(screen.getByTestId('slide-kas')).toBeInTheDocument()
    expect(screen.getByText('Kas masjid')).toBeInTheDocument()
    expect(
      screen.getByText(/Infaq Jumat ini · Jumat, 11 Desember 2026/),
    ).toBeInTheDocument()
    expect(screen.getByText('Rp 1.850.000')).toBeInTheDocument()
    expect(screen.getByText('Saldo kas')).toBeInTheDocument()
    expect(screen.getByText('Rp 18.450.000')).toBeInTheDocument()
  })
})
