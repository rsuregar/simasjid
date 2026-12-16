import { describe, expect, it } from 'vitest'
import {
  formatRibuan,
  formatRupiah,
  jumlahMelebihiBatas,
  parseJumlah,
} from '#/lib/kas/format'

describe('format kas', () => {
  it('formatRupiah', () => {
    expect(formatRupiah(1500000)).toBe('Rp 1.500.000')
    expect(formatRupiah(0)).toBe('Rp 0')
    expect(formatRupiah(-500)).toBe('-Rp 500')
  })
  it('formatRibuan', () => {
    expect(formatRibuan('')).toBe('')
    expect(formatRibuan('0012')).toBe('12')
    expect(formatRibuan('1500000')).toBe('1.500.000')
    expect(formatRibuan('Rp 2a5')).toBe('25')
  })
  it('parseJumlah', () => {
    expect(parseJumlah('1.500.000')).toBe(1500000)
    expect(parseJumlah('')).toBeNull()
    expect(parseJumlah('abc')).toBeNull()
    expect(parseJumlah('9.999.999.999.999')).toBe(9_999_999_999_999)
    expect(parseJumlah('10.000.000.000.000')).toBeNull()
  })
  it('tempelan mutasi bank "1.500.000,00" diterima sebagai bilangan bulat', () => {
    expect(formatRibuan('1.500.000,00')).toBe('1.500.000,00')
    expect(parseJumlah('1.500.000,00')).toBe(1500000)
    expect(parseJumlah('1.500.000,')).toBe(1500000)
  })
  it('pecahan bukan nol tampil apa adanya dan ditolak, bukan menjadi 100 kali lipat', () => {
    // diketik satu per satu seperti pada input terkendali
    let v = ''
    for (const ch of '1500,50') v = formatRibuan(v + ch)
    expect(v).toBe('1.500,50')
    expect(parseJumlah(v)).toBeNull()
    expect(parseJumlah('Rp 2.500,75')).toBeNull()
    expect(parseJumlah(',50')).toBeNull()
  })
  it('format Inggris ditolak, bukan dibaca keliru', () => {
    expect(parseJumlah('1,500,000.00')).toBeNull()
    expect(parseJumlah('1,5')).toBeNull()
  })
})

describe('jumlahMelebihiBatas', () => {
  it('benar hanya untuk angka bulat yang valid tetapi di atas batas', () => {
    expect(jumlahMelebihiBatas('10.000.000.000.000')).toBe(true)
    expect(jumlahMelebihiBatas('99.999.999.999.999')).toBe(true)
    expect(jumlahMelebihiBatas('10.000.000.000.000,00')).toBe(true)
    expect(jumlahMelebihiBatas('9'.repeat(400))).toBe(true)
  })

  it('salah di batas, di bawahnya, untuk pecahan bukan nol, dan untuk teks bukan angka', () => {
    expect(jumlahMelebihiBatas('9.999.999.999.999')).toBe(false)
    expect(jumlahMelebihiBatas('1.500.000')).toBe(false)
    expect(jumlahMelebihiBatas('10.000.000.000.000,50')).toBe(false)
    expect(jumlahMelebihiBatas('abc')).toBe(false)
    expect(jumlahMelebihiBatas(',50')).toBe(false)
    expect(jumlahMelebihiBatas('')).toBe(false)
  })

  it('selaras dengan parseJumlah: di atas batas berarti tidak terbaca', () => {
    expect(parseJumlah('10.000.000.000.000')).toBeNull()
    expect(jumlahMelebihiBatas('10.000.000.000.000')).toBe(true)
  })
})
