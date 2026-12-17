import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RamadanKartu } from '../../../src/app/admin/jadwal/RamadanKartu'
import type { DataKartuRamadan } from '#/lib/jadwal/ramadan-kartu'

function jadwal(tanggal: string, sumber: 'kemenag' | 'hitung') {
  return {
    tanggal,
    imsak: '04:30',
    subuh: '04:40',
    terbit: '05:55',
    dhuha: '06:20',
    dzuhur: '12:05',
    ashar: '15:20',
    maghrib: '18:10',
    isya: '19:20',
    sumber,
  }
}

function data(sebagian: Partial<DataKartuRamadan> = {}): DataKartuRamadan {
  return {
    perkiraan: true,
    selisihHari: 0,
    mulaiAsli: '2027-02-08',
    mulai: '2027-02-08',
    selesai: '2027-03-09',
    hariLagi: 3,
    hariKe: null,
    imsakiyah: [
      { hariKe: 1, jadwal: jadwal('2027-02-08', 'kemenag') },
      { hariKe: 2, jadwal: jadwal('2027-02-09', 'kemenag') },
    ],
    ...sebagian,
  }
}

describe('RamadanKartu', () => {
  it('perkiraan: lencana Perkiraan, catatan, dan hari lagi', () => {
    render(<RamadanKartu data={data()} />)
    expect(
      screen.getByText('Perkiraan', { selector: '[data-slot=badge]' }),
    ).toBeTruthy()
    expect(screen.getByText(/masih perkiraan sampai sidang isbat/)).toBeTruthy()
    expect(screen.getByText('3 hari lagi')).toBeTruthy()
    expect(
      screen.queryByText(/hari$/, { selector: 'span.rounded-full' }),
    ).toBeNull()
  })

  it('ditetapkan: lencana Ditetapkan tanpa catatan perkiraan', () => {
    render(<RamadanKartu data={data({ perkiraan: false })} />)
    expect(screen.getByText('Ditetapkan')).toBeTruthy()
    expect(screen.queryByText(/masih perkiraan/)).toBeNull()
  })

  it('selisih ≠ 0: tanda +1 hari dan tanggal asli berbeda dari yang dipakai', () => {
    render(
      <RamadanKartu
        data={data({
          selisihHari: 1,
          mulai: '2027-02-09',
          selesai: '2027-03-10',
        })}
      />,
    )
    expect(screen.getByText('+1 hari')).toBeTruthy()
  })

  it('sedang berjalan: Hari ke-n Ramadan', () => {
    render(<RamadanKartu data={data({ hariLagi: null, hariKe: 2 })} />)
    expect(screen.getByText('Hari ke-2 Ramadan')).toBeTruthy()
  })

  it('tabel imsakiyah dan catatan kaki bila ada baris hitung', () => {
    const d = data()
    d.imsakiyah[1].jadwal = jadwal('2027-02-09', 'hitung')
    render(<RamadanKartu data={d} />)
    const tabel = screen.getByRole('table', { hidden: true })
    expect(within(tabel).getAllByRole('row', { hidden: true })).toHaveLength(3)
    expect(
      screen.getByText(/Dihitung lokal; diganti jadwal Kemenag/),
    ).toBeTruthy()
  })

  it('tanpa baris hitung: tidak ada catatan kaki', () => {
    render(<RamadanKartu data={data()} />)
    expect(screen.queryByText(/Dihitung lokal/)).toBeNull()
  })

  it('keadaan kosong: pesan dan tanpa tabel', () => {
    render(<RamadanKartu data={null} />)
    expect(
      screen.getByText(/Data Ramadan dari eQuran belum tersedia/),
    ).toBeTruthy()
    expect(screen.queryByRole('table', { hidden: true })).toBeNull()
  })
})
