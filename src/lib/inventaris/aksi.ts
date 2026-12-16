import { and, eq, isNull, sql } from 'drizzle-orm'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import {
  inventarisBarang,
  inventarisPeminjaman,
  inventarisPerawatan,
} from '#/lib/db/schema'
import {
  SkemaCatatPeminjaman,
  SkemaCatatPerawatan,
  SkemaKembalikanPeminjaman,
  SkemaSimpanBarangInventaris,
} from './skema'

export type PenggunaInventaris = PenggunaSesi

export class InventarisError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'InventarisError'
  }
}

function kunciInventaris(masjidId: number): number {
  return 880_000 + masjidId
}

async function hasilkanKodeOtomatis(
  tx: Parameters<Parameters<Db['transaction']>[0]>[0],
  masjidId: number,
): Promise<string> {
  const baris = await tx
    .select({ kode: inventarisBarang.kode })
    .from(inventarisBarang)
    .where(eq(inventarisBarang.masjidId, masjidId))

  let maks = 0
  for (const b of baris) {
    const cocok = /^INV-(\d+)$/.exec(b.kode)
    if (cocok) {
      const n = Number(cocok[1])
      if (n > maks) maks = n
    }
  }
  return `INV-${String(maks + 1).padStart(3, '0')}`
}

export async function jalankanSimpanBarangInventaris(
  db: Db,
  pengguna: PenggunaInventaris | null,
  input: unknown,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = SkemaSimpanBarangInventaris.parse(input)

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${kunciInventaris(masjidId)})`,
    )

    if (data.id) {
      const [lama] = await tx
        .select()
        .from(inventarisBarang)
        .where(
          and(
            eq(inventarisBarang.id, data.id),
            eq(inventarisBarang.masjidId, masjidId),
            isNull(inventarisBarang.diarsipkanPada),
          ),
        )
        .limit(1)
      if (!lama) {
        throw new InventarisError('Barang inventaris tidak ditemukan')
      }

      // Pastikan jumlah baru tidak lebih kecil dari jumlah yang sedang dipinjam
      const [pinjamAktif] = await tx
        .select({
          total: sql<number>`coalesce(sum(${inventarisPeminjaman.jumlah}), 0)::int`,
        })
        .from(inventarisPeminjaman)
        .where(
          and(
            eq(inventarisPeminjaman.masjidId, masjidId),
            eq(inventarisPeminjaman.barangId, lama.id),
            eq(inventarisPeminjaman.status, 'dipinjam'),
          ),
        )
      const dipinjam = pinjamAktif?.total ?? 0
      if (data.jumlah < dipinjam) {
        throw new InventarisError(
          `Jumlah tidak boleh kurang dari yang sedang dipinjam (${dipinjam} ${lama.satuan})`,
        )
      }

      const kodeBaru = data.kode ?? lama.kode
      if (kodeBaru !== lama.kode) {
        const [duplikat] = await tx
          .select({ id: inventarisBarang.id })
          .from(inventarisBarang)
          .where(
            and(
              eq(inventarisBarang.masjidId, masjidId),
              eq(inventarisBarang.kode, kodeBaru),
            ),
          )
          .limit(1)
        if (duplikat) {
          throw new InventarisError(`Kode barang "${kodeBaru}" sudah dipakai`)
        }
      }

      const [diperbarui] = await tx
        .update(inventarisBarang)
        .set({
          kode: kodeBaru,
          nama: data.nama,
          kategori: data.kategori,
          jumlah: data.jumlah,
          satuan: data.satuan,
          kondisi: data.kondisi,
          lokasi: data.lokasi,
          sumber: data.sumber,
          tanggalPerolehan: data.tanggalPerolehan,
          nilaiEstimasi: data.nilaiEstimasi,
          fotoUrl: data.fotoUrl,
          catatan: data.catatan,
          diperbaruiPada: new Date(),
        })
        .where(
          and(
            eq(inventarisBarang.id, lama.id),
            eq(inventarisBarang.masjidId, masjidId),
          ),
        )
        .returning()

      return { ok: true as const, barang: diperbarui }
    }

    const kode = data.kode ?? (await hasilkanKodeOtomatis(tx, masjidId))
    const [duplikat] = await tx
      .select({ id: inventarisBarang.id })
      .from(inventarisBarang)
      .where(
        and(
          eq(inventarisBarang.masjidId, masjidId),
          eq(inventarisBarang.kode, kode),
        ),
      )
      .limit(1)
    if (duplikat) {
      throw new InventarisError(`Kode barang "${kode}" sudah dipakai`)
    }

    const [baru] = await tx
      .insert(inventarisBarang)
      .values({
        masjidId,
        kode,
        nama: data.nama,
        kategori: data.kategori,
        jumlah: data.jumlah,
        satuan: data.satuan,
        kondisi: data.kondisi,
        lokasi: data.lokasi,
        sumber: data.sumber,
        tanggalPerolehan: data.tanggalPerolehan,
        nilaiEstimasi: data.nilaiEstimasi,
        fotoUrl: data.fotoUrl,
        catatan: data.catatan,
        dibuatOleh: pengguna?.id ?? '',
      })
      .returning()

    return { ok: true as const, barang: baru }
  })
}

export async function jalankanArsipkanBarangInventaris(
  db: Db,
  pengguna: PenggunaInventaris | null,
  id: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${kunciInventaris(masjidId)})`,
    )

    const [barang] = await tx
      .select()
      .from(inventarisBarang)
      .where(
        and(
          eq(inventarisBarang.id, id),
          eq(inventarisBarang.masjidId, masjidId),
          isNull(inventarisBarang.diarsipkanPada),
        ),
      )
      .limit(1)

    if (!barang) {
      throw new InventarisError('Barang inventaris tidak ditemukan')
    }

    const [pinjamAktif] = await tx
      .select({
        total: sql<number>`coalesce(sum(${inventarisPeminjaman.jumlah}), 0)::int`,
      })
      .from(inventarisPeminjaman)
      .where(
        and(
          eq(inventarisPeminjaman.masjidId, masjidId),
          eq(inventarisPeminjaman.barangId, id),
          eq(inventarisPeminjaman.status, 'dipinjam'),
        ),
      )

    if ((pinjamAktif?.total ?? 0) > 0) {
      throw new InventarisError(
        'Barang masih sedang dipinjam. Catat pengembalian terlebih dahulu sebelum mengarsipkan.',
      )
    }

    await tx
      .update(inventarisBarang)
      .set({ diarsipkanPada: new Date(), diperbaruiPada: new Date() })
      .where(
        and(
          eq(inventarisBarang.id, id),
          eq(inventarisBarang.masjidId, masjidId),
        ),
      )

    return { ok: true as const }
  })
}

