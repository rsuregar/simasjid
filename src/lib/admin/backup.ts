import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import type { Db } from '#/lib/db/types'
import {
  acaraDaftar,
  acaraPeserta,
  agenda,
  donaturTetap,
  inventarisBarang,
  inventarisPeminjaman,
  inventarisPerawatan,
  kajianArsip,
  kasKategori,
  kasPos,
  kasTransaksi,
  kurbanDistribusi,
  kurbanHewan,
  kurbanPeriode,
  kurbanPeserta,
  masjid,
  mustahikDirektori,
  pengumuman,
  pengurusDkm,
  petugasHarianKhusus,
  petugasHarianPola,
  petugasJumat,
  piketLog,
  piketMarbot,
  programDonasi,
  ruanganBooking,
  ruanganMasjid,
  siaran,
  tayangan,
  zakatPeriode,
  zakatSalur,
  zakatTerima,
} from '#/lib/db/schema'

const barisObjek = z.record(z.string(), z.unknown())

export const SkemaBackupMasjid = z.object({
  versi: z.literal(1),
  dieksportPada: z.string(),
  masjid: z
    .object({
      nama: z.string().min(1),
      alamat: z.string().min(1),
      provinsi: z.string().nullable().optional(),
      kabkota: z.string().nullable().optional(),
      lat: z.number().finite(),
      lng: z.number().finite(),
      zonaWaktu: z.string().min(1),
      koreksiHijriah: z.number().int().optional(),
      ramadanSelisihHari: z.number().int().min(-3).max(3).optional(),
      koreksiMenit: z.record(z.string(), z.number()).optional(),
      iqamahMenit: z
        .object({
          subuh: z.number().int(),
          dzuhur: z.number().int(),
          ashar: z.number().int(),
          maghrib: z.number().int(),
          isya: z.number().int(),
        })
        .optional(),
      durasiSalatMenit: z.number().int().optional(),
      durasiJumatMenit: z.number().int().optional(),
      runningText: z.string().optional(),
      tampilkanKasPublik: z.boolean().optional(),
      tampilkanKasSorotan: z.boolean().optional(),
      tampilkanPetugasHarianTv: z.boolean().optional(),
      tampilkanWakafPublik: z.boolean().optional(),
      tampilkanTerjemahanMurottal: z.boolean().optional(),
      murottalPutarKarousel: z.boolean().optional(),
      tema: z.string().optional(),
      fotoLatarUrl: z.string().nullable().optional(),
      qrisUrl: z.string().nullable().optional(),
      qrisPenerima: z.string().nullable().optional(),
      qrisAjakan: z.string().nullable().optional(),
      qrisTampil: z.boolean().optional(),
      temaThumbnails: z.record(z.string(), z.string().optional()).optional(),
      bunyiPengingat: z.string().optional(),
      suaraPengumuman: z.boolean().optional(),
      audioTarhimUrl: z.string().nullable().optional(),
      audioTarhimMenitSebelum: z.number().int().optional(),
      audioTarhimWaktu: z.array(z.string()).optional(),
      kecepatanTicker: z.string().optional(),
    })
    .passthrough(),
  data: z.object({
    petugasJumat: z.array(barisObjek).default([]),
    agenda: z.array(barisObjek).default([]),
    tayangan: z.array(barisObjek).default([]),
    pengumuman: z.array(barisObjek).default([]),
    siaran: z.array(barisObjek).default([]),
    kasPos: z.array(barisObjek).default([]),
    kasKategori: z.array(barisObjek).default([]),
    kasTransaksi: z.array(barisObjek).default([]),
    inventarisBarang: z.array(barisObjek).default([]),
    inventarisPeminjaman: z.array(barisObjek).default([]),
    inventarisPerawatan: z.array(barisObjek).default([]),
    zakatPeriode: z.array(barisObjek).default([]),
    zakatTerima: z.array(barisObjek).default([]),
    zakatSalur: z.array(barisObjek).default([]),
    kurbanPeriode: z.array(barisObjek).default([]),
    kurbanHewan: z.array(barisObjek).default([]),
    kurbanPeserta: z.array(barisObjek).default([]),
    kurbanDistribusi: z.array(barisObjek).default([]),
    petugasHarianPola: z.array(barisObjek).default([]),
    petugasHarianKhusus: z.array(barisObjek).default([]),
    piketMarbot: z.array(barisObjek).default([]),
    piketLog: z.array(barisObjek).default([]),
    pengurusDkm: z.array(barisObjek).default([]),
    programDonasi: z.array(barisObjek).default([]),
    kajianArsip: z.array(barisObjek).default([]),
    acaraDaftar: z.array(barisObjek).default([]),
    acaraPeserta: z.array(barisObjek).default([]),
    mustahikDirektori: z.array(barisObjek).default([]),
    donaturTetap: z.array(barisObjek).default([]),
    ruanganMasjid: z.array(barisObjek).default([]),
    ruanganBooking: z.array(barisObjek).default([]),
  }),
})

