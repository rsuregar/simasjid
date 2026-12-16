import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LayarTv } from '#/components/tv/LayarTv'
import { bersihkanCacheAyatMurottal } from '#/hooks/tv/useSuaraTv'
import { IQAMAH_DEFAULT } from '#/lib/jadwal/types'
import type { JadwalHari } from '#/lib/jadwal/types'
import type {
  TvItemPlaylist,
  TvSiaranItem,
  TvSnapshot,
} from '#/lib/tv/snapshot'
import { keEpoch } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { AudioPalsu } from '../../fixtures/audio-palsu'

const ZONA: ZonaWaktu = 'Asia/Makassar'
const SEKARANG = keEpoch('2026-12-10', '16:24:10', ZONA)
const CDN = 'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi'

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

const SURAT = [
  { nomor: 18, nama: 'Al-Kahf', berkas: '018' },
  { nomor: 67, nama: 'Al-Mulk', berkas: '067' },
  { nomor: 36, nama: 'Yasin', berkas: '036' },
]

const urlSurat = (i: number) => `${CDN}/${SURAT[i]!.berkas}.mp3`

function daftarSurat(jumlah: number): TvItemPlaylist[] {
  return SURAT.slice(0, jumlah).map((s, i) => ({
    suratNomor: s.nomor,
    suratNama: s.nama,
    audioUrl: urlSurat(i),
    videoId: null,
    judul: null,
  }))
}

function buatSiaran(
  jumlah = 3,
  ubah: Partial<TvSiaranItem> = {},
): TvSiaranItem {
  const daftar = daftarSurat(jumlah)
  return {
    id: 2,
    jenis: 'murottal',
    judul: 'Murottal Sore',
    pemateri: null,
    videoId: null,
    audioUrl: daftar[0]?.audioUrl ?? null,
    isSiaranLangsung: false,
    qari: '05',
    qariNama: 'Misyari Rasyid Al-Afasi',
    suratNomor: 18,
    suratNama: 'Al-Kahf',
    daftar,
    mulai: new Date(SEKARANG - 300_000).toISOString(),
    selesai: new Date(keEpoch('2026-12-10', '20:30:00', ZONA)).toISOString(),
    ...ubah,
  }
}

function buatSnapshot(siaran: TvSiaranItem = buatSiaran()): TvSnapshot {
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
    siaran: [siaran],
  }
}

async function pasang(snap = buatSnapshot(), pratinjau = false) {
  const hasil = render(
    <LayarTv
      snapshot={snap}
      nowMs={SEKARANG}
      basi={null}
      sebagaiPratinjau={pratinjau}
    />,
  )
  await act(async () => {})
  return hasil
}

/** Mengembalikan false bila tombolnya ditangani (preventDefault dipanggil). */
const tekan = (key: string) => {
  let hasil = true
  act(() => {
    hasil = fireEvent.keyDown(window, { key })
  })
  return hasil
}

const overlay = () => screen.getByTestId('kontrol-murottal')
const dalamOverlay = () => within(overlay())
const panel = () => within(screen.getByTestId('slide-murottal'))

