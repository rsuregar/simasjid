import { and, eq } from 'drizzle-orm'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { DepsAksi, PenggunaSesi } from '#/lib/admin/aksi'
import type { Db } from '#/lib/db/types'
import {
  masjid,
  pengurusDkm,
  petugasHarianKhusus,
  petugasHarianPola,
  piketLog,
  piketMarbot,
} from '#/lib/db/schema'
import {
  SkemaCatatLogPiket,
  SkemaSimpanKhususHarian,
  SkemaSimpanPengurusDkm,
  SkemaSimpanPiketMarbot,
  SkemaSimpanPolaBatch,
} from './skema'

export class DkmError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'DkmError'
  }
}

async function segarkanTvDanPublik(
  deps: DepsAksi | undefined,
  masjidId: number,
) {
  if (deps?.segarkanTv) {
    await deps.segarkanTv()
    return
  }
  const { segarkanTv } = await import('#/lib/tv/segarkan')
  await segarkanTv(masjidId)
}

export async function jalankanAturTampilPetugasHarianTv(
  db: Db,
  pengguna: PenggunaSesi | null,
  tampil: boolean,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  await db
    .update(masjid)
    .set({ tampilkanPetugasHarianTv: tampil })
    .where(eq(masjid.id, masjidId))

  await segarkanTvDanPublik(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanSimpanPolaHarianHari(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanPolaBatch.parse(input)

  await db.transaction(async (tx) => {
    for (const slot of data.slots) {
      if (!slot.imam && !slot.muadzin) {
        await tx
          .delete(petugasHarianPola)
          .where(
            and(
              eq(petugasHarianPola.masjidId, masjidId),
              eq(petugasHarianPola.hari, data.hari),
              eq(petugasHarianPola.waktu, slot.waktu),
            ),
          )
      } else {
        await tx
          .insert(petugasHarianPola)
          .values({
            masjidId,
            hari: data.hari,
            waktu: slot.waktu,
            imam: slot.imam,
            muadzin: slot.muadzin,
            diperbaruiPada: new Date(),
          })
          .onConflictDoUpdate({
            target: [
              petugasHarianPola.masjidId,
              petugasHarianPola.hari,
              petugasHarianPola.waktu,
            ],
            set: {
              imam: slot.imam,
              muadzin: slot.muadzin,
              diperbaruiPada: new Date(),
            },
          })
      }
    }
  })

  await segarkanTvDanPublik(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanSimpanPetugasHarianKhusus(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanKhususHarian.parse(input)

  await db
    .insert(petugasHarianKhusus)
    .values({
      masjidId,
      tanggal: data.tanggal,
      waktu: data.waktu,
      imam: data.imam,
      muadzin: data.muadzin,
      catatan: data.catatan,
      diperbaruiPada: new Date(),
    })
    .onConflictDoUpdate({
      target: [
        petugasHarianKhusus.masjidId,
        petugasHarianKhusus.tanggal,
        petugasHarianKhusus.waktu,
      ],
      set: {
        imam: data.imam,
        muadzin: data.muadzin,
        catatan: data.catatan,
        diperbaruiPada: new Date(),
      },
    })

  await segarkanTvDanPublik(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanHapusPetugasHarianKhusus(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [hapus] = await db
    .delete(petugasHarianKhusus)
    .where(
      and(
        eq(petugasHarianKhusus.id, id),
        eq(petugasHarianKhusus.masjidId, masjidId),
      ),
    )
    .returning()
  if (!hapus) throw new DkmError('Jadwal khusus tidak ditemukan')

  await segarkanTvDanPublik(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanSimpanPiketMarbot(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanPiketMarbot.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(piketMarbot)
      .set({
        namaPetugas: data.namaPetugas,
        hari: data.hari ?? null,
        shift: data.shift,
        area: data.area,
        catatan: data.catatan,
        aktif: data.aktif,
      })
      .where(
        and(eq(piketMarbot.id, data.id), eq(piketMarbot.masjidId, masjidId)),
      )
      .returning()
    if (!diperbarui) throw new DkmError('Jadwal piket tidak ditemukan')
    return { ok: true as const, piket: diperbarui }
  }

  const [baru] = await db
    .insert(piketMarbot)
    .values({
      masjidId,
      namaPetugas: data.namaPetugas,
      hari: data.hari ?? null,
      shift: data.shift,
      area: data.area,
      catatan: data.catatan,
      aktif: data.aktif,
    })
    .returning()
  return { ok: true as const, piket: baru }
}

export async function jalankanHapusPiketMarbot(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [hapus] = await db
    .delete(piketMarbot)
    .where(and(eq(piketMarbot.id, id), eq(piketMarbot.masjidId, masjidId)))
    .returning()
  if (!hapus) throw new DkmError('Jadwal piket tidak ditemukan')
  return { ok: true as const }
}

export async function jalankanCatatLogPiket(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaCatatLogPiket.parse(input)

  const [piket] = await db
    .select({ id: piketMarbot.id })
    .from(piketMarbot)
    .where(
      and(eq(piketMarbot.id, data.piketId), eq(piketMarbot.masjidId, masjidId)),
    )
    .limit(1)
  if (!piket) throw new DkmError('Jadwal piket tidak ditemukan')

  await db
    .insert(piketLog)
    .values({
      masjidId,
      piketId: piket.id,
      tanggal: data.tanggal,
      selesai: data.selesai,
      catatan: data.catatan,
      dicatatOleh: pengguna?.id ?? '',
      dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
      dicatatPada: new Date(),
    })
    .onConflictDoUpdate({
      target: [piketLog.masjidId, piketLog.piketId, piketLog.tanggal],
      set: {
        selesai: data.selesai,
        catatan: data.catatan,
        dicatatOleh: pengguna?.id ?? '',
        dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
        dicatatPada: new Date(),
      },
    })

  return { ok: true as const }
}

export async function jalankanSimpanPengurusDkm(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSimpanPengurusDkm.parse(input)

  if (data.id) {
    const [diperbarui] = await db
      .update(pengurusDkm)
      .set({
        nama: data.nama,
        jabatan: data.jabatan,
        bidang: data.bidang,
        periode: data.periode,
        fotoUrl: data.fotoUrl,
        urutan: data.urutan,
        tampilPublik: data.tampilPublik,
      })
      .where(
        and(eq(pengurusDkm.id, data.id), eq(pengurusDkm.masjidId, masjidId)),
      )
      .returning()
    if (!diperbarui) throw new DkmError('Data pengurus tidak ditemukan')
    return { ok: true as const, pengurus: diperbarui }
  }

  const [baru] = await db
    .insert(pengurusDkm)
    .values({
      masjidId,
      nama: data.nama,
      jabatan: data.jabatan,
      bidang: data.bidang,
      periode: data.periode,
      fotoUrl: data.fotoUrl,
      urutan: data.urutan,
      tampilPublik: data.tampilPublik,
    })
    .returning()
  return { ok: true as const, pengurus: baru }
}

export async function jalankanHapusPengurusDkm(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [hapus] = await db
    .delete(pengurusDkm)
    .where(and(eq(pengurusDkm.id, id), eq(pengurusDkm.masjidId, masjidId)))
    .returning()
  if (!hapus) throw new DkmError('Data pengurus tidak ditemukan')
  return { ok: true as const }
}
