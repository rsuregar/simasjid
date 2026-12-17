import { and, eq, inArray, isNull } from 'drizzle-orm'
import { agendaDalamHari } from '#/lib/admin/aksi-m2'
import { apakahTanggalJumat } from '#/lib/admin/skema-m2'
import type { Db } from '#/lib/db/types'
import { agenda, jadwalSalat, petugasJumat } from '#/lib/db/schema'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { IqamahMenit, JadwalHari } from '#/lib/jadwal/types'
import { muatKasBeranda } from '#/lib/kas/publik'
import type { KasBeranda } from '#/lib/kas/publik'
import {
  daftarPengurusDkmPublik,
  resolvePetugasHarian,
  type PengurusDkmPublik,
  type TvPetugasHarian,
} from '#/lib/dkm/publik'
import { daftarDonasiPublik, type TvProgramDonasi } from '#/lib/donasi/publik'
import { daftarWakafPublik, type WakafPublikItem } from '#/lib/inventaris/baca'
import { bacaMasjid } from '#/lib/masjid/repo'
import type { TvAgendaItem, TvPetugasJumat } from '#/lib/tv/snapshot'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export type BerandaPublik = {
  masjid: {
    nama: string
    alamat: string
    kabkota: string | null
    zonaWaktu: ZonaWaktu
    koreksiHijriah: number
    iqamahMenit: IqamahMenit
  }
  hariIni: string
  jadwal: JadwalHari[]
  petugasJumat: TvPetugasJumat | null
  petugasHarian?: TvPetugasHarian | null
  pengurusDkm?: PengurusDkmPublik[]
  programDonasi?: TvProgramDonasi[]
  wakafPublik?: WakafPublikItem[]
  agenda: TvAgendaItem[]
  kas: KasBeranda | null
}

/**
 * Memuat data halaman beranda publik tanpa memanggil endpoint eksternal.
 * Mengembalikan `null` bila data masjid belum diatur.
 */
export async function muatBerandaPublik(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<BerandaPublik | null> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) return null

  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const besok = tambahHari(hariIni, 1)

  const [
    barisJadwal,
    kas,
    petugasHarianRes,
    pengurusDkm,
    programDonasi,
    wakafPublik,
  ] = await Promise.all([
    db
      .select()
      .from(jadwalSalat)
      .where(
        and(
          eq(jadwalSalat.masjidId, m.id),
          inArray(jadwalSalat.tanggal, [hariIni, besok]),
        ),
      ),
    muatKasBeranda(db, nowMs, m.id),
    resolvePetugasHarian(db, m.id, hariIni),
    daftarPengurusDkmPublik(db, m.id),
    daftarDonasiPublik(db, m.id),
    daftarWakafPublik(db, m.id),
  ])

  const olehTanggal = new Map(barisJadwal.map((b) => [b.tanggal, b]))
  const jadwal: JadwalHari[] = [hariIni, besok].map((tgl) => {
    const b = olehTanggal.get(tgl)
    const mentah: JadwalHari = b
      ? {
          tanggal: b.tanggal,
          imsak: b.imsak,
          subuh: b.subuh,
          terbit: b.terbit,
          dhuha: b.dhuha,
          dzuhur: b.dzuhur,
          ashar: b.ashar,
          maghrib: b.maghrib,
          isya: b.isya,
          sumber: b.sumber as JadwalHari['sumber'],
        }
      : hitungJadwal(tgl, m.lat, m.lng, zona)
    return terapkanKoreksi(mentah, m.koreksiMenit)
  })

  let jumatTanggal: string | null = null
  for (let i = 0; i < 7; i++) {
    const t = tambahHari(hariIni, i)
    if (apakahTanggalJumat(t)) {
      jumatTanggal = t
      break
    }
  }

  const petugasJumatRow = jumatTanggal
    ? ((
        await db
          .select()
          .from(petugasJumat)
          .where(
            and(
              eq(petugasJumat.masjidId, m.id),
              eq(petugasJumat.tanggal, jumatTanggal),
            ),
          )
          .limit(1)
      ).at(0) ?? null)
    : null

  const agendaRows = await db
    .select()
    .from(agenda)
    .where(
      and(
        eq(agenda.masjidId, m.id),
        isNull(agenda.dihapusPada),
        eq(agenda.tayangDiTv, true),
      ),
    )

  const agendaItems: TvAgendaItem[] = agendaDalamHari(
    agendaRows,
    hariIni,
    zona,
    nowMs,
    14,
  ).map((a) => ({
    id: a.id,
    judul: a.judul,
    mulai: a.mulai.toISOString(),
    selesai: a.selesai ? a.selesai.toISOString() : null,
    pemateri: a.pemateri,
    tempat: a.tempat,
  }))

  return {
    masjid: {
      nama: m.nama,
      alamat: m.alamat,
      kabkota: m.kabkota,
      zonaWaktu: zona,
      koreksiHijriah: m.koreksiHijriah,
      iqamahMenit: m.iqamahMenit,
    },
    hariIni,
    jadwal,
    petugasJumat: petugasJumatRow
      ? {
          tanggal: petugasJumatRow.tanggal,
          khatib: petugasJumatRow.khatib,
          imam: petugasJumatRow.imam,
          muadzin: petugasJumatRow.muadzin,
          tema: petugasJumatRow.tema,
        }
      : null,
    petugasHarian: petugasHarianRes.data,
    pengurusDkm,
    programDonasi,
    wakafPublik,
    agenda: agendaItems,
    kas,
  }
}
