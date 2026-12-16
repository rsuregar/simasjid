import { and, eq, isNull, max, min, ne, or } from 'drizzle-orm'
import type { z } from 'zod'
import type { Db } from '#/lib/db/types'
import { auditKasPos, kasKategori, kasPos, kasTransaksi } from '#/lib/db/schema'
import type { KasKategori, KasPos } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { pastikanPeran, segarkanDefault } from '#/lib/admin/aksi'
import type { DepsAksi, PenggunaSesi } from '#/lib/admin/aksi'
import { muatTransaksiHitung } from './baca'
import { saldoPos } from './hitung'
import {
  PESAN_ID_TRANSAKSI_BENTROK,
  PESAN_TANGGAL_MASA_DEPAN,
  SkemaBatalkanTransaksi,
  SkemaCatatTransaksi,
  SkemaKategoriKas,
  SkemaPosKas,
} from './skema'

type DataTransaksi = z.output<typeof SkemaCatatTransaksi>

function identitas(pengguna: PenggunaSesi | null): {
  id: string
  nama: string
} {
  if (!pengguna?.id) throw new Error('Sesi tidak valid')
  return { id: pengguna.id, nama: pengguna.nama ?? pengguna.id }
}

async function hariIniMasjid(
  db: Db,
  nowMs: number,
  masjidId: number,
): Promise<string> {
  const masjid = await bacaMasjid(db, masjidId)
  if (!masjid) throw new Error('Masjid belum diatur')
  return tanggalDiZona(nowMs, masjid.zonaWaktu as ZonaWaktu)
}

/**
 * Idempotensi (R7). `false` bila id belum dipakai, `true` bila baris yang sama
 * sudah ada; id yang sama dengan isian berbeda adalah galat.
 */
async function sudahAda(
  db: Db,
  data: DataTransaksi,
  masjidId: number,
): Promise<boolean> {
  const [ada] = await db
    .select()
    .from(kasTransaksi)
    .where(eq(kasTransaksi.id, data.id))
  if (!ada) return false
  const sama =
    ada.masjidId === masjidId &&
    ada.tanggal === data.tanggal &&
    ada.jenis === data.jenis &&
    ada.jumlah === data.jumlah &&
    ada.posId === data.posId &&
    ada.posTujuanId === data.posTujuanId &&
    ada.kategoriId === data.kategoriId &&
    ada.keterangan === data.keterangan
  if (!sama) {
    throw new Error(PESAN_ID_TRANSAKSI_BENTROK)
  }
  return true
}

async function pastikanPosAktif(
  db: Db,
  masjidId: number,
  id: number,
  tanggal: string,
  label: 'Pos' | 'Pos tujuan',
): Promise<void> {
  const [pos] = await db
    .select()
    .from(kasPos)
    .where(and(eq(kasPos.id, id), eq(kasPos.masjidId, masjidId)))
  if (!pos || !pos.aktif) {
    throw new Error(`${label} tidak ditemukan atau tidak aktif`)
  }
  if (pos.saldoAwalTanggal !== null && tanggal < pos.saldoAwalTanggal) {
    throw new Error(
      `Tanggal transaksi sebelum tanggal saldo awal ${label.toLowerCase()} (${pos.saldoAwalTanggal})`,
    )
  }
}

