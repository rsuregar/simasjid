import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LayarTv } from '#/components/tv/LayarTv'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { TvItemPlaylist, TvSnapshot } from '#/lib/tv/snapshot'
import { keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { PemainPalsu } from '../../fixtures/pemain-youtube-palsu'

const ZONA: ZonaWaktu = 'Asia/Makassar'
// Kamis 10 Des 2026 pukul 16:24:10, menuju Maghrib 18:12, seperti pada mockup.
const SEKARANG = keEpoch('2026-12-10', '16:24:10', ZONA)

function buatHari(tanggal: string): JadwalHari {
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
  }
}

const JUDUL = [
  'Al-Mulk ayat 1–5',
  'Al-Mulk ayat 6–11',
  'Al-Mulk ayat 12–15',
  'Al-Mulk ayat 16–22',
  'Al-Mulk ayat 23–30',
]

function daftarVideo(jumlah: number): TvItemPlaylist[] {
  return Array.from({ length: jumlah }, (_, i) => ({
    suratNomor: null,
    suratNama: null,
    audioUrl: null,
    videoId: `vid${String(i + 1).padStart(8, '0')}`,
    judul: JUDUL[i] ?? `Bagian ${i + 1}`,
  }))
}

function buatSnapshot(jumlah = 5, langsung = false): TvSnapshot {
  const daftar = daftarVideo(jumlah)
  return {
    versi: 1,
    generatedAt: '2026-12-10T00:00:00.000Z',
    masjid: {
      nama: 'Masjid Al Akhyar',
      alamat: 'Kota Makassar',
      lat: -5.147665,
      lng: 119.432732,
      zonaWaktu: ZONA,
      koreksiHijriah: 0,
      tema: 'zaitun',
    },
    pengaturan: {
      iqamahMenit: IQAMAH_DEFAULT,
      durasiSalatMenit: 10,
      durasiJumatMenit: 45,
      runningText: 'Kajian Subuh setiap Ahad',
    },
    jadwal: [
      buatHari('2026-12-09'),
      buatHari('2026-12-10'),
      buatHari('2026-12-11'),
      buatHari('2026-12-12'),
    ],
    ramadan: null,
    siaran: [
      {
        id: 11,
        jenis: 'youtube',
        judul: 'Tafsir Al-Mulk',
        pemateri: 'Ust. Syamsul Bahri',
        videoId: daftar[0]!.videoId,
        audioUrl: null,
        isSiaranLangsung: langsung,
        qari: null,
        qariNama: null,
        suratNomor: null,
        suratNama: null,
        daftar,
        mulai: new Date(keEpoch('2026-12-10', '16:00:00', ZONA)).toISOString(),
        selesai: new Date(
          keEpoch('2026-12-10', '17:30:00', ZONA),
        ).toISOString(),
      },
    ],
  }
}

const statusBaris = () =>
  screen
    .getAllByTestId(/^baris-playlist-/)
    .map((el) => el.getAttribute('data-status'))

async function pasang(snap = buatSnapshot()) {
  render(<LayarTv snapshot={snap} nowMs={SEKARANG} basi={null} />)
  await act(async () => {})
  return PemainPalsu.semua[0]!
}