describe('Murottal · panel dan antrean surat', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: SEKARANG })
    AudioPalsu.semua = []
    AudioPalsu.galatPlay = null
    vi.stubGlobal('Audio', AudioPalsu)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('panel menampilkan surat yang diputar, ayat, qari, dan surat berikutnya', async () => {
    await pasang()

    expect(AudioPalsu.semua).toHaveLength(1)
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(0))
    expect(panel().getByText('Murottal')).toBeInTheDocument()
    expect(panel().getByText('Al-Kahf')).toBeInTheDocument()
    expect(panel().getByText('الكهف')).toBeInTheDocument()
    expect(panel().getByText('Surat ke-18 · 110 ayat')).toBeInTheDocument()
    expect(panel().getByText('Misyari Rasyid Al-Afasi')).toBeInTheDocument()
    expect(panel().getByText('Berikutnya: Al-Mulk')).toBeInTheDocument()
    expect(panel().getByText('sampai 20:30')).toBeInTheDocument()
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
    expect(screen.queryByTestId('murottal-dijeda')).not.toBeInTheDocument()
  })

  it('berpindah ke surat berikutnya saat audio selesai, berputar kembali ke awal, dan panel mengikuti', async () => {
    await pasang()
    act(() => AudioPalsu.terakhir.selesai())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))
    expect(panel().getByText('Al-Mulk')).toBeInTheDocument()
    expect(panel().getByText('Surat ke-67 · 30 ayat')).toBeInTheDocument()
    expect(panel().getByText('Berikutnya: Yasin')).toBeInTheDocument()

    act(() => AudioPalsu.terakhir.selesai())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(2))
    expect(panel().getByText('Berikutnya: Al-Kahf')).toBeInTheDocument()

    act(() => AudioPalsu.terakhir.selesai())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(0))
    expect(panel().getByText('Al-Kahf')).toBeInTheDocument()
  })

  it('surat yang gagal dimuat dilewati dan antrean tetap berjalan', async () => {
    await pasang()
    act(() => AudioPalsu.terakhir.galat())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))
    expect(AudioPalsu.terakhir.play).toHaveBeenCalled()
    expect(panel().getByText('Al-Mulk')).toBeInTheDocument()

    // Surat yang sehat mengosongkan hitungan gagal: kegagalan berikutnya tidak menumpuk.
    act(() => AudioPalsu.terakhir.setWaktu(5, 100))
    act(() => AudioPalsu.terakhir.galat())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(2))
  })

  it('semua surat gagal: berhenti tanpa berputar terus, lalu mencoba lagi setelah 5 menit', async () => {
    await pasang()
    act(() => AudioPalsu.terakhir.galat())
    act(() => AudioPalsu.terakhir.galat())
    act(() => AudioPalsu.terakhir.galat())
    // Tiga surat, tiga kegagalan: tidak ada instans baru yang dibuat.
    expect(AudioPalsu.semua).toHaveLength(3)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 60_000 - 1)
    })
    expect(AudioPalsu.semua).toHaveLength(3)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(AudioPalsu.semua).toHaveLength(4)
    expect(AudioPalsu.terakhir.play).toHaveBeenCalled()
  })

  it('satu-satunya surat gagal: tidak berganti surat, mencoba lagi setelah 5 menit', async () => {
    await pasang(buatSnapshot(buatSiaran(1)))
    act(() => AudioPalsu.terakhir.galat())
    expect(AudioPalsu.semua).toHaveLength(1)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5 * 60_000)
    })
    expect(AudioPalsu.semua).toHaveLength(2)
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(0))
  })

  it('snapshot lama tanpa daftar tetap memutar satu surat berulang tanpa "Berikutnya"', async () => {
    const siaran = buatSiaran(1, { daftar: undefined })
    await pasang(buatSnapshot(siaran))

    expect(AudioPalsu.terakhir.src).toBe(urlSurat(0))
    expect(AudioPalsu.terakhir.loop).toBe(true)
    expect(panel().getByText('Al-Kahf')).toBeInTheDocument()
    expect(panel().queryByText(/^Berikutnya:/)).not.toBeInTheDocument()
  })

  it('siaran tanpa surat dan tanpa audio menampilkan petunjuk mengatur playlist', async () => {
    const siaran = buatSiaran(0, {
      daftar: [],
      audioUrl: null,
      suratNomor: null,
      suratNama: null,
    })
    await pasang(buatSnapshot(siaran))

    expect(screen.getByTestId('murottal-kosong')).toHaveTextContent(
      'Playlist murottal belum diatur',
    )
    expect(AudioPalsu.semua).toHaveLength(0)
    // Tanpa audio tak ada yang dikendalikan: OK tidak membuka overlay.
    tekan('Enter')
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
  })

  it('menandai panel saat dijeda dan saat dibisukan', async () => {
    await pasang()
    tekan('MediaPlayPause')
    expect(AudioPalsu.terakhir.pause).toHaveBeenCalled()
    expect(screen.getByTestId('murottal-dijeda')).toHaveTextContent('Dijeda')

    tekan('m')
    expect(AudioPalsu.terakhir.muted).toBe(true)
    expect(screen.getByTestId('murottal-bisu')).toHaveTextContent('Dibisukan')

    tekan('m')
    expect(AudioPalsu.terakhir.muted).toBe(false)
    expect(screen.queryByTestId('murottal-bisu')).not.toBeInTheDocument()
  })
})

