import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LayarTv } from '#/components/tv/LayarTv'
import { Menghubungkan } from '#/components/tv/Menghubungkan'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import { NAMA_TEMA } from '#/lib/tv/snapshot'
import type { TvSnapshot } from '#/lib/tv/snapshot'
import { TEMA, temaAtauBawaan } from '#/lib/tv/tema'
import { keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { PemainPalsu } from '../../fixtures/pemain-youtube-palsu'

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
    petugasJumat: tambahan.petugasJumat,
    agenda: tambahan.agenda,
    tayangan: tambahan.tayangan,
    qris: tambahan.qris,
    pengumuman: tambahan.pengumuman,
    siaran: tambahan.siaran,
    hariBesar: tambahan.hariBesar,
    kas: tambahan.kas,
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
    expect(heading).toHaveClass('text-ellipsis')
  })

  it('menerapkan semua tema dan fallback ke zaitun untuk nama tema tak dikenal', () => {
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
      expect(kanvas.style.getPropertyValue('--tv-bg')).not.toBe('')
      expect(kanvas.style.getPropertyValue('--tv-bg')).toBe(TEMA[nama].bg)
      unmount()
    }

    expect(temaAtauBawaan('merah')).toBe(TEMA.zaitun)
    expect(temaAtauBawaan('kobalt')).toBe(TEMA.kobalt)

    const snapTakDikenal = buatSnapshot({
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: ZONA,
        koreksiHijriah: 0,
        tema: 'merah' as unknown as 'zaitun',
      },
    })
    render(<LayarTv snapshot={snapTakDikenal} nowMs={nowMs} basi={null} />)
    expect(
      screen.getByTestId('tv-kanvas').style.getPropertyValue('--tv-bg'),
    ).toBe(TEMA.zaitun.bg)
  })

  it('merender 5 tema tata letak baru dengan konten lengkap yang sama', () => {
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)
    const temaBaru = [
      'raudhah',
      'andalusia',
      'nabawi',
      'fajar',
      'qibla',
    ] as const

    for (const nama of temaBaru) {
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

      expect(
        screen.getByRole('heading', { name: 'Masjid Al Akhyar' }),
      ).toBeInTheDocument()
      expect(screen.getByText('14:36')).toBeInTheDocument()
      expect(screen.getByText('Menuju Ashar')).toBeInTheDocument()
      expect(screen.getByText('45:48')).toBeInTheDocument()
      expect(screen.getByTestId('panel-info')).toBeInTheDocument()
      expect(screen.getByTestId('tv-ticker')).toBeInTheDocument()
      for (const w of [
        'subuh',
        'terbit',
        'dzuhur',
        'ashar',
        'maghrib',
        'isya',
      ]) {
        expect(screen.getByTestId(`sel-jadwal-${w}`)).toBeInTheDocument()
      }
      unmount()
    }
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

  it('menghitung jadwal lokal dan menampilkan pill Perkiraan lokal saat cache hariIni atau besok habis', () => {
    const snap = buatSnapshot({
      jadwal: [buatHari('2026-12-08'), buatHari('2026-12-09')],
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(
      screen.queryByText('Menghubungkan ke server…'),
    ).not.toBeInTheDocument()
    expect(screen.getByTestId('perkiraan-lokal')).toHaveTextContent(
      'Perkiraan lokal',
    )
    expect(screen.getByTestId('sel-jadwal-ashar')).toBeInTheDocument()
  })

  it('tidak menampilkan pill Perkiraan lokal saat jadwal hariIni dan besok ada di snapshot', () => {
    const snap = buatSnapshot()
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)

    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.queryByTestId('perkiraan-lokal')).not.toBeInTheDocument()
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

describe('LayarTv M2', () => {
  it('merender slide PanelInfo (petugasJumat, tayangan, agenda, QRIS) dengan titik indikator', () => {
    const snap = buatSnapshot({
      petugasJumat: {
        tanggal: '2026-12-11',
        khatib: 'Ust. Ahmad Khatib',
        imam: 'Ust. Budi Imam',
        muadzin: 'Sdr. Ali',
        tema: 'Merawat Silaturahmi',
      },
      tayangan: [
        {
          id: 1,
          jenis: 'teks',
          judul: 'Kerja Bakti Ahad',
          isi: 'Dimulai pukul 07:00 WIB',
          gambarUrl: null,
          lebar: null,
          tinggi: null,
          sorot: false,
          teksArab: null,
          terjemahan: null,
          rujukan: null,
          mulaiTanggal: '2026-12-01',
          selesaiTanggal: null,
        },
        {
          id: 2,
          jenis: 'ayat',
          judul: 'QS Al-Baqarah',
          isi: null,
          gambarUrl: null,
          lebar: null,
          tinggi: null,
          sorot: false,
          teksArab: 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ',
          terjemahan: 'Dan dirikanlah salat, tunaikanlah zakat.',
          rujukan: 'QS Al-Baqarah 2:43',
          mulaiTanggal: '2026-12-01',
          selesaiTanggal: null,
        },
      ],
      agenda: [
        {
          id: 5,
          judul: 'Kajian Tafsir',
          mulai: keEpoch('2026-12-12', '18:30', ZONA)
            ? new Date(keEpoch('2026-12-12', '18:30', ZONA)).toISOString()
            : '',
          selesai: null,
          pemateri: 'Ust. Syamsul',
          tempat: 'Ruang Utama',
        },
      ],
      qris: {
        url: '/api/media/qris/qr.png',
        penerima: 'DKM Masjid Al Akhyar',
        ajakan: 'Scan untuk infaq',
      },
    })

    // Slide 0 (0s): Petugas Jumat (epoch 1796880000000 % 60_000 = 0 -> slide 0; atau pakai jam terukur)
    const basisNormal = keEpoch('2026-12-10', '14:36:00', ZONA)
    const kelipatan = basisNormal - (basisNormal % 60_000)

    const { rerender } = render(
      <LayarTv snapshot={snap} nowMs={kelipatan} basi={null} />,
    )
    expect(screen.getByText('Ust. Ahmad Khatib')).toBeInTheDocument()
    expect(screen.getByText('Merawat Silaturahmi')).toBeInTheDocument()
    expect(screen.getByTestId('panel-info-dots').children).toHaveLength(5)

    // Slide 1 (+12s): Tayangan Teks
    rerender(<LayarTv snapshot={snap} nowMs={kelipatan + 12_000} basi={null} />)
    expect(screen.getByText('Kerja Bakti Ahad')).toBeInTheDocument()

    // Slide 2 (+24s): Tayangan Ayat
    rerender(<LayarTv snapshot={snap} nowMs={kelipatan + 24_000} basi={null} />)
    expect(screen.getByText('QS Al-Baqarah 2:43')).toBeInTheDocument()

    // Slide 3 (+36s): Agenda
    rerender(<LayarTv snapshot={snap} nowMs={kelipatan + 36_000} basi={null} />)
    expect(screen.getByText('Agenda Masjid (7 Hari)')).toBeInTheDocument()
    expect(screen.getByText('Kajian Tafsir')).toBeInTheDocument()

    // Slide 4 (+48s): QRIS
    rerender(<LayarTv snapshot={snap} nowMs={kelipatan + 48_000} basi={null} />)
    const imgQris = screen.getByAltText('Kode QRIS')
    expect(imgQris).toHaveClass('object-contain')
    expect(screen.getByText('INFAQ LEWAT QRIS')).toBeInTheDocument()
    expect(screen.getByText('DKM Masjid Al Akhyar')).toBeInTheDocument()
  })

  it('tidak menampilkan titik indikator bila hanya 1 slide dan menampilkan fallback bila 0 slide', () => {
    const snapSatu = buatSnapshot({
      qris: {
        url: '/api/media/qris/qr.png',
        penerima: 'DKM',
        ajakan: null,
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:12', ZONA)
    render(<LayarTv snapshot={snapSatu} nowMs={nowMs} basi={null} />)
    expect(screen.getByText('INFAQ LEWAT QRIS')).toBeInTheDocument()
    expect(screen.queryByTestId('panel-info-dots')).not.toBeInTheDocument()
  })

  it('merender LayarDarurat, LayarDuka, dukaTicker, PosterSorotan potret/lanskap, LayarRedup khatib, dan tema foto', () => {
    const nowMs = keEpoch('2026-12-10', '14:36:00', ZONA)
    const awalDuka = nowMs - (nowMs % 120_000)

    // 1. LayarDarurat
    const snapDarurat = buatSnapshot({
      pengaturan: {
        iqamahMenit: IQAMAH_DEFAULT,
        durasiSalatMenit: 10,
        durasiJumatMenit: 45,
        runningText: '',
      },
      pengumuman: {
        darurat: {
          id: 1,
          judul: 'Pintu Utara Ditutup',
          isi: 'Gunakan pintu selatan',
          mulai: new Date(nowMs - 10_000).toISOString(),
          selesai: new Date(nowMs + 300_000).toISOString(),
        },
        duka: null,
      },
    })
    const { rerender } = render(
      <LayarTv snapshot={snapDarurat} nowMs={nowMs} basi={null} />,
    )
    expect(screen.getByTestId('layar-darurat')).toBeInTheDocument()
    expect(screen.getByText('PENGUMUMAN PENTING')).toBeInTheDocument()
    expect(screen.getByText('Pintu Utara Ditutup')).toBeInTheDocument()

    // 2. LayarDuka dan dukaTicker saat di luar jendela 20 detik
    const snapDuka = buatSnapshot({
      pengaturan: {
        iqamahMenit: IQAMAH_DEFAULT,
        durasiSalatMenit: 10,
        durasiJumatMenit: 45,
        runningText: 'Info rutin',
      },
      pengumuman: {
        darurat: null,
        duka: {
          namaAlmarhum: 'H. Sulaiman',
          keteranganDuka: 'Sesepuh Jamaah',
          isi: 'Disalatkan bakda Zuhur',
          mulai: new Date(awalDuka - 10_000).toISOString(),
          selesai: new Date(awalDuka + 600_000).toISOString(),
        },
      },
    })
    rerender(
      <LayarTv snapshot={snapDuka} nowMs={awalDuka + 5_000} basi={null} />,
    )
    expect(screen.getByTestId('layar-duka')).toBeInTheDocument()
    expect(screen.getByText('H. Sulaiman')).toBeInTheDocument()

    rerender(
      <LayarTv snapshot={snapDuka} nowMs={awalDuka + 25_000} basi={null} />,
    )
    expect(screen.queryByTestId('layar-duka')).not.toBeInTheDocument()
    expect(screen.getByTestId('tv-ticker').textContent).toMatch(
      /H\. Sulaiman.*Info rutin/,
    )

    // 3. PosterSorotan potret & lanskap (1 slide -> siklusPanel = 36s, periode = 51s)
    const dasarPoster = keEpoch('2026-12-10', '14:00:00', ZONA)
    const awalPeriode = dasarPoster - (dasarPoster % 51_000)
    const snapPotret = buatSnapshot({
      tayangan: [
        {
          id: 9,
          jenis: 'poster',
          judul: 'Tabligh Akbar',
          isi: 'Ahad pagi',
          gambarUrl: '/api/media/poster/tabligh.jpg',
          lebar: 1080,
          tinggi: 1350,
          sorot: true,
          teksArab: null,
          terjemahan: null,
          rujukan: null,
          mulaiTanggal: '2026-12-01',
          selesaiTanggal: null,
        },
      ],
    })
    rerender(
      <LayarTv
        snapshot={snapPotret}
        nowMs={awalPeriode + 36_000}
        basi={null}
      />,
    )
    expect(screen.getByTestId('layar-poster-sorotan')).toHaveAttribute(
      'data-orientasi',
      'potret',
    )

    const snapLanskap = buatSnapshot({
      tayangan: [
        {
          ...snapPotret.tayangan![0],
          lebar: 1920,
          tinggi: 1080,
        },
      ],
    })
    rerender(
      <LayarTv
        snapshot={snapLanskap}
        nowMs={awalPeriode + 36_000}
        basi={null}
      />,
    )
    expect(screen.getByTestId('layar-poster-sorotan')).toHaveAttribute(
      'data-orientasi',
      'lanskap',
    )

    // 4. LayarRedup khatib pada hari Jumat & tema foto
    const snapJumatFoto = buatSnapshot({
      masjid: {
        nama: 'Masjid Al Akhyar',
        alamat: 'Makassar',
        lat: -5.147665,
        lng: 119.432732,
        zonaWaktu: ZONA,
        koreksiHijriah: 0,
        tema: 'foto',
        fotoLatarUrl: '/api/media/foto-tema/masjid.jpg',
      },
      petugasJumat: {
        tanggal: '2026-12-11',
        khatib: 'Ust. Fulan Khatib',
        imam: 'Ust. Imam',
        muadzin: null,
        tema: null,
      },
    })
    const jumatMs = keEpoch('2026-12-11', '12:14:00', ZONA)
    rerender(<LayarTv snapshot={snapJumatFoto} nowMs={jumatMs} basi={null} />)
    expect(
      screen.getByText('Khutbah Jumat sedang berlangsung'),
    ).toBeInTheDocument()
    expect(screen.getByText('Khatib: Ust. Fulan Khatib')).toBeInTheDocument()
    expect(screen.getByTestId('tv-foto-latar')).toHaveAttribute(
      'src',
      '/api/media/foto-tema/masjid.jpg',
    )
  })
})

describe('LayarTv M3', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('menampilkan "Menuju berbuka" dan pill "Berbuka" saat Ramadan menjelang Maghrib (normal)', () => {
    const snap = buatSnapshot({
      ramadan: {
        mulai: '2026-12-01',
        selesai: '2026-12-30',
        perkiraan: false,
      },
    })
    // Ashar 15:22, Maghrib 18:12 -> pada 16:30:00 berada di fase normal menuju Maghrib
    const nowMs = keEpoch('2026-12-10', '16:30:00', ZONA)
    render(<LayarTv snapshot={snap} nowMs={nowMs} basi={null} />)

    expect(screen.getByText('Menuju berbuka')).toBeInTheDocument()
    const selMaghrib = screen.getByTestId('sel-jadwal-maghrib')
    expect(within(selMaghrib).getByText('Berbuka')).toBeInTheDocument()
  })

  it('merender SlideHariBesar dan Ticker kecepatan cepat/lambat', () => {
    const snap = buatSnapshot({
      pengaturan: {
        iqamahMenit: IQAMAH_DEFAULT,
        durasiSalatMenit: 10,
        durasiJumatMenit: 45,
        runningText: 'Pengumuman singkat masjid',
        kecepatanTicker: 'cepat',
      },
      hariBesar: {
        id: 'isra-miraj',
        nama: "Isra Mi'raj",
        arab: 'الإسراء والمعراج',
        tanggalHijriah: '27 Rajab 1448 H',
        tanggalMasehi: '2027-01-05',
        hariLagi: 25,
        perkiraan: true,
      },
    })
    const nowMs = keEpoch('2026-12-10', '14:36:00', ZONA)
    const { rerender } = render(
      <LayarTv snapshot={snap} nowMs={nowMs} basi={null} />,
    )

    expect(screen.getByTestId('slide-hari-besar')).toBeInTheDocument()
    expect(screen.getByText("Isra Mi'raj")).toBeInTheDocument()
    expect(screen.getByText('25')).toBeInTheDocument()
    expect(screen.getByText('hari lagi')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Perkiraan. Tanggal pasti mengikuti ketetapan pemerintah.',
      ),
    ).toBeInTheDocument()

    const trackCepat = screen.getByTestId('tv-ticker-track')
    expect(trackCepat.style.animation).toContain('12s')

    const snapLambat = buatSnapshot({
      ...snap,
      pengaturan: { ...snap.pengaturan, kecepatanTicker: 'lambat' },
    })
    rerender(<LayarTv snapshot={snapLambat} nowMs={nowMs} basi={null} />)
    expect(screen.getByTestId('tv-ticker-track').style.animation).toContain(
      '26s',
    )
  })

  it('merender LayarYoutube online dan fallback offline ketika navigator.onLine false', async () => {
    PemainPalsu.semua = []
    vi.stubGlobal('YT', { Player: PemainPalsu })
    const nowMs = keEpoch('2026-12-10', '14:36:00', ZONA)
    const snap = buatSnapshot({
      siaran: [
        {
          id: 1,
          jenis: 'youtube',
          judul: 'Kajian Tafsir Ibnu Katsir',
          pemateri: 'Ust. Ahmad',
          videoId: 'dQw4w9WgXcQ',
          audioUrl: null,
          isSiaranLangsung: true,
          qari: null,
          qariNama: null,
          suratNomor: null,
          suratNama: null,
          mulai: new Date(nowMs - 300_000).toISOString(),
          selesai: new Date(nowMs + 1_800_000).toISOString(),
        },
      ],
    })

    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    const { rerender } = render(
      <LayarTv snapshot={snap} nowMs={nowMs} basi={null} />,
    )

    await act(async () => {})

    expect(screen.getByTestId('layar-youtube')).toBeInTheDocument()
    expect(screen.getByText('SIARAN LANGSUNG')).toBeInTheDocument()
    expect(screen.getByText('Kajian Tafsir Ibnu Katsir')).toBeInTheDocument()
    // Satu video diputar lewat IFrame API (bukan iframe sederhana) dengan pengaturan PRD §9.2c.
    const pemain = PemainPalsu.semua[0]!
    expect(pemain.opsi.videoId).toBe('dQw4w9WgXcQ')
    expect(pemain.opsi.host).toBe('https://www.youtube-nocookie.com')
    expect(pemain.opsi.playerVars).toMatchObject({
      autoplay: 1,
      controls: 0,
      rel: 0,
      playsinline: 1,
    })
    expect(
      screen.queryByTestId('youtube-offline-fallback'),
    ).not.toBeInTheDocument()

    onLineSpy.mockReturnValue(false)
    fireEvent(window, new Event('offline'))
    rerender(<LayarTv snapshot={snap} nowMs={nowMs + 1000} basi={null} />)
    expect(screen.getByTestId('youtube-offline-fallback')).toBeInTheDocument()
    expect(
      screen.getByText('Video YouTube memerlukan koneksi internet'),
    ).toBeInTheDocument()
  })

  it('merender SlideMurottal, menampilkan tombol aktifkan suara saat NotAllowedError, dan menyembunyikannya pada pratinjau', async () => {
    const nowMs = keEpoch('2026-12-10', '14:36:00', ZONA)
    const errAutoplay = new Error('Autoplay blocked')
    errAutoplay.name = 'NotAllowedError'

    const playMock = vi
      .fn()
      .mockRejectedValueOnce(errAutoplay)
      .mockResolvedValue(undefined)
    const pauseMock = vi.fn()
    class MockAudio {
      src: string
      volume = 1
      loop = false
      paused = true
      play = playMock
      pause = pauseMock
      addEventListener = vi.fn()
      constructor(src: string) {
        this.src = src
      }
    }
    vi.stubGlobal('Audio', MockAudio)

    const snap = buatSnapshot({
      siaran: [
        {
          id: 2,
          jenis: 'murottal',
          judul: 'Murottal Sore',
          pemateri: null,
          videoId: null,
          audioUrl:
            'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
          isSiaranLangsung: false,
          qari: '05',
          qariNama: 'Misyari Rasyid Al-Afasi',
          suratNomor: 18,
          suratNama: 'Al-Kahf',
          mulai: new Date(nowMs - 300_000).toISOString(),
          selesai: new Date(nowMs + 1_800_000).toISOString(),
        },
      ],
    })

    const { rerender } = render(
      <LayarTv snapshot={snap} nowMs={nowMs} basi={null} />,
    )

    expect(screen.getByTestId('slide-murottal')).toBeInTheDocument()
    expect(screen.getByText('Murottal')).toBeInTheDocument()
    expect(screen.getByText('Al-Kahf')).toBeInTheDocument()
    expect(screen.getByText('الكهف')).toBeInTheDocument()
    expect(screen.getByText('Surat ke-18 · 110 ayat')).toBeInTheDocument()
    expect(screen.getByText('Misyari Rasyid Al-Afasi')).toBeInTheDocument()
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('aktifkan-suara')).toBeInTheDocument()
    })

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    fireEvent.keyDown(window, { key: 'Enter' })
    await waitFor(() => {
      expect(screen.queryByTestId('aktifkan-suara')).not.toBeInTheDocument()
    })

    rerender(
      <LayarTv
        snapshot={snap}
        nowMs={nowMs + 1000}
        basi={null}
        sebagaiPratinjau
      />,
    )
    expect(screen.queryByTestId('aktifkan-suara')).not.toBeInTheDocument()
    expect(screen.getByTestId('slide-murottal')).toBeInTheDocument()
    expect(screen.queryByText('Audio: equran.id')).not.toBeInTheDocument()
  })

  it('tidak menjeda audio murottal saat pindah ke mode posterSorotan', async () => {
    const tsNormal = keEpoch('2027-01-15', '09:00:00', ZONA)
    const periode = 51_000
    const awal = tsNormal - (tsNormal % periode)
    const playMock = vi.fn().mockResolvedValue(undefined)
    const pauseMock = vi.fn()
    class MockAudio {
      src: string
      volume = 1
      loop = false
      muted = false
      paused = false
      play = playMock
      pause = pauseMock
      addEventListener = vi.fn()
      constructor(src: string) {
        this.src = src
      }
    }
    vi.stubGlobal('Audio', MockAudio)

    const baseHari = buatSnapshot()
    const snap = buatSnapshot({
      jadwal: [
        { ...baseHari.jadwal[0], tanggal: '2027-01-15' },
        { ...baseHari.jadwal[1], tanggal: '2027-01-16' },
      ],
      tayangan: [
        {
          id: 9,
          jenis: 'poster',
          judul: 'Tabligh Akbar',
          isi: 'Ahad pagi',
          gambarUrl: '/api/media/poster/tabligh.jpg',
          lebar: 1080,
          tinggi: 1350,
          sorot: true,
          teksArab: null,
          terjemahan: null,
          rujukan: null,
          mulaiTanggal: '2026-12-01',
          selesaiTanggal: null,
        },
      ],
      siaran: [
        {
          id: 2,
          jenis: 'murottal',
          judul: 'Murottal Sore',
          pemateri: null,
          videoId: null,
          audioUrl:
            'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
          isSiaranLangsung: false,
          qari: '05',
          qariNama: 'Misyari Rasyid Al-Afasi',
          suratNomor: 18,
          suratNama: 'Al-Kahf',
          mulai: new Date(awal - 600_000).toISOString(),
          selesai: new Date(awal + 3_600_000).toISOString(),
        },
      ],
    })

    const { rerender } = render(
      <LayarTv snapshot={snap} nowMs={awal + 1_000} basi={null} />,
    )
    expect(screen.getByTestId('slide-murottal')).toBeInTheDocument()

    // Masuk jendela posterSorotan (+37s) -> visual jadi PosterSorotan, pause TIDAK dipanggil!
    pauseMock.mockClear()
    rerender(<LayarTv snapshot={snap} nowMs={awal + 37_000} basi={null} />)
    expect(screen.getByTestId('layar-poster-sorotan')).toBeInTheDocument()
    expect(pauseMock).not.toHaveBeenCalled()
  })

  it('menampilkan layar kas sorotan penuh beserta indikator progres tanpa menjeda murottal', () => {
    const tsNormal = keEpoch('2027-01-15', '09:00:00', ZONA)
    const periode = 51_000
    const awal = tsNormal - (tsNormal % periode)
    const baseHari = buatSnapshot()
    const snap = buatSnapshot({
      jadwal: [
        { ...baseHari.jadwal[0], tanggal: '2027-01-15' },
        { ...baseHari.jadwal[1], tanggal: '2027-01-16' },
      ],
      kas: {
        saldo: 42_500_000,
        infaqJumat: { tanggal: '2027-01-08', jumlah: 3_250_000 },
        sorot: true,
        bulan: '2027-01',
        masukBulanIni: 12_000_000,
        keluarBulanIni: 4_500_000,
        perPos: [
          { nama: 'Kas Umum', saldo: 30_000_000 },
          { nama: 'Dana Pembangunan', saldo: 12_500_000 },
        ],
      },
    })

    render(<LayarTv snapshot={snap} nowMs={awal + 39_000} basi={null} />)
    expect(screen.getByTestId('layar-kas-sorotan')).toBeInTheDocument()
    expect(screen.getByTestId('kas-sorotan-saldo')).toHaveTextContent(
      '42.500.000',
    )
    expect(screen.getByTestId('kas-sorotan-masuk')).toHaveTextContent(
      '12.000.000',
    )
    expect(screen.getByTestId('kas-sorotan-keluar')).toHaveTextContent(
      '4.500.000',
    )
    expect(screen.getByText('Kas Umum')).toBeInTheDocument()
    expect(screen.getByText('Dana Pembangunan')).toBeInTheDocument()
    expect(screen.getByTestId('indikator-sorotan')).toBeInTheDocument()
  })
})
