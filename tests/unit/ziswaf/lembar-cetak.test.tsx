// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KontenCetakZiswaf } from '#/app/admin/ziswaf/LembarCetakZiswaf'

describe('KontenCetakZiswaf (@media print)', () => {
  it('merender tanda terima zakat lengkap dengan nomor bukti dan tanda tangan', () => {
    render(
      <KontenCetakZiswaf
        dokumen={{
          jenis: 'kuitansi_zakat',
          namaMasjid: 'Masjid Dzulkifli',
          namaPeriode: 'Ramadan 1448 H',
          terima: {
            id: 7,
            jenis: 'fitrah',
            bentuk: 'beras',
            namaMuzakki: 'Bpk. Ahmad Fauzi',
            jumlahJiwa: 4,
            beratBerasGram: 10_000,
            nominalRp: 0,
            tanggal: '2026-12-16',
            catatan: 'Titipan keluarga',
            dicatatOlehNama: 'Ust. Amil',
            dibatalkan: false,
            alasanBatal: null,
          },
        }}
      />,
    )

    expect(screen.getByText('ZKT-0007')).toBeInTheDocument()
    expect(screen.getAllByText('Bpk. Ahmad Fauzi').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('10 kg')).toBeInTheDocument()
    expect(screen.getByText('4 jiwa')).toBeInTheDocument()
    expect(screen.getByText('Ust. Amil')).toBeInTheDocument()
  })

  it('merender kupon daging kurban berurutan sesuai jumlah paket dan membatasi maks 100 kupon', () => {
    const { rerender } = render(
      <KontenCetakZiswaf
        dokumen={{
          jenis: 'kupon_kurban',
          namaMasjid: 'Masjid Dzulkifli',
          namaPeriode: 'Idul Adha 1448 H',
          distribusi: {
            id: 3,
            kelompokPenerima: 'Warga RT 01',
            jumlahPaket: 4,
            estimasiGramPerPaket: 1500,
            status: 'terjadwal',
            catatan: null,
          },
        }}
      />,
    )

    expect(screen.getByText('KBN-03-001')).toBeInTheDocument()
    expect(screen.getByText('KBN-03-004')).toBeInTheDocument()
    expect(screen.getAllByText('Kupon Daging Kurban')).toHaveLength(4)

    rerender(
      <KontenCetakZiswaf
        dokumen={{
          jenis: 'kupon_kurban',
          namaMasjid: 'Masjid Dzulkifli',
          namaPeriode: 'Idul Adha 1448 H',
          distribusi: {
            id: 9,
            kelompokPenerima: 'Warga RW 05',
            jumlahPaket: 150,
            estimasiGramPerPaket: 1200,
            status: 'terjadwal',
            catatan: null,
          },
        }}
      />,
    )

    expect(screen.getAllByText('Kupon Daging Kurban')).toHaveLength(100)
    expect(screen.getByText(/Menampilkan 100 kupon pertama/)).toBeInTheDocument()
  })
})
