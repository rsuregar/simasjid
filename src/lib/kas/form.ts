import { parseJumlah } from './format'
import { SkemaCatatTransaksi } from './skema'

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

export function periksaTransaksi(i: IsianTransaksi): {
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
        ? 'Jumlah harus berupa angka bulat'
        : isu.message
  }
  const ringkasan = Object.keys(kolom)
    .sort((a, b) => URUTAN_KOLOM.indexOf(a) - URUTAN_KOLOM.indexOf(b))
    .map((id) => ({ id, pesan: kolom[id] }))
  return { kolom, ringkasan }
}