describe('LayarYoutube · mode playlist', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: SEKARANG })
    PemainPalsu.semua = []
    sessionStorage.clear()
    vi.stubGlobal('YT', { Player: PemainPalsu })
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('menampilkan tata letak playlist sesuai mockup, bukan iframe tunggal', async () => {
    await pasang()

    const layar = screen.getByTestId('layar-youtube')
    expect(layar).toHaveAttribute('data-tata', 'playlist')
    expect(layar.querySelector('iframe')).toBeNull()
    expect(screen.getByTestId('badge-playlist')).toHaveTextContent(
      'PLAYLIST · 1 / 5',
    )
    expect(screen.getByTestId('judul-video-aktif')).toHaveTextContent(
      'Al-Mulk ayat 1–5',
    )
    expect(
      screen.getByText('Ust. Syamsul Bahri · bagian 1 dari 5'),
    ).toBeVisible()

    // Aside: jam, hitung mundur, kartu playlist.
    expect(screen.getByText('16:24')).toBeInTheDocument()
    expect(screen.getByText('Menuju Maghrib')).toBeInTheDocument()
    expect(screen.getByText('01:47:50')).toBeInTheDocument()
    const kartu = screen.getByTestId('kartu-playlist')
    expect(within(kartu).getByText('Tafsir Al-Mulk')).toBeInTheDocument()
    expect(
      within(kartu).getByText('5 video · sampai 17:30'),
    ).toBeInTheDocument()
    expect(statusBaris()).toEqual([
      'aktif',
      'berikutnya',
      'antri',
      'antri',
      'antri',
    ])
    expect(screen.getByTestId('baris-playlist-1')).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(
      within(screen.getByTestId('baris-playlist-1')).getByText(
        'Sedang diputar',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('baris-playlist-2')).getByText('Berikutnya'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByTestId('baris-playlist-3')).getByText(
        'Ust. Syamsul Bahri',
      ),
    ).toBeInTheDocument()

    const gambarMini = kartu.querySelectorAll('img')
    expect(gambarMini).toHaveLength(5)
    expect(gambarMini[1]).toHaveAttribute(
      'src',
      'https://i.ytimg.com/vi/vid00000002/mqdefault.jpg',
    )

    // Enam sel jadwal di bawah; Maghrib berikutnya, sebelumnya sudah lewat.
    for (const w of ['subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya']) {
      expect(screen.getByTestId(`sel-jadwal-${w}`)).toBeInTheDocument()
    }
    expect(screen.getByTestId('sel-jadwal-ashar')).toHaveAttribute(
      'data-lewat',
      'true',
    )
    expect(screen.getByTestId('sel-jadwal-maghrib')).not.toHaveAttribute(
      'data-lewat',
    )
    expect(screen.getByTestId('tv-ticker')).toBeInTheDocument()
  })

  it('memasang pemain resmi pada video pertama', async () => {
    const pemain = await pasang()
    expect(pemain.opsi.videoId).toBe('vid00000001')
    expect(pemain.opsi.host).toBe('https://www.youtube-nocookie.com')
    expect(pemain.opsi.playerVars).toMatchObject({ autoplay: 1, controls: 0 })
  })

  it('berpindah ke video berikutnya dan memperbarui badge, judul, dan status baris', async () => {
    const pemain = await pasang()
    act(() => pemain.siap())
    pemain.total = 3160
    pemain.waktu = 1138
    act(() => pemain.ubahState(1))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByText('18:58 / 52:40')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('baris-playlist-1')).getByText(
        'Sedang diputar · 52:40',
      ),
    ).toBeInTheDocument()

    act(() => pemain.ubahState(0))
    expect(screen.getByTestId('badge-playlist')).toHaveTextContent(
      'PLAYLIST · 2 / 5',
    )
    expect(screen.getByTestId('judul-video-aktif')).toHaveTextContent(
      'Al-Mulk ayat 6–11',
    )
    expect(
      screen.getByText('Ust. Syamsul Bahri · bagian 2 dari 5'),
    ).toBeVisible()
    expect(statusBaris()).toEqual([
      'selesai',
      'aktif',
      'berikutnya',
      'antri',
      'antri',
    ])
    expect(
      within(screen.getByTestId('baris-playlist-1')).getByText(
        'Selesai · 52:40',
      ),
    ).toBeInTheDocument()
    expect(pemain.dimuat).toEqual(['vid00000002'])
  })

  it('menyembunyikan overlay judul otomatis setelah 5 detik dan memunculkannya kembali saat ganti video', async () => {
    const pemain = await pasang()
    act(() => pemain.siap())
    pemain.total = 170
    pemain.waktu = 52
    act(() => pemain.ubahState(1))

    expect(screen.getByTestId('overlay-judul-video')).toHaveAttribute(
      'data-tampil',
      'true',
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })

    expect(screen.getByTestId('overlay-judul-video')).toHaveAttribute(
      'data-tampil',
      'false',
    )
    expect(screen.getByTestId('badge-playlist')).toHaveTextContent(
      '00:52 / 02:50',
    )
    expect(screen.getByTestId('progres-video')).toBeInTheDocument()

    // Pindah ke video berikutnya -> overlay judul muncul lagi sementara
    act(() => pemain.ubahState(0))
    expect(screen.getByTestId('overlay-judul-video')).toHaveAttribute(
      'data-tampil',
      'true',
    )
    expect(screen.getByTestId('judul-video-aktif')).toHaveTextContent(
      'Al-Mulk ayat 6–11',
    )
  })

  it('mengulang dari video pertama setelah video terakhir', async () => {
    const pemain = await pasang()
    act(() => pemain.siap())
    for (let i = 0; i < 5; i++) act(() => pemain.ubahState(0))
    expect(screen.getByTestId('badge-playlist')).toHaveTextContent(
      'PLAYLIST · 1 / 5',
    )
    expect(pemain.dimuat.at(-1)).toBe('vid00000001')
  })

  it('playlist panjang hanya menampilkan lima baris di sekitar video aktif', async () => {
    const snap = buatSnapshot(12)
    sessionStorage.setItem(
      'simasjid:tv:yt:11',
      JSON.stringify({ v: 'vid00000008', i: 7, t: 100, ts: Date.now() }),
    )
    await pasang(snap)
    expect(screen.getByTestId('badge-playlist')).toHaveTextContent(
      'PLAYLIST · 8 / 12',
    )
    expect(screen.getByText('12 video · sampai 17:30')).toBeInTheDocument()
    expect(statusBaris()).toEqual([
      'selesai',
      'aktif',
      'berikutnya',
      'antri',
      'antri',
    ])
    expect(screen.getByTestId('baris-playlist-7')).toBeInTheDocument()
    expect(screen.getByTestId('baris-playlist-11')).toBeInTheDocument()
    expect(screen.queryByTestId('baris-playlist-6')).toBeNull()
    expect(screen.queryByTestId('baris-playlist-12')).toBeNull()
    expect(PemainPalsu.semua[0]!.opsi.playerVars?.start).toBe(100)
  })

  it('offline: menampilkan fallback dan tidak memasang pemain', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await pasang()
    expect(PemainPalsu.semua).toHaveLength(0)
    expect(screen.getByTestId('youtube-offline-fallback')).toBeInTheDocument()
    expect(
      screen.getByText('Video YouTube memerlukan koneksi internet'),
    ).toBeInTheDocument()
    expect(screen.queryByTestId('judul-video-aktif')).toBeNull()
    expect(screen.getByTestId('badge-playlist')).toBeInTheDocument()
  })

  it('semua video error: menampilkan fallback tanpa menghapus playlist', async () => {
    const pemain = await pasang(buatSnapshot(2))
    act(() => pemain.siap())
    act(() => pemain.galat(101))
    act(() => pemain.galat(150))
    expect(screen.getByTestId('youtube-offline-fallback')).toBeInTheDocument()
    expect(
      screen.getByText('Video YouTube belum bisa diputar'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('kartu-playlist')).toBeInTheDocument()
  })

  it('menampilkan label saat suara diblokir dan menyembunyikannya setelah ada tombol ditekan', async () => {
    const pemain = await pasang()
    act(() => pemain.siap())
    expect(screen.queryByTestId('label-suara-diblokir')).toBeNull()
    act(() => pemain.diblokir())
    expect(screen.getByTestId('label-suara-diblokir')).toHaveTextContent(
      /Suara diblokir browser TV/,
    )
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter' })
    })
    expect(screen.queryByTestId('label-suara-diblokir')).toBeNull()
    expect(pemain.unMute).toHaveBeenCalled()
  })

  describe('satu video (daftar kosong)', () => {
    async function pasangTunggal() {
      const snap = buatSnapshot(5)
      snap.siaran![0]!.daftar = []
      render(<LayarTv snapshot={snap} nowMs={SEKARANG} basi={null} />)
      await act(async () => {})
      return PemainPalsu.semua[0]!
    }

    it('memakai tata letak tunggal dengan pemain resmi yang sama', async () => {
      const pemain = await pasangTunggal()
      expect(screen.getByTestId('layar-youtube')).not.toHaveAttribute(
        'data-tata',
      )
      expect(screen.queryByTestId('badge-playlist')).toBeNull()
      expect(pemain.opsi.videoId).toBe('vid00000001')
      expect(pemain.opsi.playerVars).toMatchObject({
        autoplay: 1,
        controls: 0,
        rel: 0,
        playsinline: 1,
      })
    })

    it('menampilkan label saat suara diblokir dan menyembunyikannya setelah ada tombol ditekan', async () => {
      const pemain = await pasangTunggal()
      act(() => pemain.siap())
      act(() => pemain.diblokir())
      expect(screen.getByTestId('label-suara-diblokir')).toHaveTextContent(
        /Suara diblokir browser TV/,
      )
      act(() => {
        fireEvent.keyDown(window, { key: 'Enter' })
      })
      expect(screen.queryByTestId('label-suara-diblokir')).toBeNull()
      expect(pemain.unMute).toHaveBeenCalled()
    })

    it('video error: menampilkan fallback lalu mencoba lagi setelah 5 menit', async () => {
      const pemain = await pasangTunggal()
      act(() => pemain.siap())
      act(() => pemain.galat(150))
      expect(
        screen.getByText('Video YouTube belum bisa diputar'),
      ).toBeInTheDocument()
      expect(PemainPalsu.semua).toHaveLength(1)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5 * 60_000)
      })
      expect(PemainPalsu.semua).toHaveLength(2)
    })

    it('lanjut dari detik terakhir setelah layar dilepas lalu dipasang lagi', async () => {
      const pemain = await pasangTunggal()
      act(() => pemain.siap())
      pemain.waktu = 754
      cleanup()
      expect(sessionStorage.getItem('simasjid:tv:yt:11')).toContain('"t":754')
      const snap = buatSnapshot(5)
      snap.siaran![0]!.daftar = []
      render(<LayarTv snapshot={snap} nowMs={SEKARANG} basi={null} />)
      await act(async () => {})
      expect(PemainPalsu.semua[1]!.opsi.playerVars?.start).toBe(754)
    })
  })
})