export type BackupMasjidV1 = z.infer<typeof SkemaBackupMasjid>

const KOLOM_TIMESTAMP = new Set([
  'dibuatPada',
  'diperbaruiPada',
  'dihapusPada',
  'dihentikanPada',
  'dibatalkanPada',
  'diarsipkanPada',
  'dikembalikanPada',
  'lunasPada',
  'dicatatPada',
  'didaftarPada',
  'mulai',
  'selesai',
])

function siapkanBaris<T>(
  row: Record<string, unknown>,
  masjidId: number,
  overrides: Record<string, unknown> = {},
): T {
  const hasil: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row)) {
    if (k === 'id') continue
    if (KOLOM_TIMESTAMP.has(k) && typeof v === 'string') {
      const d = new Date(v)
      hasil[k] = Number.isNaN(d.getTime()) ? null : d
    } else {
      hasil[k] = v
    }
  }
  hasil.masjidId = masjidId
  for (const [k, v] of Object.entries(overrides)) {
    hasil[k] = v
  }
  return hasil as T
}

export async function eksporBackupMasjid(
  db: Db,
  masjidId: number,
): Promise<{ slug: string; backup: BackupMasjidV1 }> {
  const [m] = await db
    .select()
    .from(masjid)
    .where(eq(masjid.id, masjidId))
    .limit(1)
  if (!m) {
    throw new Error('Data masjid tidak ditemukan')
  }

  const [
    petugasJumatRows,
    agendaRows,
    tayanganRows,
    pengumumanRows,
    siaranRows,
    kasPosRows,
    kasKategoriRows,
    kasTransaksiRows,
    inventarisBarangRows,
    inventarisPeminjamanRows,
    inventarisPerawatanRows,
    zakatPeriodeRows,
    zakatTerimaRows,
    zakatSalurRows,
    kurbanPeriodeRows,
    kurbanHewanRows,
    kurbanPesertaRows,
    kurbanDistribusiRows,
    petugasHarianPolaRows,
    petugasHarianKhususRows,
    piketMarbotRows,
    piketLogRows,
    pengurusDkmRows,
    programDonasiRows,
    kajianArsipRows,
    acaraDaftarRows,
    acaraPesertaRows,
    mustahikDirektoriRows,
    donaturTetapRows,
    ruanganMasjidRows,
    ruanganBookingRows,
  ] = await Promise.all([
    db.select().from(petugasJumat).where(eq(petugasJumat.masjidId, masjidId)),
    db.select().from(agenda).where(eq(agenda.masjidId, masjidId)),
    db.select().from(tayangan).where(eq(tayangan.masjidId, masjidId)),
    db.select().from(pengumuman).where(eq(pengumuman.masjidId, masjidId)),
    db.select().from(siaran).where(eq(siaran.masjidId, masjidId)),
    db.select().from(kasPos).where(eq(kasPos.masjidId, masjidId)),
    db.select().from(kasKategori).where(eq(kasKategori.masjidId, masjidId)),
    db.select().from(kasTransaksi).where(eq(kasTransaksi.masjidId, masjidId)),
    db
      .select()
      .from(inventarisBarang)
      .where(eq(inventarisBarang.masjidId, masjidId)),
    db
      .select()
      .from(inventarisPeminjaman)
      .where(eq(inventarisPeminjaman.masjidId, masjidId)),
    db
      .select()
      .from(inventarisPerawatan)
      .where(eq(inventarisPerawatan.masjidId, masjidId)),
    db.select().from(zakatPeriode).where(eq(zakatPeriode.masjidId, masjidId)),
    db.select().from(zakatTerima).where(eq(zakatTerima.masjidId, masjidId)),
    db.select().from(zakatSalur).where(eq(zakatSalur.masjidId, masjidId)),
    db.select().from(kurbanPeriode).where(eq(kurbanPeriode.masjidId, masjidId)),
    db.select().from(kurbanHewan).where(eq(kurbanHewan.masjidId, masjidId)),
    db.select().from(kurbanPeserta).where(eq(kurbanPeserta.masjidId, masjidId)),
    db
      .select()
      .from(kurbanDistribusi)
      .where(eq(kurbanDistribusi.masjidId, masjidId)),
    db
      .select()
      .from(petugasHarianPola)
      .where(eq(petugasHarianPola.masjidId, masjidId)),
    db
      .select()
      .from(petugasHarianKhusus)
      .where(eq(petugasHarianKhusus.masjidId, masjidId)),
    db.select().from(piketMarbot).where(eq(piketMarbot.masjidId, masjidId)),
    db.select().from(piketLog).where(eq(piketLog.masjidId, masjidId)),
    db.select().from(pengurusDkm).where(eq(pengurusDkm.masjidId, masjidId)),
    db.select().from(programDonasi).where(eq(programDonasi.masjidId, masjidId)),
    db.select().from(kajianArsip).where(eq(kajianArsip.masjidId, masjidId)),
    db.select().from(acaraDaftar).where(eq(acaraDaftar.masjidId, masjidId)),
    db.select().from(acaraPeserta).where(eq(acaraPeserta.masjidId, masjidId)),
    db
      .select()
      .from(mustahikDirektori)
      .where(eq(mustahikDirektori.masjidId, masjidId)),
    db.select().from(donaturTetap).where(eq(donaturTetap.masjidId, masjidId)),
    db.select().from(ruanganMasjid).where(eq(ruanganMasjid.masjidId, masjidId)),
    db
      .select()
      .from(ruanganBooking)
      .where(eq(ruanganBooking.masjidId, masjidId)),
  ])

  const serialisasi = <T>(rows: T[]) =>
    JSON.parse(JSON.stringify(rows)) as Array<Record<string, unknown>>

  const backup: BackupMasjidV1 = {
    versi: 1,
    dieksportPada: new Date().toISOString(),
    masjid: {
      nama: m.nama,
      alamat: m.alamat,
      provinsi: m.provinsi,
      kabkota: m.kabkota,
      lat: m.lat,
      lng: m.lng,
      zonaWaktu: m.zonaWaktu,
      koreksiHijriah: m.koreksiHijriah,
      ramadanSelisihHari: m.ramadanSelisihHari,
      koreksiMenit: m.koreksiMenit,
      iqamahMenit: m.iqamahMenit,
      durasiSalatMenit: m.durasiSalatMenit,
      durasiJumatMenit: m.durasiJumatMenit,
      runningText: m.runningText,
      tampilkanKasPublik: m.tampilkanKasPublik,
      tampilkanKasSorotan: m.tampilkanKasSorotan,
      tampilkanPetugasHarianTv: m.tampilkanPetugasHarianTv,
      tampilkanWakafPublik: m.tampilkanWakafPublik,
      tampilkanTerjemahanMurottal: m.tampilkanTerjemahanMurottal,
      murottalPutarKarousel: m.murottalPutarKarousel,
      tema: m.tema,
      fotoLatarUrl: m.fotoLatarUrl,
      qrisUrl: m.qrisUrl,
      qrisPenerima: m.qrisPenerima,
      qrisAjakan: m.qrisAjakan,
      qrisTampil: m.qrisTampil,
      temaThumbnails: m.temaThumbnails,
      bunyiPengingat: m.bunyiPengingat,
      suaraPengumuman: m.suaraPengumuman,
      audioTarhimUrl: m.audioTarhimUrl,
      audioTarhimMenitSebelum: m.audioTarhimMenitSebelum,
      audioTarhimWaktu: m.audioTarhimWaktu,
      kecepatanTicker: m.kecepatanTicker,
    },
    data: {
      petugasJumat: serialisasi(petugasJumatRows),
      agenda: serialisasi(agendaRows),
      tayangan: serialisasi(tayanganRows),
      pengumuman: serialisasi(pengumumanRows),
      siaran: serialisasi(siaranRows),
      kasPos: serialisasi(kasPosRows),
      kasKategori: serialisasi(kasKategoriRows),
      kasTransaksi: serialisasi(kasTransaksiRows),
      inventarisBarang: serialisasi(inventarisBarangRows),
      inventarisPeminjaman: serialisasi(inventarisPeminjamanRows),
      inventarisPerawatan: serialisasi(inventarisPerawatanRows),
      zakatPeriode: serialisasi(zakatPeriodeRows),
      zakatTerima: serialisasi(zakatTerimaRows),
      zakatSalur: serialisasi(zakatSalurRows),
      kurbanPeriode: serialisasi(kurbanPeriodeRows),
      kurbanHewan: serialisasi(kurbanHewanRows),
      kurbanPeserta: serialisasi(kurbanPesertaRows),
      kurbanDistribusi: serialisasi(kurbanDistribusiRows),
      petugasHarianPola: serialisasi(petugasHarianPolaRows),
      petugasHarianKhusus: serialisasi(petugasHarianKhususRows),
      piketMarbot: serialisasi(piketMarbotRows),
      piketLog: serialisasi(piketLogRows),
      pengurusDkm: serialisasi(pengurusDkmRows),
      programDonasi: serialisasi(programDonasiRows),
      kajianArsip: serialisasi(kajianArsipRows),
      acaraDaftar: serialisasi(acaraDaftarRows),
      acaraPeserta: serialisasi(acaraPesertaRows),
      mustahikDirektori: serialisasi(mustahikDirektoriRows),
      donaturTetap: serialisasi(donaturTetapRows),
      ruanganMasjid: serialisasi(ruanganMasjidRows),
      ruanganBooking: serialisasi(ruanganBookingRows),
    },
  }

  return { slug: m.slug, backup }
}

