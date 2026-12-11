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

// Browser TV lama bisa tidak punya kalender umalqura; Intl lalu diam-diam
// memakai Gregorian. Lebih baik baris Hijriah disembunyikan daripada salah.
const kalenderDidukung =
  pemformat.resolvedOptions().calendar === 'islamic-umalqura'

export function bagianHijriah(tanggal: string, koreksi: number) {
  if (!kalenderDidukung) return null
  // Tengah hari UTC + timeZone UTC: zona host tidak menggeser tanggal.
  const ms = Date.parse(`${tambahHari(tanggal, koreksi)}T12:00:00Z`)
  const bagian = pemformat.formatToParts(ms)
  const ambil = (tipe: string) =>
    Number(bagian.find((b) => b.type === tipe)?.value)
  const hasil = {
    hari: ambil('day'),
    bulan: ambil('month'),
    tahun: ambil('year'),
  }
  if (Number.isNaN(hasil.hari + hasil.bulan + hasil.tahun)) return null
  return hasil
}

/** 1–12, atau 0 bila kalender Hijriah tidak tersedia di peramban ini. */
export function bulanHijriah(tanggal: string, koreksi: number): number {
  return bagianHijriah(tanggal, koreksi)?.bulan ?? 0
}

/** `''` bila kalender Hijriah tidak tersedia; UI lalu menyembunyikan barisnya. */
export function formatHijriah(tanggal: string, koreksi: number): string {
  const h = bagianHijriah(tanggal, koreksi)
  if (!h) return ''
  return `${h.hari} ${BULAN_HIJRIAH[h.bulan - 1]} ${h.tahun} H`
}

export function formatTanggalPanjang(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  const hari = HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${hari}, ${d} ${BULAN_MASEHI[m - 1]} ${y}`
}
