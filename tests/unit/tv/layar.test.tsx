import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LayarTv } from '#/components/tv/LayarTv'
import { Menghubungkan } from '#/components/tv/Menghubungkan'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import { NAMA_TEMA } from '#/lib/tv/snapshot'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { TEMA, temaAtauBawaan } from '#/lib/tv/tema'
import { keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

const ZONA: ZonaWaktu = 'Asia/Makassar'

function buatHari(
  tanggal: string,
  tambahan: Partial<JadwalHari> = {},
): JadwalHari {
  return {
    tanggal,
    imsak: '04:12',
    subuh: '04:22',
    terbit: '05:40',
    dhuha: '06:05',
    dzuhur: '11:58',
    ashar: '15:22',
    maghrib: '18:12',
    isya: '19:27',
    sumber: 'kemenag',
    ...tambahan,
  }
}

function buatSnapshot(tambahan: Partial<TvSnapshot> = {}): TvSnapshot {
  return {
    versi: 1,
    generatedAt: '2026-12-10T00:00:00.000Z',
    masjid: {
      nama: 'Masjid Al Akhyar',
      alamat: 'Kota Makassar, Sulawesi Selatan',
      lat: -5.147665,
      lng: 119.432732,
      zonaWaktu: ZONA,
      koreksiHijriah: 0,
      tema: 'zaitun',
      ...tambahan.masjid,
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: 'Kajian Subuh setiap Ahad bersama Ust. Syamsul Bahri',
      ...tambahan.pengaturan,
    },
    jadwal: tambahan.jadwal ?? [
      buatHari('2026-12-09', { isya: '19:25' }),
      buatHari('2026-12-10'),
      buatHari('2026-12-11'),
      buatHari('2026-12-12'),
    ],
    ramadan: tambahan.ramadan ?? null,
  }
}

describe('LayarTv', () => {
  it('merender keadaan normal Kamis 2026-12-10 14:36:12 dengan lookup berdasarkan tanggal (bukan indeks 0)', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('14:36')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('Menuju Ashar')).toBeInTheDocument()
    expect(screen.getByText('45:48')).toBeInTheDocument()
    expect(screen.getByText('Kamis, 10 Desember 2026')).toBeInTheDocument()
    expect(screen.getByText('1 Rajab 1448 H')).toBeInTheDocument()

    const ashar = screen.getByTestId('sel-jadwal-ashar')
    expect(within(ashar).getByText('Berikutnya')).toBeInTheDocument()

    expect(screen.getByTestId('sel-jadwal-subuh')).toHaveAttribute(
      'data-lewat',
      'true',
    )
    expect(screen.getByTestId('sel-jadwal-terbit')).toHaveAttribute(
      'data-lewat',
      'true',
    )
    expect(screen.getByTestId('sel-jadwal-dzuhur')).toHaveAttribute(
      'data-lewat',
      'true',
    )
    expect(screen.getByTestId('sel-jadwal-maghrib')).not.toHaveAttribute(
      'data-lewat',
      'true',
    )
    expect(screen.getByTestId('sel-jadwal-isya')).not.toHaveAttribute(
      'data-lewat',
      'true',
    )
  })

  it('merender keadaan menjelang pada 15:14:48', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '15:14:48', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('Adzan Ashar dalam')).toBeInTheDocument()
    expect(screen.getByText('07:12')).toBeInTheDocument()
  })

  it('merender setelah Isya 19:52:00 menunjuk Subuh besok dan menandai lima sel lain lewat', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '19:52:00', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('Menuju Subuh')).toBeInTheDocument()
    expect(screen.getByText('08:30:00')).toBeInTheDocument()

    const subuh = screen.getByTestId('sel-jadwal-subuh')
    expect(within(subuh).getByText('Besok')).toBeInTheDocument()
    expect(within(subuh).getByText('Besok · Iqamah 04:32')).toBeInTheDocument()
    expect(subuh).not.toHaveAttribute('data-lewat', 'true')

    for (const w of ['terbit', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
      expect(screen.getByTestId(`sel-jadwal-${w}`)).toHaveAttribute(
        'data-lewat',
        'true',
      )
    }
  })

  it('merender layar iqamah Maghrib pada 18:15:20', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '18:15:20', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(
      screen.getByText('Adzan Maghrib telah berkumandang'),
    ).toBeInTheDocument()
    expect(screen.getByText('Iqamah dalam')).toBeInTheDocument()
    expect(screen.getByText('03:40')).toBeInTheDocument()
    expect(screen.getByText('Adzan 18:12')).toBeInTheDocument()
    expect(screen.getByText('Iqamah 18:19')).toBeInTheDocument()
  })

  it('merender layar iqamah Isya pada 19:31:05', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '19:31:05', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('Iqamah dalam')).toBeInTheDocument()
    expect(screen.getByText('05:55')).toBeInTheDocument()
  })

  it('merender layar redup salat Isya pada 19:40:00', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '19:40:00', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(
      screen.getByText('Salat Isya sedang berlangsung'),
    ).toBeInTheDocument()
  })

  it('merender layar redup Khutbah Jumat pada Jumat 2026-12-11 12:14:00', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-11', '12:14:00', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(
      screen.getByText('Khutbah Jumat sedang berlangsung'),
    ).toBeInTheDocument()
  })

  it('menampilkan 7 sel dengan Imsak di awal saat Ramadan aktif', () => {
    const snap = buatSnapshot({
      ramadan: {
        mulai: '2026-12-01',
        selesai: '2026-12-30',
        perkiraan: false,
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    const daftarSel = screen.getAllByTestId(/^sel-jadwal-/)
    expect(daftarSel).toHaveLength(7)
    expect(within(daftarSel[0]).getByText('Imsak')).toBeInTheDocument()
  })

  it('menyembunyikan ticker saat runningText kosong', () => {
    const snap = buatSnapshot({
      pengaturan: {
        iqamahMenit: IQAMAH_DEFAULT,
        durasiSalatMenit: 10,
        durasiJumatMenit: 45,
        runningText: '',
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.queryByTestId('tv-ticker')).not.toBeInTheDocument()
    expect(screen.queryByText('INFO')).not.toBeInTheDocument()
  })

  it('menampilkan label status offline saat basi disetel', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={{ sejak: '14:02' }} />)

    expect(screen.getByText('Offline · data per 14:02')).toBeInTheDocument()
  })

  it('memotong nama masjid panjang dengan text-overflow ellipsis', () => {
    const namaPanjang =
      'Masjid Besar Al Akhyar Makassar Sulawesi Selatan Indonesia Raya'
    const snap = buatSnapshot({
      masjid: {
        nama: namaPanjang,
        alamat: 'Kota Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: ZONA,
        koreksiHijriah: 0,
        tema: 'zaitun',
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    const heading = screen.getByRole('heading', { name: namaPanjang })
    expect(heading).toHaveStyle({ textOverflow: 'ellipsis' })
  })

  it('menerapkan kelima tema dan fallback ke zaitun untuk nama tema tak dikenal', () => {
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    for (const nama of NAMA_TEMA) {
      const snap = buatSnapshot({
        masjid: {
          nama: 'Masjid Al Akhyar',
          alamat: 'Makassar',
          lat: -5.147665,
          lng: 119.432732,
          zonaWaktu: ZONA,
          koreksiHijriah: 0,
          tema: nama,
        },
      })
      const { unmount } = render(
        <LayarTv snapshot={snap} nowMs={nowMs} basi={null} />,
      )
      const kanvas = screen.getByTestId('tv-kanvas')
      const referensi = document.createElement('div')
      referensi.style.background = TEMA[nama].bg
      expect(kanvas.style.background).not.toBe('')
      expect(kanvas.style.background).toBe(referensi.style.background)
      unmount()
    }

    expect(temaAtauBawaan('foto')).toBe(TEMA.zaitun)
    expect(temaAtauBawaan('kobalt')).toBe(TEMA.kobalt)

    const snapFoto = buatSnapshot({
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: ZONA,
        koreksiHijriah: 0,
        tema: 'foto' as unknown as 'zaitun',
      },
    })
    render(<LayarTv snapshot={snapFoto} nowMs={nowMs} basi={null} />)
    const referensiZaitun = document.createElement('div')
    referensiZaitun.style.background = TEMA.zaitun.bg
    expect(screen.getByTestId('tv-kanvas').style.background).toBe(
      referensiZaitun.style.background,
    )
  })

  it('menampilkan sel Jumat dan Khutbah pada hari Jumat sebelum Dzuhur', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-11', '09:00:00', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    const selJumat = screen.getByTestId('sel-jadwal-dzuhur')
    expect(within(selJumat).getByText('Jumat')).toBeInTheDocument()
    expect(within(selJumat).getByText('Khutbah 11:58')).toBeInTheDocument()
  })

  it('tetap menampilkan status offline meski runningText kosong', () => {
    const snap = buatSnapshot({
      pengaturan: {
        iqamahMenit: IQAMAH_DEFAULT,
        durasiSalatMenit: 10,
        durasiJumatMenit: 45,
        runningText: '',
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={{ sejak: '14:02' }} />)

    expect(screen.queryByTestId('tv-ticker')).not.toBeInTheDocument()
    expect(screen.getByText('Offline · data per 14:02')).toBeInTheDocument()
  })

  it('menampilkan Menghubungkan saat jadwal hariIni atau besok tidak ditemukan', () => {
    const snap = buatSnapshot({
      jadwal: [buatHari('2026-12-08'), buatHari('2026-12-09')],
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('Menghubungkan ke server…')).toBeInTheDocument()
  })

  it('Menghubungkan menampilkan petunjuk dan URL saat diminta', () => {
    render(
      <Menghubungkan
        tampilkanPetunjuk
        url="https://masjid.example.com/setup"
      />,
    )

    expect(screen.getByText('Menghubungkan ke server…')).toBeInTheDocument()
    expect(
      screen.getByText('https://masjid.example.com/setup'),
    ).toBeInTheDocument()
  })
})
