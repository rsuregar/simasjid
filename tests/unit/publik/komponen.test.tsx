import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BerandaPublikView } from '#/components/publik/BerandaPublikView'
import { LaporanKasPublikView } from '#/components/publik/LaporanKasPublikView'
import type { LaporanKasPublik } from '#/lib/kas/publik'
import type { BerandaPublik } from '#/lib/publik/beranda'

const BERANDA_CONTOH: BerandaPublik = {
  masjid: {
    nama: 'Masjid Dzulkifli',
    alamat: 'Jl. Poros Al Akhyar',
    kabkota: 'Kota Makassar',
    zonaWaktu: 'Asia/Makassar',
    koreksiHijriah: 0,
    iqamahMenit: { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 },
  },
  hariIni: '2026-12-16',
  jadwal: [
    {
      tanggal: '2026-12-16',
      imsak: '04:11',
      subuh: '04:21',
      terbit: '05:40',
      dhuha: '06:09',
      dzuhur: '11:59',
      ashar: '15:25',
      maghrib: '18:12',
      isya: '19:27',
      sumber: 'kemenag',
    },
    {
      tanggal: '2026-12-17',
      imsak: '04:12',
      subuh: '04:22',
      terbit: '05:41',
      dhuha: '06:10',
      dzuhur: '12:00',
      ashar: '15:26',
      maghrib: '18:13',
      isya: '19:28',
      sumber: 'kemenag',
    },
  ],
  petugasJumat: {
    tanggal: '2026-12-18',
    khatib: 'Ust. Abdullah',
    imam: 'Ust. Syamsul',
    muadzin: 'Rahmat',
    tema: 'Menjaga Amanah',
  },
  agenda: [
    {
      id: 1,
      judul: 'Kajian Tafsir',
      mulai: '2026-12-20T10:30:00.000Z',
      selesai: null,
      pemateri: 'Ust. Khalid',
      tempat: 'Ruang Utama',
    },
  ],
  kas: {
    bulan: '2026-12',
    saldo: 18_450_000,
    masuk: 6_200_000,
    keluar: 2_150_000,
    infaqJumat: { tanggal: '2026-12-11', jumlah: 1_850_000 },
  },
}

const LAPORAN_CONTOH: LaporanKasPublik = {
  bulan: '2026-12',
  bulanTersedia: ['2026-11', '2026-12'],
  ringkasan: {
    bulan: '2026-12',
    pos: [
      {
        posId: 1,
        nama: 'Kas Umum',
        saldoAwal: 9_800_000,
        masuk: 3_700_000,
        keluar: 650_000,
        pindahMasuk: 0,
        pindahKeluar: 0,
        saldoAkhir: 12_850_000,
      },
    ],
    total: {
      saldoAwal: 9_800_000,
      masuk: 3_700_000,
      keluar: 650_000,
      saldoAkhir: 12_850_000,
    },
  },
  kategoriPerPos: [
    {
      posId: 1,
      nama: 'Kas Umum',
      masuk: [{ kategoriId: 1, nama: 'Infaq Jumat', jumlah: 3_700_000 }],
      keluar: [{ kategoriId: 2, nama: 'Listrik & Air', jumlah: 650_000 }],
    },
  ],
  diperbaruiPada: '2026-12-16',
}

