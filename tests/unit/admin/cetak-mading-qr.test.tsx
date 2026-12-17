// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KontenCetakKasMading } from '#/app/admin/kas/LembarCetakKas'
import { susunTautanQrPortal } from '#/components/admin/PosterQrPortal'
import type { DataHalamanKas } from '#/lib/kas/baca'

const DATA_KAS_CONTOH: DataHalamanKas = {
  zona: 'Asia/Jakarta',
  hariIni: '2026-12-16',
  bulan: '2026-12',
  bulanTersedia: ['2026-12'],
  tampilkanKasPublik: true,
  tampilkanKasSorotan: false,
  auditSaldoAwal: [],
  pos: [
    {
      id: 1,
      masjidId: 1,
      nama: 'Kas Umum',
      saldoAwal: 10_000_000,
      saldoAwalTanggal: '2026-01-01',
      urutan: 0,
      aktif: true,
      dibuatPada: new Date('2026-01-01T00:00:00Z'),
    },
    {
      id: 2,
      masjidId: 1,
      nama: 'Kas Pembangunan',
      saldoAwal: 5_000_000,
      saldoAwalTanggal: '2026-01-01',
      urutan: 1,
      aktif: true,
      dibuatPada: new Date('2026-01-01T00:00:00Z'),
    },
  ],
  kategori: [],
  ringkasan: {
    bulan: '2026-12',
    pos: [
      {
        posId: 1,
        nama: 'Kas Umum',
        saldoAwal: 10_000_000,
        masuk: 3_500_000,
        keluar: 1_200_000,
        pindahMasuk: 0,
        pindahKeluar: 0,
        saldoAkhir: 12_300_000,
      },
      {
        posId: 2,
        nama: 'Kas Pembangunan',
        saldoAwal: 5_000_000,
        masuk: 2_000_000,
        keluar: 0,
        pindahMasuk: 0,
        pindahKeluar: 0,
        saldoAkhir: 7_000_000,
      },
    ],
    total: {
      saldoAwal: 15_000_000,
      masuk: 5_500_000,
      keluar: 1_200_000,
      saldoAkhir: 19_300_000,
    },
  },
  transaksi: [
    {
      id: 'tx-1',
      tanggal: '2026-12-10',
      jenis: 'masuk',
      posId: 1,
      posNama: 'Kas Umum',
      posTujuanId: null,
      posTujuanNama: null,
      kategoriId: null,
      kategoriNama: null,
      jumlah: 500_000,
      keterangan: 'Infaq dari Bapak Rahasia',
      dibuatOlehNama: 'Bendahara',
      dibuatPadaIso: '2026-12-10T08:00:00.000Z',
      terlambat: false,
      dibatalkan: null,
    },
  ],
}

describe('KontenCetakKasMading', () => {
  it('merender kop masjid, rekap pos, tanda tangan, dan tanpa membocorkan keterangan transaksi', () => {
    const { container } = render(
      <KontenCetakKasMading
        namaMasjid="Masjid Al-Ikhlas"
        alamatMasjid="Jl. Merdeka No. 10"
        data={DATA_KAS_CONTOH}
      />,
    )

    expect(
      screen.getByRole('article', {
        name: 'Laporan Kas Bulanan Masjid Siap Cetak',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('Masjid Al-Ikhlas')).toBeInTheDocument()
    expect(screen.getByText('Jl. Merdeka No. 10')).toBeInTheDocument()
    expect(screen.getByText('Kas Umum')).toBeInTheDocument()
    expect(screen.getByText('Kas Pembangunan')).toBeInTheDocument()
    expect(screen.getByText('Ketua DKM Masjid Al-Ikhlas')).toBeInTheDocument()
    expect(screen.getByText('Bendahara Masjid')).toBeInTheDocument()
    // Zero-PII: keterangan transaksi tidak boleh ikut tercetak di mading
    expect(container.textContent).not.toContain('Bapak Rahasia')
  })
})

describe('susunTautanQrPortal', () => {
  it('menghasilkan tautan root untuk masjid utama dengan kas publik aktif', () => {
    const items = susunTautanQrPortal({ tampilkanKasPublik: true })
    expect(items.map((i) => i.path)).toEqual(['/', '/kajian', '/kas'])
  })

  it('menyembunyikan QR kas bila transparansi kas publik nonaktif', () => {
    const items = susunTautanQrPortal({ tampilkanKasPublik: false })
    expect(items.map((i) => i.path)).toEqual(['/', '/kajian'])
  })

  it('mempertahankan prefix /m/[slug] untuk masjid sekunder', () => {
    const items = susunTautanQrPortal({
      slugMasjid: 'masjid-al-falah',
      tampilkanKasPublik: true,
    })
    expect(items.map((i) => i.path)).toEqual([
      '/m/masjid-al-falah',
      '/m/masjid-al-falah/kajian',
      '/m/masjid-al-falah/kas',
    ])
  })
})
