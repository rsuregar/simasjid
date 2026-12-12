import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TransaksiAdmin } from '#/lib/kas/baca'

const { refresh, batalkan } = vi.hoisted(() => ({
  refresh: vi.fn(),
  batalkan: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('../../../src/app/admin/actions-m4', () => ({
  catatTransaksiAction: vi.fn(),
  batalkanTransaksiAction: (input: unknown) => batalkan(input),
}))

import { DaftarTransaksi } from '../../../src/app/admin/kas/DaftarTransaksi'
import { DialogBatal } from '../../../src/app/admin/kas/DialogBatal'

const ID_MASUK = '11111111-1111-4111-8111-111111111111'
const ID_KELUAR = '22222222-2222-4222-8222-222222222222'
const ID_PINDAH = '33333333-3333-4333-8333-333333333333'
const ID_BATAL = '44444444-4444-4444-8444-444444444444'

function trx(sebagian: Partial<TransaksiAdmin>): TransaksiAdmin {
  return {
    id: ID_MASUK,
    tanggal: '2026-12-11',
    jenis: 'masuk',
    jumlah: 1500000,
    posId: 1,
    posNama: 'Kas umum',
    posTujuanId: null,
    posTujuanNama: null,
    kategoriId: 4,
    kategoriNama: 'Infaq Jumat',
    keterangan: 'Kotak amal Jumat',
    dibuatOlehNama: 'Siti',
    dibuatPadaIso: '2026-12-11T05:00:00.000Z',
    terlambat: false,
    dibatalkan: null,
    ...sebagian,
  }
}

const DAFTAR: TransaksiAdmin[] = [
  trx({}),
  trx({
    id: ID_KELUAR,
    tanggal: '2026-12-10',
    jenis: 'keluar',
    jumlah: 500000,
    kategoriNama: 'Listrik dan air',
    keterangan: 'Tagihan PLN',
    dibuatOlehNama: 'Budi',
    terlambat: true,
  }),
  trx({
    id: ID_PINDAH,
    tanggal: '2026-12-09',
    jenis: 'pindah',
    jumlah: 250000,
    posTujuanId: 2,
    posTujuanNama: 'Rekening bank',
    kategoriId: null,
    kategoriNama: null,
    keterangan: null,
  }),
  trx({
    id: ID_BATAL,
    tanggal: '2026-12-08',
    jumlah: 75000,
    keterangan: 'Donatur lama',
    dibatalkan: {
      olehNama: 'Admin',
      padaIso: '2026-12-09T01:00:00.000Z',
      alasan: 'Salah input',
    },
  }),
]

const NAMA_MASUK = 'Batalkan transaksi Masuk Rp 1.500.000 Jum, 11 Des 2026'

function tampil(daftar = DAFTAR, onCatat = vi.fn()) {
  render(<DaftarTransaksi transaksi={daftar} onCatat={onCatat} />)
  return onCatat
}

const tabel = () => within(screen.getByRole('table'))
const kartu = () => within(screen.getByRole('list'))

function bukaDialog() {
  fireEvent.click(tabel().getByRole('button', { name: NAMA_MASUK }))
  return screen.getByRole('dialog', { name: 'Batalkan transaksi' })
}

function tombolKonfirmasi(dialog: HTMLElement) {
  return within(dialog).getByRole('button', { name: 'Batalkan transaksi' })
}

beforeEach(() => {
  refresh.mockReset()
  batalkan.mockReset()
})

describe('DaftarTransaksi: isi baris', () => {
  it('tabel punya keterangan tabel dan kepala kolom', () => {
    tampil()
    expect(
      screen.getByRole('table', { name: 'Daftar transaksi bulan ini' }),
    ).toBeInTheDocument()
    expect(
      tabel()
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual([
      'Tanggal',
      'Jenis',
      'Pos',
      'Kategori',
      'Jumlah',
      'Keterangan',
      'Dicatat oleh',
      'Status',
      'Aksi',
    ])
  })

  it('tabel dan kartu memuat baris yang sama', () => {
    tampil()
    expect(tabel().getAllByRole('row')).toHaveLength(1 + DAFTAR.length)
    expect(kartu().getAllByRole('listitem')).toHaveLength(DAFTAR.length)
  })

  it('jumlah bertanda: + untuk masuk, - untuk keluar, tanpa tanda untuk pindah', () => {
    tampil()
    for (const wadah of [tabel(), kartu()]) {
      expect(wadah.getByText('+Rp 1.500.000')).toBeInTheDocument()
      expect(wadah.getByText('-Rp 500.000')).toBeInTheDocument()
      expect(wadah.getByText('Rp 250.000')).toBeInTheDocument()
    }
  })

  it('pindah pos menampilkan asal → tujuan', () => {
    tampil()
    expect(tabel().getByText('Kas umum → Rekening bank')).toBeInTheDocument()
    expect(kartu().getByText('Kas umum → Rekening bank')).toBeInTheDocument()
  })

  it('menampilkan tanggal, jenis, kategori, keterangan, pencatat', () => {
    tampil()
    for (const wadah of [tabel(), kartu()]) {
      expect(wadah.getByText('Jum, 11 Des 2026')).toBeInTheDocument()
      expect(wadah.getAllByText('Infaq Jumat')).toHaveLength(2)
      expect(wadah.getByText('Tagihan PLN')).toBeInTheDocument()
      expect(wadah.getByText('Dicatat oleh Budi')).toBeInTheDocument()
      expect(wadah.getAllByText('Pindah pos').length).toBeGreaterThan(0)
    }
  })

  it('kategori kosong tampil sebagai tanda hubung pada transfer', () => {
    tampil([DAFTAR[2]])
    expect(
      within(screen.getAllByRole('row')[1]).getAllByText('-').length,
    ).toBeGreaterThan(0)
  })

  it('lencana Dicatat terlambat hanya untuk transaksi terlambat', () => {
    tampil()
    expect(tabel().getAllByText('Dicatat terlambat')).toHaveLength(1)
    expect(kartu().getAllByText('Dicatat terlambat')).toHaveLength(1)
  })

  it('baris batal dicoret, memuat nama dan alasan, tanpa tombol batalkan', () => {
    tampil()
    for (const wadah of [tabel(), kartu()]) {
      expect(wadah.getByText('+Rp 75.000')).toHaveClass('line-through')
      expect(wadah.getByText('Donatur lama')).toHaveClass('line-through')
      expect(
        wadah.getByText('Dibatalkan oleh Admin: Salah input'),
      ).toBeInTheDocument()
      expect(
        wadah.queryByRole('button', { name: /Rp 75\.000/ }),
      ).not.toBeInTheDocument()
      expect(wadah.getByText('+Rp 1.500.000')).not.toHaveClass('line-through')
    }
  })

  it('hanya ada tombol Batalkan: tidak ada ubah atau hapus', () => {
    tampil()
    const nama = screen
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'))
    expect(nama).toHaveLength(6)
    for (const n of nama) expect(n).toMatch(/^Batalkan transaksi /)
    expect(
      screen.queryByRole('button', { name: /ubah|edit|hapus/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /ubah|edit|hapus/i }),
    ).not.toBeInTheDocument()
  })

  it('nama tombol batalkan memuat jenis, jumlah, dan tanggal', () => {
    tampil()
    expect(
      tabel().getByRole('button', { name: NAMA_MASUK }),
    ).toBeInTheDocument()
    expect(
      kartu().getByRole('button', {
        name: 'Batalkan transaksi Keluar Rp 500.000 Kam, 10 Des 2026',
      }),
    ).toBeInTheDocument()
    expect(
      tabel().getByRole('button', {
        name: 'Batalkan transaksi Pindah pos Rp 250.000 Rab, 9 Des 2026',
      }),
    ).toBeInTheDocument()
  })
})

describe('DaftarTransaksi: kosong', () => {
  it('menampilkan keadaan kosong dan tombol Catat transaksi', () => {
    const onCatat = tampil([])
    expect(screen.getByText('Belum ada transaksi di bulan ini')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Catat transaksi' }))
    expect(onCatat).toHaveBeenCalledTimes(1)
  })

  it('wilayah status selalu ada dan kosong sebelum pembatalan', () => {
    tampil([])
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(status).toBeEmptyDOMElement()
  })
})

describe('DialogBatal lewat DaftarTransaksi', () => {
  it('dialog terbuka dengan judul, ringkasan transaksi, dan kolom alasan', () => {
    tampil()
    const dialog = bukaDialog()
    expect(dialog).toHaveTextContent('Masuk Rp 1.500.000')
    expect(dialog).toHaveTextContent('Jum, 11 Des 2026')
    expect(dialog).toHaveTextContent('Kas umum')
    const alasan = within(dialog).getByLabelText('Alasan pembatalan')
    expect(alasan).toHaveAttribute('maxlength', '200')
    expect(
      within(dialog).getByRole('button', { name: 'Tutup' }),
    ).toBeInTheDocument()
  })

  it('alasan kosong: pesan Alasan wajib diisi, fokus ke kolom, aksi tidak dipanggil', () => {
    tampil()
    const dialog = bukaDialog()
    const alasan = within(dialog).getByLabelText('Alasan pembatalan')
    fireEvent.change(alasan, { target: { value: '   ' } })
    fireEvent.click(tombolKonfirmasi(dialog))
    expect(within(dialog).getByText('Alasan wajib diisi')).toBeInTheDocument()
    expect(alasan).toHaveAttribute('aria-invalid', 'true')
    expect(alasan).toHaveAccessibleDescription('Alasan wajib diisi')
    expect(alasan).toHaveFocus()
    expect(batalkan).not.toHaveBeenCalled()
  })

  it('alasan terlalu pendek memakai pesan skema', () => {
    tampil()
    const dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: 'ab' },
    })
    fireEvent.click(tombolKonfirmasi(dialog))
    expect(
      within(dialog).getByText('Alasan wajib diisi (minimal 3 karakter)'),
    ).toBeInTheDocument()
    expect(batalkan).not.toHaveBeenCalled()
  })

  it('memanggil aksi dengan id dan alasan yang dipangkas; sukses: refresh, dialog tutup, status', async () => {
    batalkan.mockResolvedValue({ ok: true })
    tampil()
    const dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: '  Salah catat  ' },
    })
    fireEvent.click(tombolKonfirmasi(dialog))
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1))
    expect(batalkan).toHaveBeenCalledTimes(1)
    expect(batalkan).toHaveBeenCalledWith({
      id: ID_MASUK,
      alasan: 'Salah catat',
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('status')).toHaveTextContent('Transaksi dibatalkan')
  })

  it('galat dari aksi tampil di dalam dialog dan dialog tetap terbuka', async () => {
    batalkan.mockResolvedValue({
      ok: false,
      error: 'Transaksi sudah dibatalkan',
    })
    tampil()
    const dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: 'Salah catat' },
    })
    fireEvent.click(tombolKonfirmasi(dialog))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Transaksi sudah dibatalkan',
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(refresh).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('panggilan yang ditolak menampilkan pesan koneksi di dalam dialog', async () => {
    batalkan.mockRejectedValue(new Error('Failed to fetch'))
    tampil()
    const dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: 'Salah catat' },
    })
    fireEvent.click(tombolKonfirmasi(dialog))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Koneksi terputus. Coba lagi.',
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(refresh).not.toHaveBeenCalled()
  })

  it('klik ganda saat permintaan berjalan hanya mengirim satu', async () => {
    let selesai: (v: { ok: true }) => void = () => {}
    batalkan.mockReturnValue(
      new Promise((res) => {
        selesai = res
      }),
    )
    tampil()
    const dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: 'Salah catat' },
    })
    fireEvent.click(tombolKonfirmasi(dialog))
    fireEvent.click(tombolKonfirmasi(dialog))
    expect(batalkan).toHaveBeenCalledTimes(1)
    await act(async () => {
      selesai({ ok: true })
    })
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('Tutup menutup dialog tanpa memanggil aksi', () => {
    tampil()
    const dialog = bukaDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tutup' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(batalkan).not.toHaveBeenCalled()
  })

  it('membuka dialog lagi untuk transaksi lain memulai dengan alasan kosong', () => {
    tampil()
    let dialog = bukaDialog()
    fireEvent.change(within(dialog).getByLabelText('Alasan pembatalan'), {
      target: { value: 'Salah catat' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tutup' }))
    fireEvent.click(
      kartu().getByRole('button', {
        name: 'Batalkan transaksi Keluar Rp 500.000 Kam, 10 Des 2026',
      }),
    )
    dialog = screen.getByRole('dialog', { name: 'Batalkan transaksi' })
    expect(within(dialog).getByLabelText('Alasan pembatalan')).toHaveValue('')
    expect(dialog).toHaveTextContent('Keluar Rp 500.000')
  })
})

describe('DialogBatal', () => {
  it('tanpa transaksi tidak menggambar dialog', () => {
    render(<DialogBatal transaksi={null} onTutup={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Tutup memanggil onTutup', () => {
    const onTutup = vi.fn()
    render(<DialogBatal transaksi={DAFTAR[0]} onTutup={onTutup} />)
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onTutup).toHaveBeenCalledTimes(1)
  })
})
