import { and, asc, desc, eq, gt, gte, isNull, max } from 'drizzle-orm'
import { z } from 'zod'
import type { Db } from '#/lib/db/types'
import {
  agenda,
  auditQris,
  pengumuman,
  petugasJumat,
  tayangan,
} from '#/lib/db/schema'
import type { Agenda } from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import { jamDiZona, keEpoch, tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { pastikanPeran, segarkanDefault } from './aksi'
import type { DepsAksi, PenggunaSesi } from './aksi'
import {
  SkemaAgenda,
  SkemaPengumumanDarurat,
  SkemaPengumumanDuka,
  SkemaPetugasJumat,
  SkemaQris,
  SkemaRunningText,
  SkemaTayangan,
  SkemaUrutanTayangan,
} from './skema-m2'

const SkemaId = z
  .number()
  .int()
  .positive('ID harus berupa bilangan bulat positif')

const SkemaUbahAktif = z.object({
  id: SkemaId,
  aktif: z.boolean(),
})

export type KejadianAgenda = {
  id: number
  judul: string
  mulai: Date
  selesai: Date | null
  tanggal: string
  pemateri: string | null
  tempat: string | null
  catatan: string | null
  berulang: 'tidak' | 'mingguan'
}

function hariPekan(tanggal: string): number {
  return new Date(`${tanggal}T12:00:00Z`).getUTCDay()
}

export async function daftarPetugasJumat(db: Db, masjidId: number = 1) {
  return db
    .select()
    .from(petugasJumat)
    .where(eq(petugasJumat.masjidId, masjidId))
    .orderBy(asc(petugasJumat.tanggal))
}

export async function simpanPetugasJumat(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaPetugasJumat.parse(input)
  const waktu = new Date(deps?.nowMs ?? Date.now())

  const [baris] = await db
    .insert(petugasJumat)
    .values({
      masjidId,
      tanggal: data.tanggal,
      khatib: data.khatib,
      imam: data.imam,
      muadzin: data.muadzin,
      tema: data.tema,
      diperbaruiPada: waktu,
    })
    .onConflictDoUpdate({
      target: [petugasJumat.masjidId, petugasJumat.tanggal],
      set: {
        khatib: data.khatib,
        imam: data.imam,
        muadzin: data.muadzin,
        tema: data.tema,
        diperbaruiPada: waktu,
      },
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function hapusPetugasJumat(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const validId = SkemaId.parse(id)
  await db
    .delete(petugasJumat)
    .where(
      and(eq(petugasJumat.id, validId), eq(petugasJumat.masjidId, masjidId)),
    )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function daftarAgenda(db: Db, masjidId: number = 1) {
  return db
    .select()
    .from(agenda)
    .where(and(eq(agenda.masjidId, masjidId), isNull(agenda.dihapusPada)))
    .orderBy(asc(agenda.mulai), asc(agenda.id))
}

export async function simpanAgenda(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaAgenda.parse(input)

  const nilai = {
    judul: data.judul,
    mulai: data.mulai,
    selesai: data.selesai,
    pemateri: data.pemateri,
    tempat: data.tempat,
    catatan: data.catatan,
    tayangDiTv: data.tayangDiTv,
    berulang: data.berulang,
    berulangSampai: data.berulang === 'mingguan' ? data.berulangSampai : null,
  }

  let baris
  if (data.id !== undefined) {
    const hasil = await db
      .update(agenda)
      .set(nilai)
      .where(
        and(
          eq(agenda.id, data.id),
          eq(agenda.masjidId, masjidId),
          isNull(agenda.dihapusPada),
        ),
      )
      .returning()
    baris = hasil.at(0)
    if (!baris) {
      throw new Error('Agenda tidak ditemukan')
    }
  } else {
    const [baru] = await db
      .insert(agenda)
      .values({ ...nilai, masjidId })
      .returning()
    baris = baru
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function hapusAgenda(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const validId = SkemaId.parse(id)
  await db
    .update(agenda)
    .set({ dihapusPada: new Date(deps?.nowMs ?? Date.now()) })
    .where(
      and(
        eq(agenda.id, validId),
        eq(agenda.masjidId, masjidId),
        isNull(agenda.dihapusPada),
      ),
    )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export function agendaDalamHari(
  rows: Agenda[],
  hariIni: string,
  zona: ZonaWaktu,
  sekarangMs: number,
  hari: number,
): KejadianAgenda[] {
  if (hari <= 0) return []
  const akhir = tambahHari(hariIni, hari - 1)
  const hasil: KejadianAgenda[] = []

  for (const row of rows) {
    if (row.dihapusPada !== null || !row.tayangDiTv) continue

    const tglMulaiAwal = tanggalDiZona(row.mulai.getTime(), zona)

    if (row.berulang === 'mingguan') {
      const hariTarget = hariPekan(tglMulaiAwal)
      const jamMulai = jamDiZona(row.mulai.getTime(), zona)
      const durasiMs = row.selesai
        ? row.selesai.getTime() - row.mulai.getTime()
        : null

      for (let i = 0; i < hari; i++) {
        const tgl = tambahHari(hariIni, i)
        if (tgl < tglMulaiAwal) continue
        if (row.berulangSampai && tgl > row.berulangSampai) continue
        if (hariPekan(tgl) !== hariTarget) continue

        const occMulai = new Date(keEpoch(tgl, jamMulai, zona))
        const occSelesai =
          durasiMs !== null ? new Date(occMulai.getTime() + durasiMs) : null
        if (occSelesai && occSelesai.getTime() < sekarangMs) continue

        hasil.push({
          id: row.id,
          judul: row.judul,
          mulai: occMulai,
          selesai: occSelesai,
          tanggal: tgl,
          pemateri: row.pemateri,
          tempat: row.tempat,
          catatan: row.catatan,
          berulang: 'mingguan',
        })
      }
      continue
    }

    const tglSelesai = row.selesai
      ? tanggalDiZona(row.selesai.getTime(), zona)
      : tglMulaiAwal
    if (tglSelesai < hariIni || tglMulaiAwal > akhir) continue
    if (row.selesai && row.selesai.getTime() < sekarangMs) continue

    hasil.push({
      id: row.id,
      judul: row.judul,
      mulai: row.mulai,
      selesai: row.selesai,
      tanggal: tglMulaiAwal,
      pemateri: row.pemateri,
      tempat: row.tempat,
      catatan: row.catatan,
      berulang: 'tidak',
    })
  }

  hasil.sort((a, b) => a.mulai.getTime() - b.mulai.getTime() || a.id - b.id)
  return hasil
}

export function agendaDalam7Hari(
  rows: Agenda[],
  hariIni: string,
  zona: ZonaWaktu,
  sekarangMs: number,
): KejadianAgenda[] {
  return agendaDalamHari(rows, hariIni, zona, sekarangMs, 7)
}

export async function daftarTayangan(db: Db, masjidId: number = 1) {
  return db
    .select()
    .from(tayangan)
    .where(and(eq(tayangan.masjidId, masjidId), isNull(tayangan.dihapusPada)))
    .orderBy(asc(tayangan.urutan), asc(tayangan.id))
}

export async function simpanTayangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaTayangan.parse(input)

  const nilai = {
    jenis: data.jenis,
    judul: data.judul,
    isi: data.isi,
    gambarUrl: data.gambarUrl,
    lebar: data.lebar,
    tinggi: data.tinggi,
    sorot: data.sorot,
    teksArab: data.teksArab,
    terjemahan: data.terjemahan,
    rujukan: data.rujukan,
    mulaiTanggal: data.mulaiTanggal,
    selesaiTanggal: data.selesaiTanggal,
    aktif: data.aktif,
  }

  let baris
  if (data.id !== undefined) {
    const hasil = await db
      .update(tayangan)
      .set(nilai)
      .where(
        and(
          eq(tayangan.id, data.id),
          eq(tayangan.masjidId, masjidId),
          isNull(tayangan.dihapusPada),
        ),
      )
      .returning()
    baris = hasil.at(0)
    if (!baris) {
      throw new Error('Tayangan tidak ditemukan')
    }
  } else {
    const [maks] = await db
      .select({ nilai: max(tayangan.urutan) })
      .from(tayangan)
      .where(and(eq(tayangan.masjidId, masjidId), isNull(tayangan.dihapusPada)))
    const urutanBerikutnya = (maks?.nilai ?? -1) + 1
    const [baru] = await db
      .insert(tayangan)
      .values({ ...nilai, masjidId, urutan: urutanBerikutnya })
      .returning()
    baris = baru
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function aturUrutanTayangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const { ids } = SkemaUrutanTayangan.parse(input)

  await db.transaction(async (tx) => {
    for (const [index, id] of ids.entries()) {
      await tx
        .update(tayangan)
        .set({ urutan: index })
        .where(
          and(
            eq(tayangan.id, id),
            eq(tayangan.masjidId, masjidId),
            isNull(tayangan.dihapusPada),
          ),
        )
    }
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function ubahAktifTayangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const { id, aktif } = SkemaUbahAktif.parse(input)

  const hasil = await db
    .update(tayangan)
    .set({ aktif })
    .where(
      and(
        eq(tayangan.id, id),
        eq(tayangan.masjidId, masjidId),
        isNull(tayangan.dihapusPada),
      ),
    )
    .returning()
  const baris = hasil.at(0)
  if (!baris) {
    throw new Error('Tayangan tidak ditemukan')
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function hapusTayangan(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const validId = SkemaId.parse(id)
  await db
    .update(tayangan)
    .set({ dihapusPada: new Date(deps?.nowMs ?? Date.now()) })
    .where(
      and(
        eq(tayangan.id, validId),
        eq(tayangan.masjidId, masjidId),
        isNull(tayangan.dihapusPada),
      ),
    )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function simpanRunningText(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaRunningText.parse(input)
  const masjid = await simpanMasjid(
    db,
    { runningText: data.runningText },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function simpanQris(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaQris.parse(input)
  const waktu = new Date(deps?.nowMs ?? Date.now())
  const olehNama = pengguna?.nama ?? pengguna?.id ?? null

  const masjid = await db.transaction(async (tx) => {
    const diperbarui = await simpanMasjid(
      tx as unknown as Db,
      {
        qrisUrl: data.qrisUrl,
        qrisPenerima: data.qrisPenerima,
        qrisAjakan: data.qrisAjakan,
        qrisTampil: data.qrisTampil,
        qrisDiperbaruiPada: waktu,
        qrisDiperbaruiOleh: olehNama,
      },
      masjidId,
    )

    await tx.insert(auditQris).values({
      masjidId,
      qrisUrl: data.qrisUrl,
      qrisPenerima: data.qrisPenerima,
      qrisAjakan: data.qrisAjakan,
      qrisTampil: data.qrisTampil,
      olehUserId: pengguna?.id ?? null,
      olehNama: pengguna?.nama ?? null,
      waktu,
    })

    return diperbarui
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function daftarPengumuman(
  db: Db,
  nowMs?: number,
  masjidId: number = 1,
) {
  const query = db.select().from(pengumuman)
  if (nowMs !== undefined) {
    const batas = new Date(nowMs - 30 * 86_400_000)
    return query
      .where(and(eq(pengumuman.masjidId, masjidId), gte(pengumuman.selesai, batas)))
      .orderBy(desc(pengumuman.mulai), desc(pengumuman.id))
      .limit(50)
  }
  return query
    .where(eq(pengumuman.masjidId, masjidId))
    .orderBy(desc(pengumuman.mulai), desc(pengumuman.id))
    .limit(50)
}

export async function buatPengumumanDarurat(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaPengumumanDarurat.parse(input)
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)
  const selesai = new Date(nowMs + data.durasiMenit * 60_000)

  const kondisiAktif = and(
    eq(pengumuman.masjidId, masjidId),
    eq(pengumuman.jenis, 'darurat'),
    isNull(pengumuman.dihentikanPada),
    gt(pengumuman.selesai, now),
  )

  const sedangAktif = await db
    .select({
      id: pengumuman.id,
      judul: pengumuman.judul,
      selesai: pengumuman.selesai,
    })
    .from(pengumuman)
    .where(kondisiAktif)
    .orderBy(desc(pengumuman.mulai))
    .limit(1)

  const aktif = sedangAktif.at(0)
  if (aktif && !data.gantiAktif) {
    return {
      ok: false as const,
      butuhKonfirmasi: true as const,
      aktifSaatIni: {
        id: aktif.id,
        judul: aktif.judul,
        selesai: aktif.selesai,
      },
    }
  }

  const baris = await db.transaction(async (tx) => {
    await tx.update(pengumuman).set({ dihentikanPada: now }).where(kondisiAktif)

    const [baru] = await tx
      .insert(pengumuman)
      .values({
        masjidId,
        jenis: 'darurat',
        judul: data.judul,
        isi: data.isi,
        mulai: now,
        selesai,
        dibuatOleh: pengguna?.id ?? null,
      })
      .returning()
    return baru
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function buatPengumumanDuka(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaPengumumanDuka.parse(input)
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)
  const selesai = new Date(nowMs + data.durasiMenit * 60_000)

  const [baris] = await db
    .insert(pengumuman)
    .values({
      masjidId,
      jenis: 'duka',
      judul: "Innalillahi wa inna ilaihi raji'un",
      namaAlmarhum: data.namaAlmarhum,
      keteranganDuka: data.keteranganDuka,
      isi: data.isi,
      mulai: now,
      selesai,
      dibuatOleh: pengguna?.id ?? null,
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function hentikanPengumuman(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const validId = SkemaId.parse(id)
  const now = new Date(deps?.nowMs ?? Date.now())

  await db
    .update(pengumuman)
    .set({ dihentikanPada: now })
    .where(
      and(
        eq(pengumuman.id, validId),
        eq(pengumuman.masjidId, masjidId),
        isNull(pengumuman.dihentikanPada),
      ),
    )

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}
