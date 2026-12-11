import { tambahHari, tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'

export type JenisTransaksi = 'masuk' | 'keluar' | 'pindah'
export type PosHitung = {
  id: number
  nama: string
  saldoAwal: number
  saldoAwalTanggal: string | null
  aktif: boolean
  urutan: number
}
export type KategoriHitung = {
  id: number
  nama: string
  jenis: 'masuk' | 'keluar'
  kode: string | null
}
export type TransaksiHitung = {
  id: string
  tanggal: string
  jenis: JenisTransaksi
  jumlah: number
  posId: number
  posTujuanId: number | null
  kategoriId: number | null
  dibatalkan: boolean
}

export function bulanDari(tanggal: string): string {
  return tanggal.slice(0, 7)
}

export function awalBulan(bulan: string): string {
  return `${bulan}-01`
}

export function akhirBulan(bulan: string): string {
  const [y, m] = bulan.split('-').map(Number)
  const hari = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return `${bulan}-${String(hari).padStart(2, '0')}`
}

/** Kunci bulan YYYY-MM; tahun diisi nol di depan agar urutan teks = urutan waktu. */
function kunciBulan(y: number, m: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`
}

export function daftarBulan(dari: string, sampai: string): string[] {
  const [y0, m0] = dari.split('-').map(Number)
  const [y1, m1] = sampai.split('-').map(Number)
  const hasil: string[] = []
  for (let i = y0 * 12 + (m0 - 1); i <= y1 * 12 + (m1 - 1); i++) {
    hasil.push(kunciBulan(Math.floor(i / 12), (i % 12) + 1))
  }
  return hasil
}

/** Efek bertanda pada saldo satu pos; transaksi yang dibatalkan = 0. */
export function efekPada(t: TransaksiHitung, posId: number): number {
  if (t.dibatalkan) return 0
  if (t.jenis === 'masuk') return t.posId === posId ? t.jumlah : 0
  if (t.jenis === 'keluar') return t.posId === posId ? -t.jumlah : 0
  if (t.posId === posId) return -t.jumlah
  if (t.posTujuanId === posId) return t.jumlah
  return 0
}

export function saldoPos(
  pos: PosHitung,
  transaksi: TransaksiHitung[],
  sampai?: string,
): number {
  let saldo = pos.saldoAwal
  for (const t of transaksi) {
    if (sampai !== undefined && t.tanggal > sampai) continue
    saldo += efekPada(t, pos.id)
  }
  return saldo
}

export function saldoSemuaPos(
  pos: PosHitung[],
  transaksi: TransaksiHitung[],
  sampai?: string,
): number {
  return pos.reduce((jumlah, p) => jumlah + saldoPos(p, transaksi, sampai), 0)
}

export type BarisPos = {
  posId: number
  nama: string
  saldoAwal: number
  masuk: number
  keluar: number
  pindahMasuk: number
  pindahKeluar: number
  saldoAkhir: number
}
export type RingkasanBulan = {
  bulan: string
  pos: BarisPos[]
  total: {
    saldoAwal: number
    masuk: number
    keluar: number
    saldoAkhir: number
  }
}

export function ringkasanBulan(
  pos: PosHitung[],
  transaksi: TransaksiHitung[],
  bulan: string,
): RingkasanBulan {
  const awal = awalBulan(bulan)
  const akhir = akhirBulan(bulan)
  const sebelum = transaksi.filter((t) => t.tanggal < awal)
  const dalam = transaksi.filter(
    (t) => !t.dibatalkan && t.tanggal >= awal && t.tanggal <= akhir,
  )

  const baris: BarisPos[] = []
  for (const p of [...pos].sort((a, b) => a.urutan - b.urutan || a.id - b.id)) {
    if (p.saldoAwalTanggal !== null && p.saldoAwalTanggal > akhir) continue
    const saldoAwal = saldoPos(p, sebelum)
    let masuk = 0
    let keluar = 0
    let pindahMasuk = 0
    let pindahKeluar = 0
    for (const t of dalam) {
      if (t.jenis === 'masuk' && t.posId === p.id) masuk += t.jumlah
      else if (t.jenis === 'keluar' && t.posId === p.id) keluar += t.jumlah
      else if (t.jenis === 'pindah') {
        if (t.posId === p.id) pindahKeluar += t.jumlah
        if (t.posTujuanId === p.id) pindahMasuk += t.jumlah
      }
    }
    const saldoAkhir = saldoAwal + masuk - keluar + pindahMasuk - pindahKeluar
    const aktivitas = masuk + keluar + pindahMasuk + pindahKeluar !== 0
    if (!(p.aktif || saldoAwal !== 0 || aktivitas || saldoAkhir !== 0)) continue
    baris.push({
      posId: p.id,
      nama: p.nama,
      saldoAwal,
      masuk,
      keluar,
      pindahMasuk,
      pindahKeluar,
      saldoAkhir,
    })
  }

  const total = baris.reduce(
    (a, b) => ({
      saldoAwal: a.saldoAwal + b.saldoAwal,
      masuk: a.masuk + b.masuk,
      keluar: a.keluar + b.keluar,
      saldoAkhir: a.saldoAkhir + b.saldoAkhir,
    }),
    { saldoAwal: 0, masuk: 0, keluar: 0, saldoAkhir: 0 },
  )
  return { bulan, pos: baris, total }
}

export type BarisKategori = { kategoriId: number; nama: string; jumlah: number }
export type LaporanPos = {
  posId: number
  nama: string
  masuk: BarisKategori[]
  keluar: BarisKategori[]
}

export function laporanKategori(
  pos: PosHitung[],
  kategori: KategoriHitung[],
  transaksi: TransaksiHitung[],
  bulan: string,
): LaporanPos[] {
  const awal = awalBulan(bulan)
  const akhir = akhirBulan(bulan)
  const dalam = transaksi.filter(
    (t) =>
      !t.dibatalkan &&
      t.jenis !== 'pindah' &&
      t.tanggal >= awal &&
      t.tanggal <= akhir,
  )
  const hasil: LaporanPos[] = []
  for (const p of [...pos].sort((a, b) => a.urutan - b.urutan || a.id - b.id)) {
    const baris = (jenis: 'masuk' | 'keluar'): BarisKategori[] =>
      kategori
        .filter((k) => k.jenis === jenis)
        .map((k) => ({
          kategoriId: k.id,
          nama: k.nama,
          jumlah: dalam
            .filter(
              (t) =>
                t.jenis === jenis && t.posId === p.id && t.kategoriId === k.id,
            )
            .reduce((n, t) => n + t.jumlah, 0),
        }))
        .filter((b) => b.jumlah !== 0)
    const masuk = baris('masuk')
    const keluar = baris('keluar')
    if (masuk.length === 0 && keluar.length === 0) continue
    hasil.push({ posId: p.id, nama: p.nama, masuk, keluar })
  }
  return hasil
}

/** Jumat terakhir pada atau sebelum `hariIni` (hari ini bila Jumat). */
export function jumatTerakhir(hariIni: string): string {
  const hari = new Date(`${hariIni}T12:00:00Z`).getUTCDay()
  return tambahHari(hariIni, -((hari - 5 + 7) % 7))
}

export function infaqJumat(
  kategori: KategoriHitung[],
  transaksi: TransaksiHitung[],
  hariIni: string,
): { tanggal: string; jumlah: number } {
  const tanggal = jumatTerakhir(hariIni)
  const infaq = kategori.find((k) => k.kode === 'infaq-jumat')
  if (!infaq) return { tanggal, jumlah: 0 }
  const jumlah = transaksi
    .filter(
      (t) =>
        !t.dibatalkan &&
        t.jenis === 'masuk' &&
        t.kategoriId === infaq.id &&
        t.tanggal === tanggal,
    )
    .reduce((n, t) => n + t.jumlah, 0)
  return { tanggal, jumlah }
}

export type PeristiwaKas = { sampaiTanggal: string | null; waktu: Date }

export function diperbaruiPada(
  bulan: string,
  peristiwa: PeristiwaKas[],
  zona: ZonaWaktu,
): string | null {
  const akhir = akhirBulan(bulan)
  let terbaru: string | null = null
  for (const p of peristiwa) {
    if (p.sampaiTanggal !== null && p.sampaiTanggal > akhir) continue
    const hari = tanggalDiZona(p.waktu.getTime(), zona)
    if (hari <= akhir) continue
    if (terbaru === null || hari > terbaru) terbaru = hari
  }
  return terbaru
}

export function dicatatTerlambat(
  tanggal: string,
  dibuatPada: Date,
  zona: ZonaWaktu,
): boolean {
  return (
    bulanDari(tanggal) < bulanDari(tanggalDiZona(dibuatPada.getTime(), zona))
  )
}