describe('Komponen publik', () => {
  it('BerandaPublikView menampilkan label Berikutnya dan ringkasan kas saat kas aktif', () => {
    render(
      <BerandaPublikView
        data={BERANDA_CONTOH}
        berikut={{ waktu: 'ashar', besok: false }}
      />,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Masjid Dzulkifli' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Berikutnya').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Rp 18.450.000')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Lihat laporan lengkap' }),
    ).toHaveAttribute('href', '/kas')
    const mobileNav = within(
      screen.getByRole('navigation', { name: 'Pintasan cepat portal seluler' }),
    )
    expect(
      mobileNav.getByRole('link', { name: 'Kajian & Acara' }),
    ).toHaveAttribute('href', '/kajian')
    expect(
      mobileNav.getByRole('link', { name: 'Laporan kas' }),
    ).toHaveAttribute('href', '/kas')
    expect(mobileNav.getByRole('link', { name: 'Layar TV' })).toHaveAttribute(
      'href',
      '/tv',
    )

    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'Layar TV' })).toHaveAttribute(
      'href',
      '/tv',
    )
    expect(
      footer.getByRole('link', { name: 'Masuk pengurus' }),
    ).toHaveAttribute('href', '/masuk')
  })

  it('BerandaPublikView menampilkan (besok) setelah Isya dan menyembunyikan seksi kas saat null', () => {
    render(
      <BerandaPublikView
        data={{
          ...BERANDA_CONTOH,
          kas: null,
          petugasJumat: null,
          agenda: [],
        }}
        berikut={{ waktu: 'subuh', besok: true }}
      />,
    )

    expect(
      screen.getAllByText(/Berikutnya \(besok\)/).length,
    ).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Belum ada petugas')).toBeInTheDocument()
    expect(screen.getByText('Belum ada agenda')).toBeInTheDocument()
    expect(screen.queryByText('Kas bulan ini')).not.toBeInTheDocument()
  })

  it('LaporanKasPublikView menampilkan pesan khusus saat laporan null', () => {
    render(
      <LaporanKasPublikView namaMasjid="Masjid Dzulkifli" laporan={null} />,
    )

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kas' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Laporan kas tidak dipublikasikan/),
    ).toBeInTheDocument()
  })

  it('LaporanKasPublikView merender tabel ber-caption & scope header tanpa membocorkan keterangan', () => {
    const { container } = render(
      <LaporanKasPublikView
        namaMasjid="Masjid Dzulkifli"
        laporan={LAPORAN_CONTOH}
      />,
    )

    const tabel = screen.getByRole('table')
    expect(within(tabel).getByText('Saldo awal')).toHaveAttribute(
      'scope',
      'row',
    )
    expect(within(tabel).getByText('Pos & kategori')).toHaveAttribute(
      'scope',
      'col',
    )
    expect(container.querySelector('caption')?.textContent).toContain(
      'Kas Umum',
    )
    expect(
      screen.getByText(/Diperbarui Rabu, 16 Desember 2026/),
    ).toBeInTheDocument()
    expect(container.innerHTML).not.toContain('Hamba Allah')
  })

  it('BerandaPublikView menjaga tautan tetap dalam lingkup slug multi-masjid', () => {
    render(
      <BerandaPublikView
        data={BERANDA_CONTOH}
        berikut={{ waktu: 'ashar', besok: false }}
        slugMasjid="masjid-al-falah"
      />,
    )

    expect(
      screen.getByRole('link', { name: 'Lihat laporan lengkap' }),
    ).toHaveAttribute('href', '/m/masjid-al-falah/kas')

    const nav = within(
      screen.getByRole('navigation', { name: 'Navigasi beranda publik' }),
    )
    expect(nav.getByRole('link', { name: 'Kajian & Acara' })).toHaveAttribute(
      'href',
      '/m/masjid-al-falah/kajian',
    )
    expect(nav.getByRole('link', { name: 'Laporan kas' })).toHaveAttribute(
      'href',
      '/m/masjid-al-falah/kas',
    )
    expect(nav.getByRole('link', { name: 'Layar TV' })).toHaveAttribute(
      'href',
      '/tv/masjid-al-falah',
    )

    const mobileNav = within(
      screen.getByRole('navigation', { name: 'Pintasan cepat portal seluler' }),
    )
    expect(
      mobileNav.getByRole('link', { name: 'Kajian & Acara' }),
    ).toHaveAttribute('href', '/m/masjid-al-falah/kajian')
    expect(
      mobileNav.getByRole('link', { name: 'Laporan kas' }),
    ).toHaveAttribute('href', '/m/masjid-al-falah/kas')
    expect(mobileNav.getByRole('link', { name: 'Layar TV' })).toHaveAttribute(
      'href',
      '/tv/masjid-al-falah',
    )

    const footer = within(screen.getByRole('contentinfo'))
    expect(footer.getByRole('link', { name: 'Layar TV' })).toHaveAttribute(
      'href',
      '/tv/masjid-al-falah',
    )
    expect(
      footer.getByRole('link', { name: 'Kajian & Acara' }),
    ).toHaveAttribute('href', '/m/masjid-al-falah/kajian')
    expect(footer.getByRole('link', { name: 'Laporan kas' })).toHaveAttribute(
      'href',
      '/m/masjid-al-falah/kas',
    )
  })

  it('LaporanKasPublikView menjaga tombol kembali dan form bulan tetap pada slug masjid', () => {
    const { container, rerender } = render(
      <LaporanKasPublikView
        namaMasjid="Masjid Al-Falah"
        laporan={LAPORAN_CONTOH}
        berandaHref="/m/masjid-al-falah"
        kasHref="/m/masjid-al-falah/kas"
      />,
    )

    expect(
      screen.getByRole('link', { name: /Kembali ke Beranda Masjid Al-Falah/ }),
    ).toHaveAttribute('href', '/m/masjid-al-falah')
    expect(container.querySelector('form')).toHaveAttribute(
      'action',
      '/m/masjid-al-falah/kas',
    )

    rerender(
      <LaporanKasPublikView
        namaMasjid="Masjid Al-Falah"
        laporan={null}
        berandaHref="/m/masjid-al-falah"
        kasHref="/m/masjid-al-falah/kas"
      />,
    )
    expect(
      screen.getByRole('link', { name: 'Kembali ke beranda' }),
    ).toHaveAttribute('href', '/m/masjid-al-falah')
  })

  it('BerandaPublikView menampilkan ringkasan aset wakaf bila tersedia', () => {
    render(
      <BerandaPublikView
        data={{
          ...BERANDA_CONTOH,
          wakafPublik: [
            {
              id: 1,
              kode: 'INV-001',
              nama: 'Karpet Sajadah Turki',
              kategori: 'karpet_ibadah',
              jumlah: 8,
              satuan: 'gulung',
              kondisi: 'baik',
              lokasi: 'Ruang Utama',
            },
          ],
        }}
        berikut={{ waktu: 'ashar', besok: false }}
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Aset Wakaf Masjid' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Karpet Sajadah Turki')).toBeInTheDocument()
    expect(screen.getByText('INV-001')).toBeInTheDocument()
  })
})
