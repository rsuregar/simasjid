import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { KasKategori, KasPos } from '#/lib/db/schema'
import type { DataHalamanKas } from '#/lib/kas/baca'

const { refresh, simpanPos, simpanKategori } = vi.hoisted(() => ({
  refresh: vi.fn(),
  simpanPos: vi.fn(),
  simpanKategori: vi.fn(),
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('../../../src/app/admin/actions-m4', () => ({
  simpanPosKasAction: (input: unknown) => simpanPos(input),
  simpanKategoriKasAction: (input: unknown) => simpanKategori(input),
}))

import {
  PengaturanKas,
  type PropsPengaturanKas,
} from '../../../src/app/admin/kas/PengaturanKas'

const POS: KasPos[] = [
  {
    id: 1,
    masjidId: 1,
    nama: 'Kas Umum',
    saldoAwal: 14_400_000,
    saldoAwalTanggal: '2026-12-01',
    urutan: 0,
    aktif: true,
    dibuatPada: new Date('2026-12-01T00:00:00Z'),
  },
]

const KATEGORI: KasKategori[] = [
  {
    id: 10,
    masjidId: 1,
    nama: 'Infaq Jumat',
    jenis: 'masuk',
    kode: 'infaq-jumat',
    aktif: true,
    dibuatPada: new Date('2026-12-01T00:00:00Z'),
  },
  {
    id: 11,
    masjidId: 1,
    nama: 'Listrik & Air',
    jenis: 'keluar',
    kode: null,
    aktif: true,
    dibuatPada: new Date('2026-12-01T00:00:00Z'),
  },
]

const AUDIT: DataHalamanKas['auditSaldoAwal'] = [
  {
    posNama: 'Kas Umum',
    saldoAwalLama: 10_000_000,
    saldoAwalBaru: 14_400_000,
    olehNama: 'Ahmad Fauzi',
    waktuIso: '2026-12-02T01:00:00.000Z',
  },
]

function renderPengaturan(sebagian: Partial<PropsPengaturanKas> = {}) {
  return render(
    <PengaturanKas
      pos={POS}
      kategori={KATEGORI}
      hariIni="2026-12-16"
      zona="Asia/Makassar"
      bisaUbahSaldoAwal={true}
      auditSaldoAwal={AUDIT}
      {...sebagian}
    />,
  )
}

beforeEach(() => {
  refresh.mockReset()
  simpanPos.mockReset()
  simpanKategori.mockReset()
})

describe('PengaturanKas', () => {
  it('menampilkan daftar pos, kategori masuk/keluar, dan riwayat audit saldo awal', () => {
    renderPengaturan()

    const listPos = screen.getByRole('list', { name: 'Daftar pos kas' })
    expect(within(listPos).getByText('Kas Umum')).toBeInTheDocument()
    expect(within(listPos).getByText(/Rp 14\.400\.000/)).toBeInTheDocument()

    const listMasuk = screen.getByRole('list', {
      name: 'Daftar kategori Pemasukan',
    })
    expect(within(listMasuk).getByText('Infaq Jumat')).toBeInTheDocument()

    const listKeluar = screen.getByRole('list', {
      name: 'Daftar kategori Pengeluaran',
    })
    expect(within(listKeluar).getByText('Listrik & Air')).toBeInTheDocument()

    expect(screen.getByText(/Riwayat perubahan saldo awal/)).toBeInTheDocument()
    expect(screen.getByText(/Ahmad Fauzi/)).toBeInTheDocument()
  })

  it('menambah pos baru dan memanggil simpanPosKasAction', async () => {
    simpanPos.mockResolvedValue({
      ok: true,
      pos: { ...POS[0], id: 2, nama: 'Kas Pembangunan', saldoAwal: 2_500_000 },
    })
    renderPengaturan({ bisaUbahSaldoAwal: false })

    const inputNama = screen.getByLabelText('Nama pos')
    const inputSaldo = screen.getByLabelText('Saldo awal (Rp)')
    expect(inputSaldo).toBeEnabled()

    fireEvent.change(inputNama, { target: { value: 'Kas Pembangunan' } })
    fireEvent.change(inputSaldo, { target: { value: '2500000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tambah pos' }))

    await waitFor(() => {
      expect(simpanPos).toHaveBeenCalledWith({
        id: undefined,
        nama: 'Kas Pembangunan',
        saldoAwal: 2_500_000,
        saldoAwalTanggal: null,
        aktif: true,
      })
    })
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Pos Kas Pembangunan ditambahkan',
    )
  })

  it('mengunci input saldo awal saat bendahara mengubah pos yang sudah ada, tetapi tetap bisa mengubah nama', async () => {
    simpanPos.mockResolvedValue({
      ok: true,
      pos: { ...POS[0], nama: 'Kas Operasional' },
    })
    renderPengaturan({ bisaUbahSaldoAwal: false })

    fireEvent.click(screen.getByRole('button', { name: 'Ubah pos' }))

    expect(screen.getByLabelText('Saldo awal (Rp)')).toBeDisabled()
    expect(
      screen.getByLabelText('Tanggal saldo awal (opsional)'),
    ).toBeDisabled()
    expect(
      screen.getByText(
        'Hanya admin yang dapat mengubah saldo awal pos yang sudah ada.',
      ),
    ).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nama pos'), {
      target: { value: 'Kas Operasional' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Simpan perubahan pos' }),
    )

    await waitFor(() => {
      expect(simpanPos).toHaveBeenCalledWith({
        id: 1,
        nama: 'Kas Operasional',
        saldoAwal: 14_400_000,
        saldoAwalTanggal: '2026-12-01',
        aktif: true,
      })
    })
  })

  it('admin tetap bisa mengubah saldo awal pos yang sudah ada', async () => {
    simpanPos.mockResolvedValue({
      ok: true,
      pos: { ...POS[0], saldoAwal: 15_000_000 },
    })
    renderPengaturan({ bisaUbahSaldoAwal: true })

    fireEvent.click(screen.getByRole('button', { name: 'Ubah pos' }))
    const inputSaldo = screen.getByLabelText('Saldo awal (Rp)')
    expect(inputSaldo).toBeEnabled()

    fireEvent.change(inputSaldo, { target: { value: '15000000' } })
    fireEvent.click(
      screen.getByRole('button', { name: 'Simpan perubahan pos' }),
    )

    await waitFor(() => {
      expect(simpanPos).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, saldoAwal: 15_000_000 }),
      )
    })
  })

  it('menampilkan alert galat server saat gagal menyimpan pos', async () => {
    simpanPos.mockResolvedValue({
      ok: false,
      error: 'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan',
    })
    renderPengaturan()

    fireEvent.change(screen.getByLabelText('Nama pos'), {
      target: { value: 'Kas Cadangan' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tambah pos' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan',
    )
    await waitFor(() => expect(document.activeElement).toBe(alert))
  })

  it('menambah kategori baru dan toggle aktif kategori', async () => {
    simpanKategori.mockResolvedValue({
      ok: true,
      kategori: {
        id: 12,
        nama: 'Santunan Yatim',
        jenis: 'keluar',
        kode: null,
        aktif: true,
        dibuatPada: new Date('2026-12-16T00:00:00Z'),
      },
    })
    renderPengaturan()

    fireEvent.change(screen.getByLabelText('Nama kategori'), {
      target: { value: 'Santunan Yatim' },
    })
    fireEvent.change(screen.getByLabelText('Jenis kategori'), {
      target: { value: 'keluar' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Tambah kategori' }))

    await waitFor(() => {
      expect(simpanKategori).toHaveBeenCalledWith({
        id: undefined,
        nama: 'Santunan Yatim',
        jenis: 'keluar',
        aktif: true,
      })
    })

    const tombolToggle = screen.getAllByRole('button', {
      name: 'Nonaktifkan',
    })[0]
    await act(async () => {
      fireEvent.click(tombolToggle)
    })
    expect(simpanKategori).toHaveBeenCalledWith({
      id: 10,
      nama: 'Infaq Jumat',
      jenis: 'masuk',
      aktif: false,
    })
  })
})
