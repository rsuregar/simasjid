import { jumlahMelebihiBatas, parseJumlah } from './format'
import { PESAN_TANGGAL_MASA_DEPAN, SkemaCatatTransaksi } from './skema'

export type JenisForm = 'masuk' | 'keluar' | 'pindah'

export type IsianTransaksi = {
  id: string
  jenis: JenisForm
  tanggal: string
  /** Teks seperti diketik, mis. `1.500.000`. */
  jumlah: string
  /** '' atau string angka. */
  posId: string
  posTujuanId: string
  kategoriId: string
  keterangan: string
}

export const LABEL_JENIS: Record<JenisForm, string> = {
  masuk: 'Masuk',
  keluar: 'Keluar',
  pindah: 'Pindah pos',
}

export type GalatRingkasan = { id: string; pesan: string }

/**
 * Tampil bila server menjawab bahwa id ini sudah dipakai dengan isian lain:
 * percobaan pertama ternyata sampai, lalu pengguna mengubah isiannya.
 */
export const PESAN_TRANSAKSI_SUDAH_TERCATAT =
  'Transaksi sebelumnya sudah tercatat dengan isian yang berbeda. Periksa daftar transaksi, batalkan yang keliru, lalu catat ulang.'

/**
 * Id transaksi adalah kunci idempotensi. `crypto.randomUUID` hanya ada di
 * konteks aman (HTTPS atau localhost); instalasi sendiri yang dibuka lewat HTTP
 * di jaringan lokal tidak memilikinya, sedangkan `getRandomValues` selalu ada.
 */
export function buatIdTransaksi(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40 // versi 4
  b[8] = (b[8] & 0x3f) | 0x80 // varian RFC 4122
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const ID_KOLOM: Record<string, string> = {
  jenis: 'kas-jenis',
  tanggal: 'kas-tanggal',
  jumlah: 'kas-jumlah',
  posId: 'kas-pos',
  posTujuanId: 'kas-pos-tujuan',
  kategoriId: 'kas-kategori',
  keterangan: 'kas-keterangan',
}

/** Urutan kolom di layar; ringkasan galat mengikutinya. */
const URUTAN_KOLOM = [
  'kas-jenis',
  'kas-pos',
  'kas-pos-tujuan',
  'kas-kategori',
  'kas-tanggal',
  'kas-jumlah',
  'kas-keterangan',
  'form-kas',
]

export function idKolomTransaksi(path: PropertyKey[]): string {
  const k = path[0]
  return (typeof k === 'string' && ID_KOLOM[k]) || 'form-kas'
}

function angkaAtauNull(teks: string): number | null {
  const t = teks.trim()
  return t === '' ? null : Number(t)
}

export function bangunPayload(i: IsianTransaksi) {
  const pindah = i.jenis === 'pindah'
  return {
    id: i.id,
    jenis: i.jenis,
    tanggal: i.tanggal,
    jumlah: parseJumlah(i.jumlah) ?? undefined,
    posId: angkaAtauNull(i.posId) ?? undefined,
    posTujuanId: pindah ? angkaAtauNull(i.posTujuanId) : null,
    kategoriId: pindah ? null : angkaAtauNull(i.kategoriId),
    keterangan: i.keterangan.trim() === '' ? null : i.keterangan,
  }
}

/**
 * Zod melewati `superRefine` bila ada isian yang bertipe salah (mis. jumlah
 * kosong), sehingga galat kategori atau pos tujuan baru muncul setelah jumlah
 * diperbaiki. Pemeriksaan kedua dengan isian pengganti yang valid melaporkan
 * semuanya sekaligus.
 */
function semuaIsu(i: IsianTransaksi) {
  const payload = bangunPayload(i)
  const isu = [...(SkemaCatatTransaksi.safeParse(payload).error?.issues ?? [])]
  if (payload.jumlah === undefined || payload.posId === undefined) {
    const pengganti = {
      ...payload,
      jumlah: payload.jumlah ?? 1,
      posId: payload.posId ?? 1_000_000_000,
    }
    isu.push(...(SkemaCatatTransaksi.safeParse(pengganti).error?.issues ?? []))
  }
  return isu
}

/**
 * `hariIni` (YYYY-MM-DD di zona masjid) menambahkan pemeriksaan tanggal masa
 * depan yang sama dengan domain, supaya pesannya tertaut ke kolom tanggal.
 */
export function periksaTransaksi(
  i: IsianTransaksi,
  hariIni?: string,
): {
  kolom: Record<string, string>
  ringkasan: GalatRingkasan[]
} {
  const jumlahTakTerbaca =
    i.jumlah.trim() !== '' && parseJumlah(i.jumlah) === null
  const kolom: Record<string, string> = {}
  for (const isu of semuaIsu(i)) {
    const id = idKolomTransaksi(isu.path)
    if (kolom[id]) continue
    kolom[id] =
      id === 'kas-jumlah' && jumlahTakTerbaca
        ? jumlahMelebihiBatas(i.jumlah)
          ? 'Jumlah terlalu besar'
          : 'Jumlah harus berupa angka bulat'
        : isu.message
  }
  if (i.tanggal.trim() === '') {
    kolom['kas-tanggal'] = 'Tanggal wajib diisi'
  } else if (
    hariIni !== undefined &&
    kolom['kas-tanggal'] === undefined &&
    i.tanggal > hariIni
  ) {
    kolom['kas-tanggal'] = PESAN_TANGGAL_MASA_DEPAN
  }
  const ringkasan = Object.keys(kolom)
    .sort((a, b) => URUTAN_KOLOM.indexOf(a) - URUTAN_KOLOM.indexOf(b))
    .map((id) => ({ id, pesan: kolom[id] }))
  return { kolom, ringkasan }
}