export async function jalankanCatatPeminjaman(
  db: Db,
  pengguna: PenggunaInventaris | null,
  input: unknown,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = SkemaCatatPeminjaman.parse(input)

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${kunciInventaris(masjidId)})`,
    )

    const [barang] = await tx
      .select()
      .from(inventarisBarang)
      .where(
        and(
          eq(inventarisBarang.id, data.barangId),
          eq(inventarisBarang.masjidId, masjidId),
          isNull(inventarisBarang.diarsipkanPada),
        ),
      )
      .limit(1)

    if (!barang) {
      throw new InventarisError('Barang inventaris tidak ditemukan')
    }
    if (barang.kondisi === 'rusak' || barang.kondisi === 'hilang') {
      throw new InventarisError(
        `Barang berstatus ${barang.kondisi} tidak dapat dipinjam`,
      )
    }

    const [pinjamAktif] = await tx
      .select({
        total: sql<number>`coalesce(sum(${inventarisPeminjaman.jumlah}), 0)::int`,
      })
      .from(inventarisPeminjaman)
      .where(
        and(
          eq(inventarisPeminjaman.masjidId, masjidId),
          eq(inventarisPeminjaman.barangId, barang.id),
          eq(inventarisPeminjaman.status, 'dipinjam'),
        ),
      )

    const tersedia = barang.jumlah - (pinjamAktif?.total ?? 0)
    if (data.jumlah > tersedia) {
      throw new InventarisError(
        `Stok tersedia hanya ${tersedia} ${barang.satuan}`,
      )
    }

    const [peminjaman] = await tx
      .insert(inventarisPeminjaman)
      .values({
        masjidId,
        barangId: barang.id,
        peminjamNama: data.peminjamNama,
        peminjamKontak: data.peminjamKontak,
        jumlah: data.jumlah,
        tanggalPinjam: data.tanggalPinjam,
        jatuhTempoKembali: data.jatuhTempoKembali,
        keperluan: data.keperluan,
        status: 'dipinjam',
        dicatatOleh: pengguna?.id ?? '',
        dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
      })
      .returning()

    return { ok: true as const, peminjaman }
  })
}

export async function jalankanKembalikanPeminjaman(
  db: Db,
  pengguna: PenggunaInventaris | null,
  input: unknown,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = SkemaKembalikanPeminjaman.parse(input)

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${kunciInventaris(masjidId)})`,
    )

    const [pinjam] = await tx
      .select()
      .from(inventarisPeminjaman)
      .where(
        and(
          eq(inventarisPeminjaman.id, data.id),
          eq(inventarisPeminjaman.masjidId, masjidId),
        ),
      )
      .limit(1)

    if (!pinjam) {
      throw new InventarisError('Catatan peminjaman tidak ditemukan')
    }
    if (pinjam.status !== 'dipinjam') {
      throw new InventarisError('Peminjaman ini sudah selesai atau dibatalkan')
    }

    const [diperbarui] = await tx
      .update(inventarisPeminjaman)
      .set({
        status: 'kembali',
        dikembalikanPada: new Date(),
        kondisiKembali: data.kondisiKembali,
        catatanKembali: data.catatanKembali,
      })
      .where(
        and(
          eq(inventarisPeminjaman.id, pinjam.id),
          eq(inventarisPeminjaman.masjidId, masjidId),
        ),
      )
      .returning()

    if (data.perbaruiKondisiBarang) {
      await tx
        .update(inventarisBarang)
        .set({
          kondisi: data.kondisiKembali,
          diperbaruiPada: new Date(),
        })
        .where(
          and(
            eq(inventarisBarang.id, pinjam.barangId),
            eq(inventarisBarang.masjidId, masjidId),
          ),
        )
    }

    return { ok: true as const, peminjaman: diperbarui }
  })
}

