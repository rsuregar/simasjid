import { tambahHari } from './zona'

const BULAN_HIJRIAH = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Syaban',
  'Ramadan',
  'Syawal',
  'Zulkaidah',
  'Zulhijah',
]

const BULAN_MASEHI = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

const pemformat = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function hijriah(tanggal: string, koreksi: number) {
  // Tengah hari UTC + timeZone UTC: zona host tidak menggeser tanggal.
  const ms = Date.parse(`${tambahHari(tanggal, koreksi)}T12:00:00Z`)
  const bagian = pemformat.formatToParts(ms)
  const ambil = (tipe: string) =>
    Number(bagian.find((b) => b.type === tipe)?.value)
  return { hari: ambil('day'), bulan: ambil('month'), tahun: ambil('year') }
}

export function bulanHijriah(tanggal: string, koreksi: number): number {
  return hijriah(tanggal, koreksi).bulan
}

export function formatHijriah(tanggal: string, koreksi: number): string {
  const { hari, bulan, tahun } = hijriah(tanggal, koreksi)
  return `${hari} ${BULAN_HIJRIAH[bulan - 1]} ${tahun} H`
}

export function formatTanggalPanjang(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  const hari = HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${hari}, ${d} ${BULAN_MASEHI[m - 1]} ${y}`
}