export async function catatTransaksi(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaCatatTransaksi.parse(input)
  const pencatat = identitas(pengguna)

  if (await sudahAda(db, data, masjidId)) {
    return { ok: true as const, id: data.id, ulang: true }
  }

  const nowMs = deps?.nowMs ?? Date.now()
  if (data.tanggal > (await hariIniMasjid(db, nowMs, masjidId))) {
    throw new Error(PESAN_TANGGAL_MASA_DEPAN)
  }
  await pastikanPosAktif(db, masjidId, data.posId, data.tanggal, 'Pos')
  if (data.posTujuanId !== null) {
    await pastikanPosAktif(
      db,
      masjidId,
      data.posTujuanId,
      data.tanggal,
      'Pos tujuan',
    )
  }
  if (data.kategoriId !== null) {
    const [kategori] = await db
      .select()
      .from(kasKategori)
      .where(
        and(
          eq(kasKategori.id, data.kategoriId),
          eq(kasKategori.masjidId, masjidId),
        ),
      )
    if (!kategori) throw new Error('Kategori tidak ditemukan')
    if (!kategori.aktif) throw new Error('Kategori tidak aktif')
    if (kategori.jenis !== data.jenis) {
      throw new Error('Jenis kategori tidak sesuai dengan jenis transaksi')
    }
  }

  const [baru] = await db
    .insert(kasTransaksi)
    .values({
      ...data,
      masjidId,
      dibuatOleh: pencatat.id,
      dibuatOlehNama: pencatat.nama,
      dibuatPada: new Date(nowMs),
    })
    .onConflictDoNothing({ target: kasTransaksi.id })
    .returning({ id: kasTransaksi.id })

  if (!baru) {
    // Kalah balapan dengan permintaan serentak yang sama: baca ulang dan banding.
    await sudahAda(db, data, masjidId)
    return { ok: true as const, id: data.id, ulang: true }
  }
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, id: data.id, ulang: false }
}

