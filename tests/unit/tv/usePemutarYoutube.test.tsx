import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  JEDA_ULANG_MS,
  usePemutarYoutube,
  type UsePemutarYoutubeInput,
} from '#/hooks/tv/usePemutarYoutube'
import { PemainPalsu } from '../../fixtures/pemain-youtube-palsu'

const ITEMS = [
  { videoId: 'AAAAAAAAAAA', judul: 'Satu' },
  { videoId: 'BBBBBBBBBBB', judul: 'Dua' },
  { videoId: 'CCCCCCCCCCC', judul: 'Tiga' },
]

function Probe(props: UsePemutarYoutubeInput) {
  const { refHost, ...nilai } = usePemutarYoutube(props)
  return (
    <div>
      <div ref={refHost} data-testid="host" />
      <output data-testid="state">{JSON.stringify(nilai)}</output>
    </div>
  )
}

const state = () =>
  JSON.parse(screen.getByTestId('state').textContent ?? '{}') as {
    indeks: number
    posisi: number
    durasi: number
    durasiItem: Record<string, number>
    status: string
    suaraDiblokir: boolean
  }

async function pasang(props: Partial<UsePemutarYoutubeInput> = {}) {
  const hasil = render(<Probe siaranId={7} items={ITEMS} aktif {...props} />)
  await act(async () => {})
  return { ...hasil, pemain: () => PemainPalsu.semua.at(-1)! }
}

