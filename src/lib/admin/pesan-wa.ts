import { formatRupiah } from '#/lib/kas/format'
import { formatKgDariGram } from '#/lib/ziswaf/skema'
import { LABEL_WAKTU_HARIAN, NAMA_HARI, type WaktuHarian } from '#/lib/dkm/skema'

function bilahProgresTeks(persenBar: number): string {
  const penuh = Math.round(Math.min(100, Math.max(0, persenBar)) / 10)
  return '▓'.repeat(penuh) + '░'.repeat(10 - penuh)
}

export function formatPesanWaDonasi(input: {
  judul: string
  deskripsi?: string | null
  terkumpulRp: number
  targetRp: number
  persenAktual: number
  persenBar: number
  targetTanggal?: string | null
}): string {
  const sisa = Math.max(0, input.targetRp - input.terkumpulRp)
  const baris = [
    `*UPDATE PROGRAM DONASI*`,
    `*${input.judul}*`,
    ...(input.deskripsi ? [input.deskripsi] : []),
    '',
    `Progres: ${bilahProgresTeks(input.persenBar)} *${input.persenAktual}%*`,
    `Terkumpul: *${formatRupiah(input.terkumpulRp)}*`,
    `Target: ${formatRupiah(input.targetRp)}`,
    sisa > 0
      ? `Sisa kebutuhan: ${formatRupiah(sisa)}`
      : `Alhamdulillah, target dana telah tercapai!`,
    ...(input.targetTanggal ? [`Target selesai: ${input.targetTanggal}`] : []),
    '',
    `Jazakumullahu khairan katsiran atas infak dan dukungan jamaah.`,
  ]
  return baris.join('\n')
}

/**
 * Format rekap agregat Zakat siap tempel ke WA (ZERO PII: tanpa nama muzakki/mustahik).
 */
export function formatPesanWaZakat(input: {
  periodeNama: string
  totalJiwa: number
  totalBerasGram: number
  totalUangRp: number
  tersalurkanBerasGram: number
  tersalurkanUangRp: number
  jumlahMustahik: number
}): string {
  return [
    `*REKAP PENERIMAAN & PENYALURAN ZAKAT*`,
    `*${input.periodeNama}*`,
    '',
    `Total Muzakki: *${input.totalJiwa} jiwa*`,
    `Beras Terkumpul: *${formatKgDariGram(input.totalBerasGram)}*`,
    `Uang Terkumpul: *${formatRupiah(input.totalUangRp)}*`,
    '',
    `Tersalurkan: *${input.jumlahMustahik} mustahik* (${formatKgDariGram(input.tersalurkanBerasGram)} · ${formatRupiah(input.tersalurkanUangRp)})`,
    '',
    `Semoga Allah menerima ibadah zakat dan memberkahi harta kita semua.`,
  ].join('\n')
}

/**
 * Format rekap agregat Kurban siap tempel ke WA (ZERO PII: tanpa nama shohibul qurban).
 */
export function formatPesanWaKurban(input: {
  periodeNama: string
  jumlahSapiKerbau: number
  jumlahKambingDomba: number
  slotTersedia: number
  totalPaketDistribusi: number
}): string {
  return [
    `*UPDATE PANITIA KURBAN*`,
    `*${input.periodeNama}*`,
    '',
    `Sapi / Kerbau: *${input.jumlahSapiKerbau} ekor*`,
    `Kambing / Domba: *${input.jumlahKambingDomba} ekor*`,
    `Sisa Slot Patungan: *${input.slotTersedia > 0 ? `${input.slotTersedia} slot tersedia` : 'Sudah terpenuhi'}*`,
    `Rencana Distribusi: *${input.totalPaketDistribusi} paket daging*`,
    '',
    `Bagi jamaah yang ingin berpartisipasi, silakan menghubungi panitia kurban masjid.`,
  ].join('\n')
}

export function formatPesanWaPetugasHarian(input: {
  hari: number
  slots: Array<{
    waktu: WaktuHarian
    imam: string | null
    muadzin: string | null
  }>
}): string {
  const namaHari = NAMA_HARI[input.hari] ?? 'Harian'
  const rincian = input.slots.map(
    (s) =>
      `• *${LABEL_WAKTU_HARIAN[s.waktu]}*: Imam ${s.imam || '—'} | Muadzin ${s.muadzin || '—'}`,
  )
  return [
    `*JADWAL IMAM & MUADZIN — HARI ${namaHari.toUpperCase()}*`,
    '',
    ...rincian,
    '',
    `Mohon konfirmasi kepada takmir bila berhalangan hadir.`,
  ].join('\n')
}

export function formatPesanWaPengingatInventaris(input: {
  pinjamanTerlambat: Array<{
    barangNama: string
    peminjamNama: string
    jatuhTempoKembali: string | null
  }>
  servisJatuhTempo: Array<{
    barangNama: string
    judul: string
    jadwalBerikutnya: string | null
  }>
}): string {
  const baris = [`*PENGINGAT INVENTARIS & ASET MASJID (INTERNAL DKM)*`, '']
  if (input.pinjamanTerlambat.length > 0) {
    baris.push(`*Peminjaman Lewat Jatuh Tempo (${input.pinjamanTerlambat.length}):*`)
    for (const p of input.pinjamanTerlambat) {
      baris.push(
        `• ${p.barangNama} — ${p.peminjamNama}${p.jatuhTempoKembali ? ` (target ${p.jatuhTempoKembali})` : ''}`,
      )
    }
    baris.push('')
  }
  if (input.servisJatuhTempo.length > 0) {
    baris.push(`*Jadwal Perawatan Mendatang/Jatuh Tempo (${input.servisJatuhTempo.length}):*`)
    for (const r of input.servisJatuhTempo) {
      baris.push(
        `• ${r.barangNama} — ${r.judul}${r.jadwalBerikutnya ? ` (${r.jadwalBerikutnya})` : ''}`,
      )
    }
  }
  return baris.join('\n').trim()
}

export function formatPesanWaAcara(input: {
  judul: string
  deskripsi?: string | null
  tanggal: string
  waktuTeks: string
  lokasi: string
  kuota: number | null
  terdaftar: number
  tautanDaftar?: string
}): string {
  const sisa =
    input.kuota !== null ? Math.max(0, input.kuota - input.terdaftar) : null
  return [
    `*UNDANGAN & PENDAFTARAN KEGIATAN MASJID*`,
    `*${input.judul}*`,
    ...(input.deskripsi ? [input.deskripsi] : []),
    '',
    `Tanggal: *${input.tanggal}*`,
    `Waktu: ${input.waktuTeks}`,
    `Lokasi: ${input.lokasi}`,
    sisa !== null
      ? `Sisa Kuota: *${sisa > 0 ? `${sisa} jamaah` : 'Penuh'}*`
      : `Terbuka untuk umum`,
    ...(input.tautanDaftar ? ['', `Daftar di sini: ${input.tautanDaftar}`] : []),
  ].join('\n')
}