export async function batalkanTransaksi(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBatalkanTransaksi.parse(input)
  const pembatal = identitas(pengguna)

  const [baris] = await db
    .update(kasTransaksi)
    .set({
      dibatalkanPada: new Date(deps?.nowMs ?? Date.now()),
      dibatalkanOleh: pembatal.id,
      dibatalkanOlehNama: pembatal.nama,
      alasanBatal: data.alasan,
    })
    .where(
      and(
        eq(kasTransaksi.id, data.id),
        eq(kasTransaksi.masjidId, masjidId),
        isNull(kasTransaksi.dibatalkanPada),
      ),
    )
    .returning({ id: kasTransaksi.id })

  if (!baris) {
    const [ada] = await db
      .select({ id: kasTransaksi.id })
      .from(kasTransaksi)
      .where(
        and(eq(kasTransaksi.id, data.id), eq(kasTransaksi.masjidId, masjidId)),
      )
    throw new Error(
      ada ? 'Transaksi sudah dibatalkan' : 'Transaksi tidak ditemukan',
    )
  }
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function simpanPosKas(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
): Promise<{ ok: true; pos: KasPos }> {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaPosKas.parse(input)
  const nowMs = deps?.nowMs ?? Date.now()
  if (
    data.saldoAwalTanggal !== null &&
    data.saldoAwalTanggal > (await hariIniMasjid(db, nowMs, masjidId))
  ) {
    throw new Error('Tanggal saldo awal tidak boleh di masa depan')
  }

  let pos: KasPos
  if (data.id === undefined) {
    if (!data.aktif && data.saldoAwal !== 0) {
      throw new Error('Pos nonaktif harus bersaldo nol')
    }
    const [{ terakhir }] = await db
      .select({ terakhir: max(kasPos.urutan) })
      .from(kasPos)
      .where(eq(kasPos.masjidId, masjidId))
    ;[pos] = await db
      .insert(kasPos)
      .values({
        masjidId,
        nama: data.nama,
        saldoAwal: data.saldoAwal,
        saldoAwalTanggal: data.saldoAwalTanggal,
        aktif: data.aktif,
        urutan: terakhir === null ? 0 : terakhir + 1,
        dibuatPada: new Date(nowMs),
      })
      .returning()
  } else {
    const id = data.id
    pos = await db.transaction(async (tx) => {
      const [lama] = await tx
        .select()
        .from(kasPos)
        .where(and(eq(kasPos.id, id), eq(kasPos.masjidId, masjidId)))
      if (!lama) throw new Error('Pos tidak ditemukan')

      const tanggalBerubah = lama.saldoAwalTanggal !== data.saldoAwalTanggal
      const ubahSaldoAwal = tanggalBerubah || lama.saldoAwal !== data.saldoAwal
      if (ubahSaldoAwal) pastikanPeran(pengguna, 'admin')

      if (tanggalBerubah && data.saldoAwalTanggal !== null) {
        const [{ pertama }] = await tx
          .select({ pertama: min(kasTransaksi.tanggal) })
          .from(kasTransaksi)
          .where(
            and(
              eq(kasTransaksi.masjidId, masjidId),
              isNull(kasTransaksi.dibatalkanPada),
              or(eq(kasTransaksi.posId, id), eq(kasTransaksi.posTujuanId, id)),
            ),
          )
        if (pertama !== null && data.saldoAwalTanggal > pertama) {
          throw new Error(
            `Tanggal saldo awal tidak boleh lebih baru dari transaksi pertama (${pertama})`,
          )
        }
      }

      if (!data.aktif && (lama.aktif || ubahSaldoAwal)) {
        const transaksi = await muatTransaksiHitung(
          tx,
          and(
            isNull(kasTransaksi.dibatalkanPada),
            or(eq(kasTransaksi.posId, id), eq(kasTransaksi.posTujuanId, id)),
          ),
          masjidId,
        )
        if (saldoPos({ ...lama, saldoAwal: data.saldoAwal }, transaksi) !== 0) {
          throw new Error(
            lama.aktif
              ? 'Pos masih punya saldo; pindahkan dulu sebelum menonaktifkan'
              : 'Pos nonaktif harus bersaldo nol',
          )
        }
        if (lama.aktif) {
          const [lain] = await tx
            .select({ id: kasPos.id })
            .from(kasPos)
            .where(
              and(
                eq(kasPos.masjidId, masjidId),
                eq(kasPos.aktif, true),
                ne(kasPos.id, id),
              ),
            )
            .limit(1)
          if (!lain) throw new Error('Harus ada minimal satu pos aktif')
        }
      }

      const [baru] = await tx
        .update(kasPos)
        .set({
          nama: data.nama,
          saldoAwal: data.saldoAwal,
          saldoAwalTanggal: data.saldoAwalTanggal,
          aktif: data.aktif,
        })
        .where(and(eq(kasPos.id, id), eq(kasPos.masjidId, masjidId)))
        .returning()

      if (ubahSaldoAwal) {
        const oleh = identitas(pengguna)
        await tx.insert(auditKasPos).values({
          masjidId,
          posId: id,
          saldoAwalLama: lama.saldoAwal,
          saldoAwalBaru: data.saldoAwal,
          tanggalLama: lama.saldoAwalTanggal,
          tanggalBaru: data.saldoAwalTanggal,
          olehUserId: oleh.id,
          olehNama: oleh.nama,
          waktu: new Date(nowMs),
        })
      }
      return baru
    })
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, pos }
}

export async function simpanKategoriKas(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
): Promise<{ ok: true; kategori: KasKategori }> {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaKategoriKas.parse(input)

  let kategori: KasKategori
  if (data.id === undefined) {
    const [baru] = await db
      .insert(kasKategori)
      .values({
        masjidId,
        nama: data.nama,
        jenis: data.jenis,
        aktif: data.aktif,
        dibuatPada: new Date(deps?.nowMs ?? Date.now()),
      })
      .onConflictDoNothing({
        target: [kasKategori.masjidId, kasKategori.nama, kasKategori.jenis],
      })
      .returning()
    if (!baru) throw new Error('Kategori sudah ada')
    kategori = baru
  } else {
    const id = data.id
    const [lama] = await db
      .select()
      .from(kasKategori)
      .where(and(eq(kasKategori.id, id), eq(kasKategori.masjidId, masjidId)))
    if (!lama) throw new Error('Kategori tidak ditemukan')
    const [bentrok] = await db
      .select({ id: kasKategori.id })
      .from(kasKategori)
      .where(
        and(
          eq(kasKategori.masjidId, masjidId),
          eq(kasKategori.nama, data.nama),
          eq(kasKategori.jenis, lama.jenis),
          ne(kasKategori.id, id),
        ),
      )
    if (bentrok) throw new Error('Kategori sudah ada')
    ;[kategori] = await db
      .update(kasKategori)
      .set({ nama: data.nama, aktif: data.aktif })
      .where(and(eq(kasKategori.id, id), eq(kasKategori.masjidId, masjidId)))
      .returning()
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, kategori }
}