describe('Murottal · overlay kontrol remote', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: SEKARANG })
    AudioPalsu.semua = []
    AudioPalsu.galatPlay = null
    vi.stubGlobal('Audio', AudioPalsu)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('OK membuka overlay dengan fokus di Jeda tanpa mengubah pemutar', async () => {
    await pasang()
    const ditangani = tekan('Enter') === false

    expect(ditangani).toBe(true)
    expect(overlay()).toHaveAttribute('data-fase', 'kontrol')
    expect(dalamOverlay().getByText('Murottal · 1 dari 3')).toBeInTheDocument()
    expect(dalamOverlay().getByText('Al-Kahf')).toBeInTheDocument()
    expect(dalamOverlay().getByText('الكهف')).toBeInTheDocument()
    expect(
      dalamOverlay().getByText(
        'Misyari Rasyid Al-Afasi · Surat ke-18 · 110 ayat',
      ),
    ).toBeInTheDocument()
    expect(dalamOverlay().getByText('Al-Mulk')).toBeInTheDocument()
    expect(screen.getByTestId('tombol-kontrol-putar')).toHaveAttribute(
      'data-fokus',
      'true',
    )
    expect(screen.getByTestId('tombol-kontrol-putar')).toHaveAccessibleName(
      'Jeda',
    )
    expect(AudioPalsu.terakhir.pause).not.toHaveBeenCalled()
  })

  it('OK pada tombol Jeda menjeda lalu memutar kembali, labelnya mengikuti', async () => {
    await pasang()
    tekan('Enter')
    tekan('Enter')
    expect(AudioPalsu.terakhir.pause).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('tombol-kontrol-putar')).toHaveAccessibleName(
      'Putar',
    )

    tekan('Enter')
    expect(AudioPalsu.terakhir.play).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('tombol-kontrol-putar')).toHaveAccessibleName(
      'Jeda',
    )
  })

  it('posisi dan durasi mengikuti audio', async () => {
    await pasang()
    tekan('Enter')
    expect(screen.getByTestId('kontrol-waktu-lalu')).toHaveTextContent('00:00')
    expect(screen.getByTestId('kontrol-waktu-total')).toHaveTextContent('--:--')

    act(() => AudioPalsu.terakhir.setWaktu(760, 1935))
    expect(screen.getByTestId('kontrol-waktu-lalu')).toHaveTextContent('12:40')
    expect(screen.getByTestId('kontrol-waktu-total')).toHaveTextContent('32:15')
    const lebar = parseFloat(screen.getByTestId('kontrol-posisi').style.width)
    expect(lebar).toBeCloseTo(39.3, 1)
  })

  it('kanan lalu OK pindah ke surat berikutnya, dan posisi surat baru dimulai dari nol', async () => {
    await pasang()
    act(() => AudioPalsu.terakhir.setWaktu(100, 1935))
    tekan('Enter')
    tekan('ArrowRight')
    expect(screen.getByTestId('tombol-kontrol-berikutnya')).toHaveAttribute(
      'data-fokus',
      'true',
    )
    tekan('Enter')

    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))
    expect(dalamOverlay().getByText('Murottal · 2 dari 3')).toBeInTheDocument()
    expect(
      dalamOverlay().getByRole('heading', { name: 'Al-Mulk' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('kontrol-waktu-lalu')).toHaveTextContent('00:00')
    expect(panel().getByText('Berikutnya: Yasin')).toBeInTheDocument()
  })

  it('Sebelumnya dari surat pertama berputar ke surat terakhir', async () => {
    await pasang()
    tekan('Enter')
    tekan('ArrowLeft')
    tekan('Enter')
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(2))
    expect(dalamOverlay().getByText('Murottal · 3 dari 3')).toBeInTheDocument()
  })

  it('ganti surat saat dijeda langsung memutar surat yang dipilih', async () => {
    await pasang()
    tekan('MediaPlayPause')
    expect(screen.getByTestId('murottal-dijeda')).toBeInTheDocument()

    tekan('MediaTrackNext')
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))
    expect(AudioPalsu.terakhir.play).toHaveBeenCalled()
    expect(screen.queryByTestId('murottal-dijeda')).not.toBeInTheDocument()
  })

  it('tombol media membuka overlay dan menjalankan perintahnya sekaligus', async () => {
    await pasang()
    tekan('MediaTrackNext')
    expect(overlay()).toBeInTheDocument()
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))

    tekan('MediaTrackPrevious')
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(0))
  })

  it('Back menutup overlay, tetapi tidak ditangani saat overlay sudah tertutup', async () => {
    await pasang()
    expect(tekan('Escape')).toBe(true)

    tekan('Enter')
    expect(tekan('Escape')).toBe(false)
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
  })

  it('menutup sendiri setelah 5 detik tanpa tombol, dan setiap tombol memperpanjangnya', async () => {
    await pasang()
    tekan('Enter')

    act(() => void vi.advanceTimersByTime(4900))
    expect(screen.getByTestId('kontrol-murottal')).toBeInTheDocument()

    tekan('ArrowRight')
    act(() => void vi.advanceTimersByTime(4900))
    expect(screen.getByTestId('kontrol-murottal')).toBeInTheDocument()

    act(() => void vi.advanceTimersByTime(200))
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
    // Pemutar tidak terganggu penutupan otomatis.
    expect(AudioPalsu.terakhir.pause).not.toHaveBeenCalled()
  })

  it('daftar surat: sorotan di surat yang diputar, OK memutar surat yang dipilih', async () => {
    await pasang()
    tekan('Enter')
    tekan('ArrowRight')
    tekan('ArrowRight')
    tekan('ArrowRight')
    expect(screen.getByTestId('tombol-kontrol-daftar')).toHaveAttribute(
      'data-fokus',
      'true',
    )
    tekan('Enter')

    expect(overlay()).toHaveAttribute('data-fase', 'daftar')
    expect(
      dalamOverlay().getByText('Daftar surat · 3 surat'),
    ).toBeInTheDocument()
    expect(screen.getAllByTestId(/^baris-surat-/)).toHaveLength(3)
    expect(screen.getByTestId('baris-surat-0')).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(screen.getByTestId('baris-surat-0')).toHaveAttribute(
      'data-disorot',
      'true',
    )
    expect(
      within(screen.getByTestId('baris-surat-1')).getByText('30 ayat'),
    ).toBeInTheDocument()

    tekan('ArrowDown')
    tekan('ArrowDown')
    tekan('ArrowDown')
    expect(screen.getByTestId('baris-surat-2')).toHaveAttribute(
      'data-disorot',
      'true',
    )
    tekan('Enter')

    expect(AudioPalsu.terakhir.src).toBe(urlSurat(2))
    expect(overlay()).toHaveAttribute('data-fase', 'kontrol')
    expect(dalamOverlay().getByText('Murottal · 3 dari 3')).toBeInTheDocument()
    expect(panel().getByText('Surat ke-36 · 83 ayat')).toBeInTheDocument()
  })

  it('Back di daftar kembali ke kontrol tanpa menutup overlay', async () => {
    await pasang()
    tekan('Enter')
    tekan('ArrowRight')
    tekan('ArrowRight')
    tekan('ArrowRight')
    tekan('Enter')
    expect(overlay()).toHaveAttribute('data-fase', 'daftar')

    tekan('Escape')
    expect(overlay()).toHaveAttribute('data-fase', 'kontrol')
    expect(screen.getByTestId('tombol-kontrol-daftar')).toHaveAttribute(
      'data-fokus',
      'true',
    )
    tekan('Escape')
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
  })

  it('daftar panjang hanya menampilkan lima baris di sekitar sorotan', async () => {
    const siaran = buatSiaran(3)
    const banyak = Array.from({ length: 12 }, (_, i) => ({
      ...siaran.daftar![i % 3]!,
    }))
    await pasang(buatSnapshot({ ...siaran, daftar: banyak }))

    tekan('Enter')
    tekan('ArrowRight')
    tekan('ArrowRight')
    tekan('ArrowRight')
    tekan('Enter')
    for (let i = 0; i < 6; i++) tekan('ArrowDown')

    const baris = screen.getAllByTestId(/^baris-surat-/)
    expect(baris).toHaveLength(5)
    expect(baris[1]).toHaveAttribute('data-disorot', 'true')
    expect(baris[1]).toHaveAttribute('data-testid', 'baris-surat-6')
  })

  it('klik pada tombol dan baris bekerja seperti OK', async () => {
    await pasang()
    tekan('Enter')
    act(() => screen.getByTestId('tombol-kontrol-berikutnya').click())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(1))

    act(() => screen.getByTestId('tombol-kontrol-daftar').click())
    expect(overlay()).toHaveAttribute('data-fase', 'daftar')
    act(() => screen.getByTestId('baris-surat-2').click())
    expect(AudioPalsu.terakhir.src).toBe(urlSurat(2))
  })

  it('satu surat: tombol ganti surat dan daftar nonaktif, tanpa "dari" maupun "Berikutnya"', async () => {
    await pasang(buatSnapshot(buatSiaran(1)))
    tekan('Enter')

    expect(dalamOverlay().getByText('Murottal')).toBeInTheDocument()
    expect(dalamOverlay().queryByText(/dari/)).not.toBeInTheDocument()
    expect(
      dalamOverlay().queryByText('Berikutnya', { selector: 'p' }),
    ).not.toBeInTheDocument()
    for (const id of ['sebelumnya', 'berikutnya', 'daftar']) {
      expect(screen.getByTestId(`tombol-kontrol-${id}`)).toBeDisabled()
    }
    expect(screen.getByTestId('tombol-kontrol-putar')).toBeEnabled()

    tekan('ArrowRight')
    expect(screen.getByTestId('tombol-kontrol-putar')).toHaveAttribute(
      'data-fokus',
      'true',
    )
    tekan('MediaTrackNext')
    expect(AudioPalsu.semua).toHaveLength(1)
  })

  it('tidak aktif pada pratinjau: tak ada audio dan OK tidak membuka overlay', async () => {
    await pasang(buatSnapshot(), true)
    expect(AudioPalsu.semua).toHaveLength(0)
    expect(tekan('Enter')).toBe(true)
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
  })

  it('tombol dengan Ctrl/Meta/Alt tidak dipakai, dan tahan-tekan OK tidak membolak-balik putar/jeda', async () => {
    await pasang()
    act(() => void fireEvent.keyDown(window, { key: 'p', ctrlKey: true }))
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()

    tekan('Enter')
    act(() => void fireEvent.keyDown(window, { key: 'Enter', repeat: true }))
    expect(AudioPalsu.terakhir.pause).not.toHaveBeenCalled()
  })

  it('suara diblokir: OK pertama hanya membuka blokir, OK berikutnya membuka overlay', async () => {
    const err = new Error('Autoplay blocked')
    err.name = 'NotAllowedError'
    AudioPalsu.galatPlay = err
    await pasang()
    AudioPalsu.galatPlay = null

    expect(screen.getByTestId('aktifkan-suara')).toBeInTheDocument()
    expect(tekan('Enter')).toBe(false)
    expect(screen.queryByTestId('aktifkan-suara')).not.toBeInTheDocument()
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()

    tekan('Enter')
    expect(overlay()).toBeInTheDocument()
  })

  it('overlay ikut hilang saat siaran murottal berakhir', async () => {
    const { rerender } = await pasang()
    tekan('Enter')
    expect(overlay()).toBeInTheDocument()

    const sesudahSelesai = keEpoch('2026-12-10', '20:31:00', ZONA)
    rerender(
      <LayarTv snapshot={buatSnapshot()} nowMs={sesudahSelesai} basi={null} />,
    )
    await act(async () => {})
    expect(screen.queryByTestId('kontrol-murottal')).not.toBeInTheDocument()
  })
})

