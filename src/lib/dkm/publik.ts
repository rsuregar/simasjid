import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  pengurusDkm,
  petugasHarianKhusus,
  petugasHarianPola,
} from '#/lib/db/schema'
import { WAKTU_HARIAN, type WaktuHarian } from './skema'

export type SlotPetugasHarian = {
  waktu: WaktuHarian
  imam: string | null
  muadzin: string | null
  khusus: boolean
}

export type TvPetugasHarian = {
  tanggal: string
  hari: number
  slots: SlotPetugasHarian[]
}

export type PengurusDkmPublik = {
  id: number
  nama: string
  jabatan: string
  bidang: string | null
  periode: string | null
  fotoUrl: string | null
}

/** Hitung hari (0=Ahad..6=Sabtu) dari string YYYY-MM-DD secara deterministik. */
export function hariDariTanggalIso(tanggal: string): number {
  const [y, m, d] = tanggal.split('-').map(Number)
  if (!y || !m || !d) return 0
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/**
 * Resolusi jadwal Imam & Muadzin untuk satu tanggal tertentu:
 * pola mingguan (hari 0..6) ditimpa per-slot oleh `petugas_harian_khusus`
 * bila ada override pada `(tanggal, waktu)`.
 * Mengembalikan `null` bila semua 5 waktu masih kosong.
 */
export async function resolvePetugasHarian(
  db: Db,
  masjidId: number,
  tanggal: string,
): Promise<{ data: TvPetugasHarian | null; terakhirDiubah: Date | null }> {
  const hari = hariDariTanggalIso(tanggal)

  const [polaRows, khususRows] = await Promise.all([
    db
      .select()
      .from(petugasHarianPola)
      .where(
        and(
          eq(petugasHarianPola.masjidId, masjidId),
          eq(petugasHarianPola.hari, hari),
        ),
      ),
    db
      .select()
      .from(petugasHarianKhusus)
      .where(
        and(
          eq(petugasHarianKhusus.masjidId, masjidId),
          eq(petugasHarianKhusus.tanggal, tanggal),
        ),
      ),
  ])

  const polaMap = new Map(polaRows.map((r) => [r.waktu, r]))
  const khususMap = new Map(khususRows.map((r) => [r.waktu, r]))

  const waktuMs: number[] = []
  let adaTerisi = false

  const slots: SlotPetugasHarian[] = WAKTU_HARIAN.map((w) => {
    const p = polaMap.get(w)
    const k = khususMap.get(w)
    if (p) waktuMs.push(p.diperbaruiPada.getTime())
    if (k) waktuMs.push(k.diperbaruiPada.getTime())

    const imam = k ? (k.imam ?? p?.imam ?? null) : (p?.imam ?? null)
    const muadzin = k ? (k.muadzin ?? p?.muadzin ?? null) : (p?.muadzin ?? null)
    if (imam || muadzin) adaTerisi = true

    return {
      waktu: w,
      imam,
      muadzin,
      khusus: Boolean(k),
    }
  })

  if (!adaTerisi) {
    return { data: null, terakhirDiubah: null }
  }

  return {
    data: { tanggal, hari, slots },
    terakhirDiubah:
      waktuMs.length > 0
        ? new Date(waktuMs.reduce((a, b) => (b > a ? b : a)))
        : null,
  }
}

/**
 * Ringkasan petugas harian untuk layar TV (`/api/tv`).
 * Tidak pernah menyentuh `piket_marbot` atau `piket_log`.
 */
export async function ringkasanPetugasHarianTv(
  db: Db,
  masjidId: number,
  hariIni: string,
  tampilkanDiTv: boolean,
): Promise<{
  petugasHarian: TvPetugasHarian | null
  terakhirDiubah: Date | null
}> {
  if (!tampilkanDiTv) {
    return { petugasHarian: null, terakhirDiubah: null }
  }
  const res = await resolvePetugasHarian(db, masjidId, hariIni)
  return {
    petugasHarian: res.data,
    terakhirDiubah: res.terakhirDiubah,
  }
}

/**
 * Daftar struktur pengurus DKM publik untuk portal `/m/[slug]` & `/`.
 */
export async function daftarPengurusDkmPublik(
  db: Db,
  masjidId: number,
): Promise<PengurusDkmPublik[]> {
  const rows = await db
    .select({
      id: pengurusDkm.id,
      nama: pengurusDkm.nama,
      jabatan: pengurusDkm.jabatan,
      bidang: pengurusDkm.bidang,
      periode: pengurusDkm.periode,
      fotoUrl: pengurusDkm.fotoUrl,
    })
    .from(pengurusDkm)
    .where(
      and(
        eq(pengurusDkm.masjidId, masjidId),
        eq(pengurusDkm.tampilPublik, true),
      ),
    )
    .orderBy(asc(pengurusDkm.urutan), asc(pengurusDkm.id))

  return rows
}
