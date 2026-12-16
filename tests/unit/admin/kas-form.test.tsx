import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { refresh, catat } = vi.hoisted(() => ({
  refresh: vi.fn(),
  catat: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('../../../src/app/admin/actions-m4', () => ({
  catatTransaksiAction: (input: unknown) => catat(input),
  batalkanTransaksiAction: vi.fn(),
}))

import { PESAN_ID_TRANSAKSI_BENTROK } from '#/lib/kas/skema'
import {
  FormTransaksi,
  type PropsFormTransaksi,
} from '../../../src/app/admin/kas/FormTransaksi'

const POS = [
  { id: 1, nama: 'Kas umum' },
  { id: 2, nama: 'Rekening bank' },
  { id: 3, nama: 'Dana kegiatan' },
]
const KATEGORI: PropsFormTransaksi['kategori'] = [
  { id: 4, nama: 'Infaq Jumat', jenis: 'masuk' },
  { id: 5, nama: 'Donatur', jenis: 'masuk' },
  { id: 6, nama: 'Listrik dan air', jenis: 'keluar' },
]
const HARI_INI = '2026-12-11'
const KUNCI = 'simasjid:kas:pos-terakhir'
const GALAT_KONEKSI = 'Koneksi terputus. Isian Anda masih ada.'

function tampil(sebagian: Partial<PropsFormTransaksi> = {}) {
  return render(
    <FormTransaksi
      pos={POS}
      kategori={KATEGORI}
      hariIni={HARI_INI}
      {...sebagian}
    />,
  )
}

const jumlah = () => screen.getByLabelText('Jumlah (Rp)') as HTMLInputElement
const kategori = () =>
  screen.getByRole('combobox', { name: 'Kategori' }) as HTMLSelectElement
const posSelect = () =>
  screen.getByRole('combobox', { name: 'Pos' }) as HTMLSelectElement
const keterangan = () => screen.getByLabelText('Keterangan') as HTMLInputElement
const tombolKirim = () =>
  screen.getByRole('button', {
    name: /^(Catat transaksi|Menyimpan…|Coba simpan lagi)$/,
  })

function ketik(el: HTMLElement, value: string) {
  fireEvent.change(el, { target: { value } })
}

function isiMasukValid() {
  ketik(kategori(), '4')
  ketik(jumlah(), '1500000')
}

function namaOpsi(select: HTMLElement) {
  return within(select)
    .getAllByRole('option')
    .map((o) => o.textContent)
}

beforeEach(() => {
  let n = 0
  vi.stubGlobal('crypto', {
    randomUUID: () =>
      `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  })
  localStorage.clear()
  refresh.mockReset()
  catat.mockReset()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('FormTransaksi: tampilan awal', () => {
  it('judul h2, kelompok Jenis dengan tiga radio, Masuk terpilih', () => {
    tampil()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Catat transaksi' }),
    ).toBeInTheDocument()
    const grup = screen.getByRole('group', { name: 'Jenis' })
    expect(
      within(grup)
        .getAllByRole('radio')
        .map((r) => r.getAttribute('value')),
    ).toEqual(['masuk', 'keluar', 'pindah'])
    expect(screen.getByRole('radio', { name: 'Masuk' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Keluar' })).not.toBeChecked()
    expect(screen.getByRole('radio', { name: 'Pindah pos' })).not.toBeChecked()
  })

  it('tanggal bawaan hari ini dan tidak boleh melewatinya', () => {
    tampil()
    const tanggal = screen.getByLabelText('Tanggal')
    expect(tanggal).toHaveAttribute('type', 'date')
    expect(tanggal).toHaveValue(HARI_INI)
    expect(tanggal).toHaveAttribute('max', HARI_INI)
  })

  it('kolom jumlah teks numerik tanpa isi otomatis, keterangan dibatasi 200', () => {
    tampil()
    expect(jumlah()).toHaveAttribute('type', 'text')
    expect(jumlah()).toHaveAttribute('inputmode', 'numeric')
    expect(jumlah()).toHaveAttribute('autocomplete', 'off')
    expect(keterangan()).toHaveAttribute('maxlength', '200')
    expect(
      screen.getByText(/hanya terlihat oleh bendahara dan admin/i),
    ).toBeInTheDocument()
  })

  it('tombol kirim tidak pernah disabled walau form kosong; bilah lengket di bawah', () => {
    tampil()
    const tombol = tombolKirim()
    expect(tombol).toHaveTextContent('Catat transaksi')
    expect(tombol).not.toBeDisabled()
    const bilah = tombol.closest('div')
    expect(bilah).toHaveClass('sticky', 'bottom-0', 'bg-background')
    expect(bilah).toHaveClass('pb-[env(safe-area-inset-bottom)]')
  })
})

describe('FormTransaksi: jumlah', () => {
  it('memberi titik ribuan saat mengetik', () => {
    tampil()
    ketik(jumlah(), '1500000')
    expect(jumlah()).toHaveValue('1.500.000')
    ketik(jumlah(), '12a34')
    expect(jumlah()).toHaveValue('1.234')
  })

  it('pecahan tidak dibuang diam-diam', () => {
    tampil()
    ketik(jumlah(), '1500,50')
    expect(jumlah()).toHaveValue('1.500,50')
  })
})

describe('FormTransaksi: pos dan kategori', () => {
  it('pilihan pos tidak ada bila hanya satu pos aktif, dan id-nya dipakai diam-diam', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil({ pos: [{ id: 9, nama: 'Kas umum' }] })
    expect(
      screen.queryByRole('combobox', { name: 'Pos' }),
    ).not.toBeInTheDocument()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(1))
    expect(catat.mock.calls[0][0]).toMatchObject({ posId: 9 })
  })

  it('pilihan pos ada bila dua pos atau lebih', () => {
    tampil()
    expect(namaOpsi(posSelect())).toEqual([
      'Kas umum',
      'Rekening bank',
      'Dana kegiatan',
    ])
    expect(posSelect()).toHaveValue('1')
  })

  it('memulihkan pos terakhir dari localStorage', () => {
    localStorage.setItem(KUNCI, '2')
    tampil()
    expect(posSelect()).toHaveValue('2')
  })

  it('mengabaikan pos tersimpan yang sudah tidak aktif', () => {
    localStorage.setItem(KUNCI, '77')
    tampil()
    expect(posSelect()).toHaveValue('1')
  })

  it('kategori mengikuti jenis, dan terhapus bila tidak cocok lagi', () => {
    tampil()
    expect(namaOpsi(kategori())).toEqual([
      'Pilih kategori',
      'Infaq Jumat',
      'Donatur',
    ])
    ketik(kategori(), '4')
    fireEvent.click(screen.getByRole('radio', { name: 'Keluar' }))
    expect(namaOpsi(kategori())).toEqual(['Pilih kategori', 'Listrik dan air'])
    expect(kategori()).toHaveValue('')
  })

  it('kategori tetap bila masih cocok dengan jenis baru', () => {
    tampil()
    ketik(kategori(), '4')
    fireEvent.click(screen.getByRole('radio', { name: 'Masuk' }))
    expect(kategori()).toHaveValue('4')
  })

  it('Pindah pos menyembunyikan kategori dan menampilkan Pos tujuan tanpa pos asal', () => {
    tampil()
    expect(
      screen.queryByRole('combobox', { name: 'Pos tujuan' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Pindah pos' }))
    expect(
      screen.queryByRole('combobox', { name: 'Kategori' }),
    ).not.toBeInTheDocument()
    const tujuan = screen.getByRole('combobox', { name: 'Pos tujuan' })
    expect(namaOpsi(tujuan)).toEqual([
      'Pilih pos tujuan',
      'Rekening bank',
      'Dana kegiatan',
    ])
  })

  it('mengganti pos asal menjadi sama dengan tujuan mengosongkan tujuan', () => {
    tampil()
    fireEvent.click(screen.getByRole('radio', { name: 'Pindah pos' }))
    const tujuan = screen.getByRole('combobox', { name: 'Pos tujuan' })
    ketik(tujuan, '2')
    expect(tujuan).toHaveValue('2')
    ketik(posSelect(), '2')
    expect(screen.getByRole('combobox', { name: 'Pos tujuan' })).toHaveValue('')
  })

  it('pindah pos terkirim tanpa kategori dan dengan pos tujuan', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    fireEvent.click(screen.getByRole('radio', { name: 'Pindah pos' }))
    ketik(screen.getByRole('combobox', { name: 'Pos tujuan' }), '2')
    ketik(jumlah(), '250000')
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(1))
    expect(catat.mock.calls[0][0]).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      jenis: 'pindah',
      tanggal: HARI_INI,
      jumlah: 250000,
      posId: 1,
      posTujuanId: 2,
      kategoriId: null,
      keterangan: null,
    })
  })
})

describe('FormTransaksi: validasi', () => {
  it('kirim kosong menampilkan ringkasan, memfokuskannya, dan tidak memanggil aksi', () => {
    tampil()
    ketik(keterangan(), 'Setoran Jumat')
    fireEvent.click(tombolKirim())
    const ringkasan = screen.getByRole('alert')
    expect(ringkasan).toHaveFocus()
    expect(ringkasan).toHaveAttribute('tabindex', '-1')
    expect(within(ringkasan).getByText('Periksa isian berikut')).toBeVisible()
    expect(
      within(ringkasan).getByRole('link', { name: 'Kategori wajib diisi' }),
    ).toHaveAttribute('href', '#kas-kategori')
    expect(
      within(ringkasan).getByRole('link', { name: 'Jumlah wajib diisi' }),
    ).toHaveAttribute('href', '#kas-jumlah')
    expect(catat).not.toHaveBeenCalled()
    expect(keterangan()).toHaveValue('Setoran Jumat')
    expect(tombolKirim()).not.toBeDisabled()
  })

  it('kolom bermasalah ditandai aria-invalid dan menunjuk pesan galatnya', () => {
    tampil()
    fireEvent.click(tombolKirim())
    expect(jumlah()).toHaveAttribute('aria-invalid', 'true')
    expect(jumlah()).toHaveAttribute('aria-describedby', 'kas-jumlah-galat')
    expect(document.getElementById('kas-jumlah-galat')).toHaveTextContent(
      'Jumlah wajib diisi',
    )
  })

  it('blur hanya memunculkan galat kolom itu sendiri', () => {
    tampil()
    fireEvent.blur(jumlah())
    expect(jumlah()).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById('kas-jumlah-galat')).toHaveTextContent(
      'Jumlah wajib diisi',
    )
    expect(screen.queryByText('Kategori wajib diisi')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('galat kolom hilang setelah isiannya diperbaiki', () => {
    tampil()
    fireEvent.click(tombolKirim())
    ketik(jumlah(), '1000')
    expect(jumlah()).toHaveAttribute('aria-invalid', 'false')
    expect(document.getElementById('kas-jumlah-galat')).toBeNull()
    expect(kategori()).toHaveAttribute('aria-invalid', 'true')
  })

  it('jumlah berpecahan ditolak dengan pesan angka bulat', () => {
    tampil()
    isiMasukValid()
    ketik(jumlah(), '1500,50')
    fireEvent.click(tombolKirim())
    expect(
      within(screen.getByRole('alert')).getByText(
        'Jumlah harus berupa angka bulat',
      ),
    ).toBeInTheDocument()
    expect(catat).not.toHaveBeenCalled()
  })
})

describe('FormTransaksi: tanggal dan jumlah', () => {
  const tanggal = () => screen.getByLabelText('Tanggal')

  it('tanggal di masa depan ditolak: ringkasan, tautan ke kolom, aksi tidak dipanggil', () => {
    tampil()
    isiMasukValid()
    ketik(tanggal(), '2026-12-12')
    fireEvent.click(tombolKirim())
    expect(
      within(screen.getByRole('alert')).getByRole('link', {
        name: 'Tanggal transaksi tidak boleh di masa depan',
      }),
    ).toHaveAttribute('href', '#kas-tanggal')
    expect(tanggal()).toHaveAttribute('aria-invalid', 'true')
    expect(catat).not.toHaveBeenCalled()
  })

  it('hari ini masih boleh', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(1))
    expect(tanggal()).toHaveAttribute('aria-invalid', 'false')
  })

  it('blur pada tanggal masa depan memunculkan galat kolom itu', () => {
    tampil()
    ketik(tanggal(), '2026-12-12')
    fireEvent.blur(tanggal())
    expect(tanggal()).toHaveAttribute('aria-invalid', 'true')
    expect(document.getElementById('kas-tanggal-galat')).toHaveTextContent(
      'Tanggal transaksi tidak boleh di masa depan',
    )
  })

  it('galat tanggal masa depan bertahan selama tanggalnya masih di masa depan, hilang saat diperbaiki', () => {
    tampil()
    isiMasukValid()
    ketik(tanggal(), '2026-12-12')
    fireEvent.click(tombolKirim())
    ketik(tanggal(), '2026-12-20')
    expect(tanggal()).toHaveAttribute('aria-invalid', 'true')
    ketik(tanggal(), HARI_INI)
    expect(tanggal()).toHaveAttribute('aria-invalid', 'false')
    expect(document.getElementById('kas-tanggal-galat')).toBeNull()
  })

  it('tanggal dikosongkan: Tanggal wajib diisi', () => {
    tampil()
    isiMasukValid()
    ketik(tanggal(), '')
    fireEvent.click(tombolKirim())
    expect(
      within(screen.getByRole('alert')).getByRole('link', {
        name: 'Tanggal wajib diisi',
      }),
    ).toHaveAttribute('href', '#kas-tanggal')
    expect(catat).not.toHaveBeenCalled()
  })

  it('jumlah yang melewati batas dibilang terlalu besar, bukan bukan-bulat', () => {
    tampil()
    isiMasukValid()
    ketik(jumlah(), '99999999999999')
    fireEvent.click(tombolKirim())
    const ringkasan = screen.getByRole('alert')
    expect(within(ringkasan).getByText('Jumlah terlalu besar')).toBeVisible()
    expect(
      within(ringkasan).queryByText('Jumlah harus berupa angka bulat'),
    ).not.toBeInTheDocument()
    expect(catat).not.toHaveBeenCalled()
  })
})

describe('FormTransaksi: pengiriman', () => {
  it('galat bisnis tampil di ringkasan tanpa tautan, isian dan id tetap', async () => {
    catat.mockResolvedValueOnce({ ok: false, error: 'Pos tidak aktif' })
    catat.mockResolvedValueOnce({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    const ringkasan = await screen.findByRole('alert')
    expect(ringkasan).toHaveTextContent('Pos tidak aktif')
    expect(within(ringkasan).queryByRole('link')).not.toBeInTheDocument()
    await waitFor(() => expect(ringkasan).toHaveFocus())
    expect(jumlah()).toHaveValue('1.500.000')
    expect(kategori()).toHaveValue('4')
    expect(refresh).not.toHaveBeenCalled()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(2))
    expect(catat.mock.calls[1][0].id).toBe(catat.mock.calls[0][0].id)
  })

  it('aksi yang ditolak (jaringan): isian utuh, label Coba simpan lagi, id yang sama dikirim ulang', async () => {
    catat.mockRejectedValueOnce(new Error('Failed to fetch'))
    catat.mockResolvedValueOnce({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    ketik(keterangan(), 'Kotak amal')
    fireEvent.click(tombolKirim())
    const ringkasan = await screen.findByRole('alert')
    expect(ringkasan).toHaveTextContent(GALAT_KONEKSI)
    await waitFor(() => expect(ringkasan).toHaveFocus())
    expect(jumlah()).toHaveValue('1.500.000')
    expect(kategori()).toHaveValue('4')
    expect(keterangan()).toHaveValue('Kotak amal')
    expect(tombolKirim()).toHaveTextContent('Coba simpan lagi')
    expect(tombolKirim()).not.toBeDisabled()

    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(2))
    expect(catat.mock.calls[1][0].id).toBe(catat.mock.calls[0][0].id)
    await waitFor(() =>
      expect(tombolKirim()).toHaveTextContent('Catat transaksi'),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sukses: refresh, jumlah, kategori, keterangan kosong; jenis, pos, tanggal tetap', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    ketik(posSelect(), '2')
    ketik(screen.getByLabelText('Tanggal'), '2026-12-05')
    isiMasukValid()
    ketik(keterangan(), 'Setoran')
    fireEvent.click(tombolKirim())

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(catat.mock.calls[0][0]).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      jenis: 'masuk',
      tanggal: '2026-12-05',
      jumlah: 1500000,
      posId: 2,
      posTujuanId: null,
      kategoriId: 4,
      keterangan: 'Setoran',
    })
    expect(jumlah()).toHaveValue('')
    expect(kategori()).toHaveValue('')
    expect(keterangan()).toHaveValue('')
    expect(screen.getByRole('radio', { name: 'Masuk' })).toBeChecked()
    expect(posSelect()).toHaveValue('2')
    expect(screen.getByLabelText('Tanggal')).toHaveValue('2026-12-05')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Transaksi dicatat: Masuk Rp 1.500.000',
    )
    expect(jumlah()).toHaveFocus()
    expect(localStorage.getItem(KUNCI)).toBe('2')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sukses memperbarui id: kiriman berikutnya memakai id baru', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(2))
    expect(catat.mock.calls[0][0].id).toBe(
      '00000000-0000-4000-8000-000000000001',
    )
    expect(catat.mock.calls[1][0].id).toBe(
      '00000000-0000-4000-8000-000000000002',
    )
  })

  it('tanpa crypto.randomUUID (HTTP biasa) formulir tetap tampil dan id berbentuk UUID v4', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (a: Uint8Array) => a.fill(0xab),
    })
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(1))
    expect(catat.mock.calls[0][0].id).toBe(
      'abababab-abab-4bab-abab-abababababab',
    )
  })

  it('percobaan terputus lalu isian diubah dan server menjawab id bentrok: pesan jelas, daftar disegarkan, id baru', async () => {
    catat.mockRejectedValueOnce(new Error('Failed to fetch'))
    catat.mockResolvedValueOnce({
      ok: false,
      error: PESAN_ID_TRANSAKSI_BENTROK,
    })
    catat.mockResolvedValueOnce({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await waitFor(() =>
      expect(tombolKirim()).toHaveTextContent('Coba simpan lagi'),
    )
    expect(refresh).not.toHaveBeenCalled()

    ketik(jumlah(), '2000000')
    fireEvent.click(tombolKirim())
    const ringkasan = await screen.findByRole('alert')
    await waitFor(() =>
      expect(ringkasan).toHaveTextContent(
        /Transaksi sebelumnya sudah tercatat dengan isian yang berbeda\. Periksa daftar transaksi, batalkan yang keliru, lalu catat ulang\./,
      ),
    )
    expect(ringkasan).not.toHaveTextContent(PESAN_ID_TRANSAKSI_BENTROK)
    expect(within(ringkasan).queryByRole('link')).not.toBeInTheDocument()
    await waitFor(() => expect(ringkasan).toHaveFocus())
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(tombolKirim()).toHaveTextContent('Catat transaksi')
    expect(jumlah()).toHaveValue('2.000.000')
    expect(kategori()).toHaveValue('4')

    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(3))
    const ids = catat.mock.calls.map((c) => c[0].id)
    expect(ids).toEqual([
      '00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000002',
    ])
    expect(catat.mock.calls[2][0].jumlah).toBe(2000000)
  })

  it('galat bisnis lain tidak mengganti id dan tidak menyegarkan daftar', async () => {
    catat.mockResolvedValueOnce({ ok: false, error: 'Pos tidak aktif' })
    catat.mockResolvedValueOnce({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    await screen.findByRole('alert')
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(catat).toHaveBeenCalledTimes(2))
    expect(catat.mock.calls[1][0].id).toBe(catat.mock.calls[0][0].id)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('klik kedua saat permintaan berjalan diabaikan', async () => {
    let selesai: (v: { ok: true; id: string }) => void = () => {}
    catat.mockReturnValue(
      new Promise((res) => {
        selesai = res
      }),
    )
    tampil()
    isiMasukValid()
    fireEvent.click(tombolKirim())
    expect(tombolKirim()).toHaveTextContent('Menyimpan…')
    expect(tombolKirim()).toHaveAttribute('aria-busy', 'true')
    expect(tombolKirim()).not.toBeDisabled()
    fireEvent.click(tombolKirim())
    expect(catat).toHaveBeenCalledTimes(1)
    await act(async () => {
      selesai({ ok: true, id: 'x' })
    })
    expect(tombolKirim()).toHaveTextContent('Catat transaksi')
    expect(tombolKirim()).toHaveAttribute('aria-busy', 'false')
  })

  it('wilayah status selalu ada walau kosong', () => {
    tampil()
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toBeEmptyDOMElement()
  })
})

describe('FormTransaksi: penjaga isian belum disimpan', () => {
  it('beforeunload dicegah hanya setelah ada isian', () => {
    tampil()
    const awal = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(awal)
    expect(awal.defaultPrevented).toBe(false)

    ketik(jumlah(), '5000')
    const kemudian = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(kemudian)
    expect(kemudian.defaultPrevented).toBe(true)
  })

  const cobaTinggalkan = () => {
    const e = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(e)
    return e.defaultPrevented
  }

  it('keterangan saja sudah dianggap isian', () => {
    tampil()
    ketik(keterangan(), 'Setoran Jumat')
    expect(cobaTinggalkan()).toBe(true)
  })

  it('hanya memilih jenis, kategori, atau pos tujuan tidak dianggap isian', () => {
    tampil()
    fireEvent.click(screen.getByRole('radio', { name: 'Keluar' }))
    ketik(kategori(), '6')
    expect(cobaTinggalkan()).toBe(false)
    fireEvent.click(screen.getByRole('radio', { name: 'Pindah pos' }))
    ketik(screen.getByRole('combobox', { name: 'Pos tujuan' }), '2')
    expect(cobaTinggalkan()).toBe(false)
  })

  it('jumlah yang dikosongkan lagi tidak lagi dianggap isian', () => {
    tampil()
    ketik(jumlah(), '5000')
    expect(cobaTinggalkan()).toBe(true)
    ketik(jumlah(), '')
    expect(cobaTinggalkan()).toBe(false)
  })

  it('setelah sukses tidak ada isian yang tersisa', async () => {
    catat.mockResolvedValue({ ok: true, id: 'x' })
    tampil()
    isiMasukValid()
    ketik(keterangan(), 'Setoran')
    expect(cobaTinggalkan()).toBe(true)
    fireEvent.click(tombolKirim())
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(cobaTinggalkan()).toBe(false)
  })
})
