import { formatBulanPanjang, formatRupiah } from '#/lib/kas/format'

export function buatTautanWa(pesan: string): string {
  return `https://wa.me/?text=${encodeURIComponent(pesan)}`
}

export function formatWaLaporanKas(input: {
  namaMasjid: string
  bulan: string
  saldoAwal: number
  masuk: number
  keluar: number
  saldoAkhir: number
  perPos: Array<{ nama: string; saldoAkhir: number }>
  tautanPublik?: string
}): string {
  const baris: string[] = [
    `*LAPORAN KAS ${input.namaMasjid.toUpperCase()}*`,
    `Periode: ${formatBulanPanjang(input.bulan)}`,
    '',
    `• Saldo Awal: ${formatRupiah(input.saldoAwal)}`,
    `• Total Masuk: +${formatRupiah(input.masuk)}`,
    `• Total Keluar: -${formatRupiah(input.keluar)}`,
    `• *Saldo Akhir: ${formatRupiah(input.saldoAkhir)}*`,
  ]

  if (input.perPos.length > 0) {
    baris.push('', '*Rincian Saldo per Pos:*')
    for (const p of input.perPos) {
      baris.push(`- ${p.nama}: ${formatRupiah(p.saldoAkhir)}`)
    }
  }

  if (input.tautanPublik) {
    baris.push('', `Laporan lengkap: ${input.tautanPublik}`)
  }

  baris.push(
    '',
    '_Jazakumullahu khairan katsiran atas infaq dan amanah jamaah._',
  )
  return baris.join('\n')
}

export function formatWaPetugasJumat(input: {
  namaMasjid: string
  tanggalLabel: string
  khatib: string
  imam: string
  muadzin?: string | null
  tema?: string | null
}): string {
  const baris: string[] = [
    `*JADWAL PETUGAS SHALAT JUMAT*`,
    `*${input.namaMasjid}*`,
    `Tanggal: ${input.tanggalLabel}`,
    '',
    `• Khatib: ${input.khatib}`,
    `• Imam: ${input.imam}`,
  ]
  if (input.muadzin?.trim()) {
    baris.push(`• Muadzin: ${input.muadzin.trim()}`)
  }
  if (input.tema?.trim()) {
    baris.push(`• Tema Khutbah: _"${input.tema.trim()}"_`)
  }
  baris.push(
    '',
    'Mari hadir lebih awal dan luruskan shaf. _Barakallahu fiikum._',
  )
  return baris.join('\n')
}

export function formatWaAgenda(input: {
  namaMasjid: string
  daftar: Array<{
    judul: string
    waktuLabel: string
    pemateri?: string | null
    tempat?: string | null
  }>
}): string {
  const baris: string[] = [
    `*AGENDA & KAJIAN ${input.namaMasjid.toUpperCase()}*`,
    '',
  ]
  if (input.daftar.length === 0) {
    baris.push('Belum ada agenda mendatang yang terjadwal.')
  } else {
    input.daftar.forEach((item, idx) => {
      baris.push(`${idx + 1}. *${item.judul}*`)
      baris.push(`   Waktu: ${item.waktuLabel}`)
      if (item.pemateri?.trim()) {
        baris.push(`   Pemateri: ${item.pemateri.trim()}`)
      }
      if (item.tempat?.trim()) {
        baris.push(`   Tempat: ${item.tempat.trim()}`)
      }
    })
  }
  baris.push(
    '',
    'Ajak keluarga & kerabat menghadiri majelis ilmu. _Barakallahu fiikum._',
  )
  return baris.join('\n')
}

export function formatWaProgramDonasi(input: {
  namaMasjid: string
  daftar: Array<{
    judul: string
    terkumpul: number
    target: number
    persen: number
  }>
}): string {
  const baris: string[] = [
    `*PROGRES PROGRAM DONASI ${input.namaMasjid.toUpperCase()}*`,
    '',
  ]
  if (input.daftar.length === 0) {
    baris.push('Belum ada program donasi aktif saat ini.')
  } else {
    input.daftar.forEach((p, idx) => {
      baris.push(`${idx + 1}. *${p.judul}* (${Math.round(p.persen)}%)`)
      baris.push(
        `   Terkumpul: ${formatRupiah(p.terkumpul)} / ${formatRupiah(p.target)}`,
      )
    })
  }
  baris.push(
    '',
    '_Semoga setiap harta yang diinfaqkan menjadi amal jariyah yang mengalir pahalanya._',
  )
  return baris.join('\n')
}

export function formatWaPengingatInventaris(input: {
  namaMasjid: string
  peminjamanAktif: Array<{
    barangNama: string
    peminjamNama: string
    jumlah: number
    satuan: string
    tenggatTanggal: string
    terlambat: boolean
  }>
}): string {
  const baris: string[] = [
    `*KOORDINASI INTERNAL TAKMIR · PEMINJAMAN INVENTARIS*`,
    `*${input.namaMasjid}*`,
    '',
  ]
  if (input.peminjamanAktif.length === 0) {
    baris.push('Tidak ada peminjaman inventaris yang sedang aktif.')
  } else {
    input.peminjamanAktif.forEach((p, idx) => {
      const tanda = p.terlambat ? ' [LEWAT TENGGAT]' : ''
      baris.push(
        `${idx + 1}. *${p.barangNama}* (${p.jumlah} ${p.satuan})${tanda}`,
      )
      baris.push(
        `   Peminjam: ${p.peminjamNama} · Tenggat: ${p.tenggatTanggal}`,
      )
    })
  }
  baris.push('', '_Pesan internal pengurus DKM (jangan disebar ke grup umum)._')
  return baris.join('\n')
}