describe('usePemutarYoutube', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.parse('2026-12-11T10:00:00Z'))
    PemainPalsu.semua = []
    sessionStorage.clear()
    vi.stubGlobal('YT', { Player: PemainPalsu })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('memasang pemain nocookie dengan video pertama dan opsi TV', async () => {
    await pasang()
    expect(PemainPalsu.semua).toHaveLength(1)
    const { opsi, elemen } = PemainPalsu.semua[0]!
    expect(opsi.videoId).toBe('AAAAAAAAAAA')
    expect(opsi.host).toBe('https://www.youtube-nocookie.com')
    expect(opsi.playerVars).toMatchObject({
      autoplay: 1,
      controls: 0,
      rel: 0,
      playsinline: 1,
    })
    expect(screen.getByTestId('host')).toContainElement(elemen)
    expect(state().status).toBe('memuat')
  })

  it('tidak memasang pemain saat tidak aktif (offline)', async () => {
    await pasang({ aktif: false })
    expect(PemainPalsu.semua).toHaveLength(0)
  })

  it('lanjut ke video berikutnya saat selesai dan berulang dari awal di akhir', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.ubahState(1))
    expect(state().status).toBe('memutar')

    act(() => p.ubahState(0))
    expect(p.dimuat).toEqual(['BBBBBBBBBBB'])
    expect(state().indeks).toBe(1)

    act(() => p.ubahState(0))
    act(() => p.ubahState(0))
    expect(p.dimuat).toEqual(['BBBBBBBBBBB', 'CCCCCCCCCCC', 'AAAAAAAAAAA'])
    expect(state().indeks).toBe(0)
  })

  it('melewati video yang tidak bisa diputar', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.galat(101))
    expect(p.dimuat).toEqual(['BBBBBBBBBBB'])
    expect(state().indeks).toBe(1)
    expect(state().status).not.toBe('gagal')

    act(() => p.ubahState(1))
    act(() => p.galat(150))
    act(() => p.galat(100))
    expect(state().status).not.toBe('gagal')
  })

  it('gagal bila semua video berturut-turut error, lalu mencoba lagi setelah 5 menit', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.galat(100))
    act(() => p.galat(100))
    act(() => p.galat(100))
    expect(state().status).toBe('gagal')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(JEDA_ULANG_MS - 1000)
    })
    expect(PemainPalsu.semua).toHaveLength(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(PemainPalsu.semua).toHaveLength(2)
    expect(PemainPalsu.semua[0]!.dilepas).toBe(true)
    expect(PemainPalsu.semua[1]!.opsi.videoId).toBe('AAAAAAAAAAA')
    expect(state()).toMatchObject({ status: 'memuat', indeks: 0 })
  })

  it('gagal bila skrip API tak kunjung siap', async () => {
    vi.unstubAllGlobals()
    const tambah = vi
      .spyOn(document.head, 'appendChild')
      .mockImplementation((n) => n)
    render(<Probe siaranId={7} items={ITEMS} aktif />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(state().status).toBe('gagal')
    tambah.mockRestore()
  })

  it('melaporkan posisi dan durasi serta mengingat durasi tiap video', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    p.total = 3160
    p.waktu = 65.8
    act(() => p.ubahState(1))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(state()).toMatchObject({ posisi: 65, durasi: 3160 })
    expect(state().durasiItem).toEqual({ AAAAAAAAAAA: 3160 })
  })

  it('tidak memakai durasi video lama saat video baru belum mulai', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    p.total = 3160
    act(() => p.ubahState(1))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    act(() => p.ubahState(0))
    p.waktu = 0
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(state().durasi).toBe(0)
    expect(state().durasiItem).toEqual({ AAAAAAAAAAA: 3160 })
  })

  it('menyimpan posisi tiap 5 detik dan melanjutkannya saat dipasang ulang', async () => {
    const pertama = await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.ubahState(0))
    p.waktu = 120.4
    p.total = 900
    act(() => p.ubahState(1))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(sessionStorage.getItem('simasjid:tv:yt:7')).toContain('BBBBBBBBBBB')

    pertama.unmount()
    expect(p.dilepas).toBe(true)

    await pasang()
    const baru = PemainPalsu.semua[1]!
    expect(baru.opsi.videoId).toBe('BBBBBBBBBBB')
    expect(baru.opsi.playerVars?.start).toBe(120)
    expect(state().indeks).toBe(1)
  })

  it('siaran langsung selalu mulai dari live', async () => {
    sessionStorage.setItem(
      'simasjid:tv:yt:7',
      JSON.stringify({
        v: 'BBBBBBBBBBB',
        i: 1,
        t: 300,
        ts: Date.now(),
      }),
    )
    await pasang({ langsung: true })
    const p = PemainPalsu.semua[0]!
    expect(p.opsi.videoId).toBe('AAAAAAAAAAA')
    expect(p.opsi.playerVars).not.toHaveProperty('start')
    act(() => p.siap())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000)
    })
    expect(sessionStorage.getItem('simasjid:tv:yt:7')).toContain('BBBBBBBBBBB')
  })

  it('autoplay bersuara diblokir: bisukan, tandai, lalu buka suara saat ada tombol ditekan', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.diblokir())
    expect(p.mute).toHaveBeenCalled()
    expect(p.play).toHaveBeenCalled()
    expect(state().suaraDiblokir).toBe(true)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
    })
    expect(p.unMute).toHaveBeenCalled()
    expect(state().suaraDiblokir).toBe(false)
  })

  it('mendeteksi autoplay yang diam-diam tertahan setelah 5 detik', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    p.state = -1
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(p.mute).toHaveBeenCalled()
    expect(state().suaraDiblokir).toBe(true)
  })

  it('tidak menandai diblokir bila video sudah berjalan', async () => {
    await pasang()
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.ubahState(1))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(p.mute).not.toHaveBeenCalled()
    expect(state().suaraDiblokir).toBe(false)
  })

  it('melepas pemain dan mengosongkan kontainer saat dibongkar', async () => {
    const { unmount } = await pasang()
    const p = PemainPalsu.semua[0]!
    unmount()
    expect(p.dilepas).toBe(true)
  })

  it('daftar satu video diputar ulang saat selesai', async () => {
    await pasang({ items: [ITEMS[0]!] })
    const p = PemainPalsu.semua[0]!
    act(() => p.siap())
    act(() => p.ubahState(0))
    expect(p.dimuat).toEqual(['AAAAAAAAAAA'])
    expect(state().indeks).toBe(0)
  })
})