export async function pulihkanBackupMasjid(
  db: Db,
  masjidId: number,
  input: unknown,
): Promise<{ dipulihkan: Record<string, number> }> {
  const parsed = SkemaBackupMasjid.parse(input)
  const { masjid: m, data } = parsed
  const ringkas: Record<string, number> = {}

  await db.transaction(async (tx) => {
    await tx
      .update(masjid)
      .set({
        nama: m.nama,
        alamat: m.alamat,
        provinsi: m.provinsi ?? null,
        kabkota: m.kabkota ?? null,
        lat: m.lat,
        lng: m.lng,
        zonaWaktu: m.zonaWaktu,
        ...(m.koreksiHijriah !== undefined
          ? { koreksiHijriah: m.koreksiHijriah }
          : {}),
        ...(m.ramadanSelisihHari !== undefined
          ? { ramadanSelisihHari: m.ramadanSelisihHari }
          : {}),
        ...(m.koreksiMenit !== undefined
          ? { koreksiMenit: m.koreksiMenit }
          : {}),
        ...(m.iqamahMenit !== undefined ? { iqamahMenit: m.iqamahMenit } : {}),
        ...(m.durasiSalatMenit !== undefined
          ? { durasiSalatMenit: m.durasiSalatMenit }
          : {}),
        ...(m.durasiJumatMenit !== undefined
          ? { durasiJumatMenit: m.durasiJumatMenit }
          : {}),
        ...(m.runningText !== undefined ? { runningText: m.runningText } : {}),
        ...(m.tampilkanKasPublik !== undefined
          ? { tampilkanKasPublik: m.tampilkanKasPublik }
          : {}),
        ...(m.tampilkanKasSorotan !== undefined
          ? { tampilkanKasSorotan: m.tampilkanKasSorotan }
          : {}),
        ...(m.tampilkanPetugasHarianTv !== undefined
          ? { tampilkanPetugasHarianTv: m.tampilkanPetugasHarianTv }
          : {}),
        ...(m.tampilkanWakafPublik !== undefined
          ? { tampilkanWakafPublik: m.tampilkanWakafPublik }
          : {}),
        ...(m.tampilkanTerjemahanMurottal !== undefined
          ? { tampilkanTerjemahanMurottal: m.tampilkanTerjemahanMurottal }
          : {}),
        ...(m.murottalPutarKarousel !== undefined
          ? { murottalPutarKarousel: m.murottalPutarKarousel }
          : {}),
        ...(m.tema !== undefined ? { tema: m.tema } : {}),
        ...(m.fotoLatarUrl !== undefined
          ? { fotoLatarUrl: m.fotoLatarUrl }
          : {}),
        ...(m.qrisUrl !== undefined ? { qrisUrl: m.qrisUrl } : {}),
        ...(m.qrisPenerima !== undefined
          ? { qrisPenerima: m.qrisPenerima }
          : {}),
        ...(m.qrisAjakan !== undefined ? { qrisAjakan: m.qrisAjakan } : {}),
        ...(m.qrisTampil !== undefined ? { qrisTampil: m.qrisTampil } : {}),
        ...(m.temaThumbnails !== undefined
          ? { temaThumbnails: m.temaThumbnails }
          : {}),
        ...(m.bunyiPengingat !== undefined
          ? { bunyiPengingat: m.bunyiPengingat }
          : {}),
        ...(m.suaraPengumuman !== undefined
          ? { suaraPengumuman: m.suaraPengumuman }
          : {}),
        ...(m.audioTarhimUrl !== undefined
          ? { audioTarhimUrl: m.audioTarhimUrl }
          : {}),
        ...(m.audioTarhimMenitSebelum !== undefined
          ? { audioTarhimMenitSebelum: m.audioTarhimMenitSebelum }
          : {}),
        ...(m.audioTarhimWaktu !== undefined
          ? { audioTarhimWaktu: m.audioTarhimWaktu }
          : {}),
        ...(m.kecepatanTicker !== undefined
          ? { kecepatanTicker: m.kecepatanTicker }
          : {}),
      })
      .where(eq(masjid.id, masjidId))

    // Hapus data operasional lama milik masjid ini (anak -> induk)
    await tx.delete(ruanganBooking).where(eq(ruanganBooking.masjidId, masjidId))
    await tx.delete(ruanganMasjid).where(eq(ruanganMasjid.masjidId, masjidId))
    await tx.delete(donaturTetap).where(eq(donaturTetap.masjidId, masjidId))
    await tx
      .delete(mustahikDirektori)
      .where(eq(mustahikDirektori.masjidId, masjidId))
    await tx.delete(acaraPeserta).where(eq(acaraPeserta.masjidId, masjidId))
    await tx.delete(acaraDaftar).where(eq(acaraDaftar.masjidId, masjidId))
    await tx.delete(kajianArsip).where(eq(kajianArsip.masjidId, masjidId))
    await tx.delete(programDonasi).where(eq(programDonasi.masjidId, masjidId))
    await tx.delete(pengurusDkm).where(eq(pengurusDkm.masjidId, masjidId))
    await tx.delete(piketLog).where(eq(piketLog.masjidId, masjidId))
    await tx.delete(piketMarbot).where(eq(piketMarbot.masjidId, masjidId))
    await tx
      .delete(petugasHarianKhusus)
      .where(eq(petugasHarianKhusus.masjidId, masjidId))
    await tx
      .delete(petugasHarianPola)
      .where(eq(petugasHarianPola.masjidId, masjidId))
    await tx
      .delete(kurbanDistribusi)
      .where(eq(kurbanDistribusi.masjidId, masjidId))
    await tx.delete(kurbanPeserta).where(eq(kurbanPeserta.masjidId, masjidId))
    await tx.delete(kurbanHewan).where(eq(kurbanHewan.masjidId, masjidId))
    await tx.delete(kurbanPeriode).where(eq(kurbanPeriode.masjidId, masjidId))
    await tx.delete(zakatSalur).where(eq(zakatSalur.masjidId, masjidId))
    await tx.delete(zakatTerima).where(eq(zakatTerima.masjidId, masjidId))
    await tx.delete(zakatPeriode).where(eq(zakatPeriode.masjidId, masjidId))
    await tx
      .delete(inventarisPerawatan)
      .where(eq(inventarisPerawatan.masjidId, masjidId))
    await tx
      .delete(inventarisPeminjaman)
      .where(eq(inventarisPeminjaman.masjidId, masjidId))
    await tx
      .delete(inventarisBarang)
      .where(eq(inventarisBarang.masjidId, masjidId))
    await tx.execute(
      sql`ALTER TABLE "kas_transaksi" DISABLE TRIGGER "kas_transaksi_tak_berubah"`,
    )
    try {
      await tx.delete(kasTransaksi).where(eq(kasTransaksi.masjidId, masjidId))
    } finally {
      await tx.execute(
        sql`ALTER TABLE "kas_transaksi" ENABLE TRIGGER "kas_transaksi_tak_berubah"`,
      )
    }
    await tx.delete(kasKategori).where(eq(kasKategori.masjidId, masjidId))
    await tx.delete(kasPos).where(eq(kasPos.masjidId, masjidId))
    await tx.delete(siaran).where(eq(siaran.masjidId, masjidId))
    await tx.delete(pengumuman).where(eq(pengumuman.masjidId, masjidId))
    await tx.delete(tayangan).where(eq(tayangan.masjidId, masjidId))
    await tx.delete(agenda).where(eq(agenda.masjidId, masjidId))
    await tx.delete(petugasJumat).where(eq(petugasJumat.masjidId, masjidId))

    if (data.petugasJumat.length > 0) {
      await tx
        .insert(petugasJumat)
        .values(
          data.petugasJumat.map((r) =>
            siapkanBaris<typeof petugasJumat.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.petugasJumat = data.petugasJumat.length

    if (data.agenda.length > 0) {
      await tx
        .insert(agenda)
        .values(
          data.agenda.map((r) =>
            siapkanBaris<typeof agenda.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.agenda = data.agenda.length

    if (data.tayangan.length > 0) {
      await tx
        .insert(tayangan)
        .values(
          data.tayangan.map((r) =>
            siapkanBaris<typeof tayangan.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.tayangan = data.tayangan.length

    if (data.pengumuman.length > 0) {
      await tx
        .insert(pengumuman)
        .values(
          data.pengumuman.map((r) =>
            siapkanBaris<typeof pengumuman.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.pengumuman = data.pengumuman.length

    if (data.siaran.length > 0) {
      await tx
        .insert(siaran)
        .values(
          data.siaran.map((r) =>
            siapkanBaris<typeof siaran.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.siaran = data.siaran.length

    const mapPos = new Map<number, number>()
    for (const r of data.kasPos) {
      const [inserted] = await tx
        .insert(kasPos)
        .values(siapkanBaris<typeof kasPos.$inferInsert>(r, masjidId))
        .returning({ id: kasPos.id })
      if (inserted && typeof r.id === 'number') mapPos.set(r.id, inserted.id)
    }
    ringkas.kasPos = data.kasPos.length

    const mapKat = new Map<number, number>()
    for (const r of data.kasKategori) {
      const [inserted] = await tx
        .insert(kasKategori)
        .values(siapkanBaris<typeof kasKategori.$inferInsert>(r, masjidId))
        .returning({ id: kasKategori.id })
      if (inserted && typeof r.id === 'number') mapKat.set(r.id, inserted.id)
    }
    ringkas.kasKategori = data.kasKategori.length

    let jumlahTx = 0
    for (const r of data.kasTransaksi) {
      const posBaru =
        typeof r.posId === 'number' ? mapPos.get(r.posId) : undefined
      if (!posBaru) continue
      await tx.insert(kasTransaksi).values(
        siapkanBaris<typeof kasTransaksi.$inferInsert>(r, masjidId, {
          id: crypto.randomUUID(),
          posId: posBaru,
          posTujuanId:
            typeof r.posTujuanId === 'number'
              ? (mapPos.get(r.posTujuanId) ?? null)
              : null,
          kategoriId:
            typeof r.kategoriId === 'number'
              ? (mapKat.get(r.kategoriId) ?? null)
              : null,
        }),
      )
      jumlahTx++
    }
    ringkas.kasTransaksi = jumlahTx

    const mapBarang = new Map<number, number>()
    for (const r of data.inventarisBarang) {
      const [inserted] = await tx
        .insert(inventarisBarang)
        .values(siapkanBaris<typeof inventarisBarang.$inferInsert>(r, masjidId))
        .returning({ id: inventarisBarang.id })
      if (inserted && typeof r.id === 'number') {
        mapBarang.set(r.id, inserted.id)
      }
    }
    ringkas.inventarisBarang = data.inventarisBarang.length

    for (const r of data.inventarisPeminjaman) {
      const bBaru =
        typeof r.barangId === 'number' ? mapBarang.get(r.barangId) : undefined
      if (!bBaru) continue
      await tx.insert(inventarisPeminjaman).values(
        siapkanBaris<typeof inventarisPeminjaman.$inferInsert>(r, masjidId, {
          barangId: bBaru,
        }),
      )
    }

    for (const r of data.inventarisPerawatan) {
      const bBaru =
        typeof r.barangId === 'number' ? mapBarang.get(r.barangId) : undefined
      if (!bBaru) continue
      await tx.insert(inventarisPerawatan).values(
        siapkanBaris<typeof inventarisPerawatan.$inferInsert>(r, masjidId, {
          barangId: bBaru,
        }),
      )
    }

    const mapZakat = new Map<number, number>()
    for (const r of data.zakatPeriode) {
      const [inserted] = await tx
        .insert(zakatPeriode)
        .values(siapkanBaris<typeof zakatPeriode.$inferInsert>(r, masjidId))
        .returning({ id: zakatPeriode.id })
      if (inserted && typeof r.id === 'number') mapZakat.set(r.id, inserted.id)
    }
    ringkas.zakatPeriode = data.zakatPeriode.length

    for (const r of data.zakatTerima) {
      const pBaru =
        typeof r.periodeId === 'number' ? mapZakat.get(r.periodeId) : undefined
      if (!pBaru) continue
      await tx.insert(zakatTerima).values(
        siapkanBaris<typeof zakatTerima.$inferInsert>(r, masjidId, {
          periodeId: pBaru,
        }),
      )
    }

    for (const r of data.zakatSalur) {
      const pBaru =
        typeof r.periodeId === 'number' ? mapZakat.get(r.periodeId) : undefined
      if (!pBaru) continue
      await tx.insert(zakatSalur).values(
        siapkanBaris<typeof zakatSalur.$inferInsert>(r, masjidId, {
          periodeId: pBaru,
        }),
      )
    }

    const mapKurban = new Map<number, number>()
    for (const r of data.kurbanPeriode) {
      const [inserted] = await tx
        .insert(kurbanPeriode)
        .values(siapkanBaris<typeof kurbanPeriode.$inferInsert>(r, masjidId))
        .returning({ id: kurbanPeriode.id })
      if (inserted && typeof r.id === 'number') {
        mapKurban.set(r.id, inserted.id)
      }
    }
    ringkas.kurbanPeriode = data.kurbanPeriode.length

    const mapHewan = new Map<number, number>()
    for (const r of data.kurbanHewan) {
      const pBaru =
        typeof r.periodeId === 'number' ? mapKurban.get(r.periodeId) : undefined
      if (!pBaru) continue
      const [inserted] = await tx
        .insert(kurbanHewan)
        .values(
          siapkanBaris<typeof kurbanHewan.$inferInsert>(r, masjidId, {
            periodeId: pBaru,
          }),
        )
        .returning({ id: kurbanHewan.id })
      if (inserted && typeof r.id === 'number') mapHewan.set(r.id, inserted.id)
    }

    for (const r of data.kurbanPeserta) {
      const pBaru =
        typeof r.periodeId === 'number' ? mapKurban.get(r.periodeId) : undefined
      const hBaru =
        typeof r.hewanId === 'number' ? mapHewan.get(r.hewanId) : undefined
      if (!pBaru || !hBaru) continue
      await tx.insert(kurbanPeserta).values(
        siapkanBaris<typeof kurbanPeserta.$inferInsert>(r, masjidId, {
          periodeId: pBaru,
          hewanId: hBaru,
        }),
      )
    }

    for (const r of data.kurbanDistribusi) {
      const pBaru =
        typeof r.periodeId === 'number' ? mapKurban.get(r.periodeId) : undefined
      if (!pBaru) continue
      await tx.insert(kurbanDistribusi).values(
        siapkanBaris<typeof kurbanDistribusi.$inferInsert>(r, masjidId, {
          periodeId: pBaru,
        }),
      )
    }

    if (data.petugasHarianPola.length > 0) {
      await tx
        .insert(petugasHarianPola)
        .values(
          data.petugasHarianPola.map((r) =>
            siapkanBaris<typeof petugasHarianPola.$inferInsert>(r, masjidId),
          ),
        )
    }

    if (data.petugasHarianKhusus.length > 0) {
      await tx
        .insert(petugasHarianKhusus)
        .values(
          data.petugasHarianKhusus.map((r) =>
            siapkanBaris<typeof petugasHarianKhusus.$inferInsert>(r, masjidId),
          ),
        )
    }

    const mapPiket = new Map<number, number>()
    for (const r of data.piketMarbot) {
      const [inserted] = await tx
        .insert(piketMarbot)
        .values(siapkanBaris<typeof piketMarbot.$inferInsert>(r, masjidId))
        .returning({ id: piketMarbot.id })
      if (inserted && typeof r.id === 'number') mapPiket.set(r.id, inserted.id)
    }

    for (const r of data.piketLog) {
      const pBaru =
        typeof r.piketId === 'number' ? mapPiket.get(r.piketId) : undefined
      if (!pBaru) continue
      await tx.insert(piketLog).values(
        siapkanBaris<typeof piketLog.$inferInsert>(r, masjidId, {
          piketId: pBaru,
        }),
      )
    }

    if (data.pengurusDkm.length > 0) {
      await tx
        .insert(pengurusDkm)
        .values(
          data.pengurusDkm.map((r) =>
            siapkanBaris<typeof pengurusDkm.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.pengurusDkm = data.pengurusDkm.length

    if (data.programDonasi.length > 0) {
      await tx.insert(programDonasi).values(
        data.programDonasi.map((r) =>
          siapkanBaris<typeof programDonasi.$inferInsert>(r, masjidId, {
            kasPosId:
              typeof r.kasPosId === 'number'
                ? (mapPos.get(r.kasPosId) ?? null)
                : null,
          }),
        ),
      )
    }
    ringkas.programDonasi = data.programDonasi.length

    if (data.kajianArsip.length > 0) {
      await tx
        .insert(kajianArsip)
        .values(
          data.kajianArsip.map((r) =>
            siapkanBaris<typeof kajianArsip.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.kajianArsip = data.kajianArsip.length

    const mapAcara = new Map<number, number>()
    for (const r of data.acaraDaftar) {
      const [inserted] = await tx
        .insert(acaraDaftar)
        .values(siapkanBaris<typeof acaraDaftar.$inferInsert>(r, masjidId))
        .returning({ id: acaraDaftar.id })
      if (inserted && typeof r.id === 'number') mapAcara.set(r.id, inserted.id)
    }
    ringkas.acaraDaftar = data.acaraDaftar.length

    for (const r of data.acaraPeserta) {
      const aBaru =
        typeof r.acaraId === 'number' ? mapAcara.get(r.acaraId) : undefined
      if (!aBaru) continue
      await tx.insert(acaraPeserta).values(
        siapkanBaris<typeof acaraPeserta.$inferInsert>(r, masjidId, {
          acaraId: aBaru,
        }),
      )
    }

    if (data.mustahikDirektori.length > 0) {
      await tx
        .insert(mustahikDirektori)
        .values(
          data.mustahikDirektori.map((r) =>
            siapkanBaris<typeof mustahikDirektori.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.mustahikDirektori = data.mustahikDirektori.length

    if (data.donaturTetap.length > 0) {
      await tx
        .insert(donaturTetap)
        .values(
          data.donaturTetap.map((r) =>
            siapkanBaris<typeof donaturTetap.$inferInsert>(r, masjidId),
          ),
        )
    }
    ringkas.donaturTetap = data.donaturTetap.length

    const mapRuangan = new Map<number, number>()
    for (const r of data.ruanganMasjid) {
      const [inserted] = await tx
        .insert(ruanganMasjid)
        .values(siapkanBaris<typeof ruanganMasjid.$inferInsert>(r, masjidId))
        .returning({ id: ruanganMasjid.id })
      if (inserted && typeof r.id === 'number') {
        mapRuangan.set(r.id, inserted.id)
      }
    }
    ringkas.ruanganMasjid = data.ruanganMasjid.length

    for (const r of data.ruanganBooking) {
      const rBaru =
        typeof r.ruanganId === 'number'
          ? mapRuangan.get(r.ruanganId)
          : undefined
      if (!rBaru) continue
      await tx.insert(ruanganBooking).values(
        siapkanBaris<typeof ruanganBooking.$inferInsert>(r, masjidId, {
          ruanganId: rBaru,
        }),
      )
    }
    ringkas.ruanganBooking = data.ruanganBooking.length
  })

  return { dipulihkan: ringkas }
}