export async function jalankanBatalPeminjaman(
  db: Db,
  pengguna: PenggunaInventaris | null,
  id: number,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1

  const [pinjam] = await db
    .select()
    .from(inventarisPeminjaman)
    .where(
      and(
        eq(inventarisPeminjaman.id, id),
        eq(inventarisPeminjaman.masjidId, masjidId),
      ),
    )
    .limit(1)

  if (!pinjam) {
    throw new InventarisError('Catatan peminjaman tidak ditemukan')
  }
  if (pinjam.status !== 'dipinjam') {
    throw new InventarisError('Hanya peminjaman aktif yang dapat dibatalkan')
  }

  await db
    .update(inventarisPeminjaman)
    .set({ status: 'batal' })
    .where(
      and(
        eq(inventarisPeminjaman.id, id),
        eq(inventarisPeminjaman.masjidId, masjidId),
      ),
    )

  return { ok: true as const }
}

export async function jalankanCatatPerawatan(
  db: Db,
  pengguna: PenggunaInventaris | null,
  input: unknown,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = pengguna?.masjidId ?? 1
  const data = SkemaCatatPerawatan.parse(input)

  const [barang] = await db
    .select({ id: inventarisBarang.id })
    .from(inventarisBarang)
    .where(
      and(
        eq(inventarisBarang.id, data.barangId),
        eq(inventarisBarang.masjidId, masjidId),
        isNull(inventarisBarang.diarsipkanPada),
      ),
    )
    .limit(1)

  if (!barang) {
    throw new InventarisError('Barang inventaris tidak ditemukan')
  }

  const [perawatan] = await db
    .insert(inventarisPerawatan)
    .values({
      masjidId,
      barangId: barang.id,
      judul: data.judul,
      tanggalServis: data.tanggalServis,
      jadwalBerikutnya: data.jadwalBerikutnya,
      biaya: data.biaya,
      pelaksana: data.pelaksana,
      catatan: data.catatan,
      dicatatOleh: pengguna?.id ?? '',
      dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
    })
    .returning()

  return { ok: true as const, perawatan }
}