describe('Murottal · ayat sinkron, equalizer, dan toggle terjemahan', () => {
  const fetchAyat = () =>
    vi.fn(async () =>
      new Response(
        JSON.stringify({
          suratNomor: 18,
          nama: 'الكهف',
          namaLatin: 'Al-Kahf',
          jumlahAyat: 110,
          qari: '05',
          ayat: [
            {
              nomorAyat: 1,
              teksArab: 'اَلْحَمْدُ لِلّٰهِ الَّذِيْٓ اَنْزَلَ عَلٰى عَبْدِهِ الْكِتٰبَ',
              teksIndonesia: 'Segala puji bagi Allah yang telah menurunkan Kitab.',
              audioUrl: 'https://cdn.equran.id/audio-partial/05/018001.mp3',
            },
            {
              nomorAyat: 2,
              teksArab: 'قَيِّمًا لِّيُنْذِرَ بَأْسًا شَدِيْدًا',
              teksIndonesia: 'Sebagai bimbingan yang lurus.',
              audioUrl: 'https://cdn.equran.id/audio-partial/05/018002.mp3',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

  beforeEach(() => {
    bersihkanCacheAyatMurottal()
    vi.useFakeTimers({ now: SEKARANG })
    AudioPalsu.semua = []
    AudioPalsu.galatPlay = null
    vi.stubGlobal('Audio', AudioPalsu)
  })

  afterEach(() => {
    bersihkanCacheAyatMurottal()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('menampilkan ayat Arab tanpa terjemahan secara bawaan, maju ke ayat berikutnya saat selesai, dan menganimasikan equalizer', async () => {
    vi.stubGlobal('fetch', fetchAyat())
    await pasang()
    await act(async () => {})

    expect(screen.getByTestId('murottal-ayat-badge')).toHaveTextContent(
      'Ayat 1 / 110',
    )
    expect(screen.getByTestId('murottal-ayat-aktif')).toHaveTextContent(
      'اَلْحَمْدُ لِلّٰهِ',
    )
    expect(
      screen.queryByTestId('murottal-ayat-terjemahan'),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('Audio: equran.id')).not.toBeInTheDocument()
    expect(screen.getByTestId('murottal-equalizer')).toHaveAttribute(
      'data-animasi',
      'aktif',
    )

    // Jeda menghentikan animasi equalizer
    tekan('MediaPlayPause')
    expect(screen.getByTestId('murottal-equalizer')).toHaveAttribute(
      'data-animasi',
      'diam',
    )
    tekan('MediaPlayPause')
    expect(screen.getByTestId('murottal-equalizer')).toHaveAttribute(
      'data-animasi',
      'aktif',
    )

    // Audio ayat 1 selesai -> maju ke ayat 2
    const audioAyat1 = AudioPalsu.semua.find((a) =>
      a.src.endsWith('/018001.mp3'),
    )
    expect(audioAyat1).toBeDefined()
    act(() => audioAyat1!.selesai())
    expect(screen.getByTestId('murottal-ayat-badge')).toHaveTextContent(
      'Ayat 2 / 110',
    )
    expect(screen.getByTestId('murottal-ayat-aktif')).toHaveTextContent(
      'قَيِّمًا لِّيُنْذِرَ',
    )
  })

  it('menampilkan terjemahan ayat bila tampilkanTerjemahanMurottal aktif', async () => {
    vi.stubGlobal('fetch', fetchAyat())
    const snap = buatSnapshot()
    snap.pengaturan.tampilkanTerjemahanMurottal = true
    await pasang(snap)
    await act(async () => {})

    expect(screen.getByTestId('murottal-ayat-terjemahan')).toHaveTextContent(
      'Segala puji bagi Allah yang telah menurunkan Kitab.',
    )
  })
})
