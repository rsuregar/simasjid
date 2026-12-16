import { and, asc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import type { Siaran } from '#/lib/db/schema'
import { siaran } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import type { ItemPlaylist } from '#/lib/siaran/playlist'
import { ekstrakIdYoutube } from '#/lib/siaran/youtube'
import {
  jamDiZona,
  keEpoch,
  tambahHari,
  tanggalDiZona,
} from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import { pastikanPeran, segarkanDefault } from './aksi'
import type { DepsAksi, PenggunaSesi } from './aksi'
import { SkemaSiaran } from './skema-m3'

const MS_HARI = 86_400_000
const RENTANG_CEK_BENTROK_HARI = 35

const SkemaId = z
  .number()
  .int()
  .positive('ID harus berupa bilangan bulat positif')

const SkemaUbahAktif = z.object({
  id: SkemaId,
  aktif: z.boolean(),
})

export type KejadianSiaran = {
  id: number
  jenis: 'youtube' | 'murottal'
  judul: string
  pemateri: string | null
  videoId: string | null
  url: string | null
  isSiaranLangsung: boolean
  qari: string | null
  qariNama: string | null
  suratNomor: number | null
  suratNama: string | null
  daftar: ItemPlaylist[]
  mulai: Date
  selesai: Date
}

export type KandidatBentrokSiaran = {
  id?: number
  mulai: Date
  selesai: Date
  berulang: 'tidak' | 'harian' | 'mingguan'
  berulangSampai: string | null
}

type BarisEkspansi = {
  id: number
  jenis: string
  judul: string
  pemateri: string | null
  videoId: string | null
  url: string | null
  isSiaranLangsung: boolean
  qari: string | null
  qariNama: string | null
  suratNomor: number | null
  suratNama: string | null
  daftar: ItemPlaylist[]
  mulai: Date
  selesai: Date
  berulang: string
  berulangSampai: string | null
}

function hariPekan(tanggal: string): number {
  return new Date(`${tanggal}T12:00:00Z`).getUTCDay()
}

function selisihHariKalender(dari: string, sampai: string): number {
  const awal = Date.parse(`${dari}T00:00:00Z`)
  const akhir = Date.parse(`${sampai}T00:00:00Z`)
  return Math.floor((akhir - awal) / MS_HARI)
}

function ekspansiBarisSiaran(
  row: BarisEkspansi,
  dariTanggal: string,
  sampaiTanggal: string,
  zona: ZonaWaktu,
): KejadianSiaran[] {
  if (sampaiTanggal < dariTanggal) return []

  const windowStartMs = keEpoch(dariTanggal, '00:00:00', zona)
  const windowEndMs = keEpoch(tambahHari(sampaiTanggal, 1), '00:00:00', zona)
  const jenis = row.jenis as 'youtube' | 'murottal'

  const buatItem = (mulai: Date, selesai: Date): KejadianSiaran => ({
    id: row.id,
    jenis,
    judul: row.judul,
    pemateri: row.pemateri,
    videoId: row.videoId,
    url: row.url,
    isSiaranLangsung: row.isSiaranLangsung,
    qari: row.qari,
    qariNama: row.qariNama,
    suratNomor: row.suratNomor,
    suratNama: row.suratNama,
    daftar: row.daftar,
    mulai,
    selesai,
  })

  if (row.berulang === 'tidak') {
    if (
      row.selesai.getTime() > windowStartMs &&
      row.mulai.getTime() < windowEndMs
    ) {
      return [buatItem(row.mulai, row.selesai)]
    }
    return []
  }

  const tglMulaiAwal = tanggalDiZona(row.mulai.getTime(), zona)
  const jamMulai = jamDiZona(row.mulai.getTime(), zona)
  const durasiMs = row.selesai.getTime() - row.mulai.getTime()
  const hariTarget = hariPekan(tglMulaiAwal)

  // Mulai 1 hari sebelum dariTanggal agar siaran lintas tengah malam tetap tertangkap.
  const scanDari = tambahHari(dariTanggal, -1)
  const jumlahHari = selisihHariKalender(scanDari, sampaiTanggal) + 1
  const hasil: KejadianSiaran[] = []

  for (let i = 0; i < jumlahHari; i++) {
    const tgl = tambahHari(scanDari, i)
    if (tgl < tglMulaiAwal) continue
    if (row.berulangSampai && tgl > row.berulangSampai) continue
    if (row.berulang === 'mingguan' && hariPekan(tgl) !== hariTarget) continue

    const occMulaiMs = keEpoch(tgl, jamMulai, zona)
    const occSelesaiMs = occMulaiMs + durasiMs
    if (occSelesaiMs > windowStartMs && occMulaiMs < windowEndMs) {
      hasil.push(buatItem(new Date(occMulaiMs), new Date(occSelesaiMs)))
    }
  }

  return hasil
}

/**
 * Ekspansi kejadian siaran aktif dalam rentang tanggal inklusif `[dariTanggal, sampaiTanggal]`.
 */
export function kejadianSiaranDalamRentang(
  rows: Siaran[],
  dariTanggal: string,
  sampaiTanggal: string,
  zona: ZonaWaktu,
): KejadianSiaran[] {
  const hasil: KejadianSiaran[] = []
  for (const row of rows) {
    if (row.dihapusPada !== null || !row.aktif) continue
    hasil.push(...ekspansiBarisSiaran(row, dariTanggal, sampaiTanggal, zona))
  }
  hasil.sort(
    (a, b) => a.mulai.getTime() - b.mulai.getTime() || a.id - b.id,
  )
  return hasil
}

/**
 * Ekspansi kejadian siaran aktif untuk jendela TV (`hariIni` + `jendelaHari - 1` hari).
 */
export function siaranDalamJendela(
  rows: Siaran[],
  hariIni: string,
  zona: ZonaWaktu,
  jendelaHari = 2,
): KejadianSiaran[] {
  if (jendelaHari <= 0) return []
  return kejadianSiaranDalamRentang(
    rows,
    hariIni,
    tambahHari(hariIni, jendelaHari - 1),
    zona,
  )
}

function jendelaCekBentrok(
  kandidat: KandidatBentrokSiaran,
  baris: Siaran,
  zona: ZonaWaktu,
): { dari: string; sampai: string } | null {
  if (kandidat.berulang === 'tidak') {
    const tglMulai = tanggalDiZona(kandidat.mulai.getTime(), zona)
    const tglSelesai = tanggalDiZona(kandidat.selesai.getTime(), zona)
    return { dari: tambahHari(tglMulai, -1), sampai: tglSelesai }
  }

  if (baris.berulang === 'tidak') {
    const tglMulai = tanggalDiZona(baris.mulai.getTime(), zona)
    const tglSelesai = tanggalDiZona(baris.selesai.getTime(), zona)
    return { dari: tambahHari(tglMulai, -1), sampai: tglSelesai }
  }

  const cStart = tanggalDiZona(kandidat.mulai.getTime(), zona)
  const eStart = tanggalDiZona(baris.mulai.getTime(), zona)
  const maxStart = cStart > eStart ? cStart : eStart

  const cEnd = kandidat.berulangSampai
  const eEnd = baris.berulangSampai
  const minEnd =
    cEnd && eEnd ? (cEnd < eEnd ? cEnd : eEnd) : (cEnd ?? eEnd ?? null)

  if (minEnd !== null && minEnd < maxStart) {
    return null
  }

  const batasRentang = tambahHari(maxStart, RENTANG_CEK_BENTROK_HARI)
  const sampai =
    minEnd !== null && minEnd < batasRentang ? minEnd : batasRentang

  return {
    dari: tambahHari(maxStart, -1),
    sampai,
  }
}

/**
 * Periksa apakah kandidat bertabrakan dengan siaran aktif lain (termasuk perulangan harian/mingguan).
 * Mengembalikan baris siaran yang bertabrakan pertama, atau `null` bila aman.
 */
export function deteksiBentrokSiaran(
  kandidat: KandidatBentrokSiaran,
  daftarSiaran: Siaran[],
  zona: ZonaWaktu,
): Siaran | null {
  const kandidatBaris: BarisEkspansi = {
    id: kandidat.id ?? 0,
    jenis: 'youtube',
    judul: '',
    pemateri: null,
    videoId: null,
    url: null,
    isSiaranLangsung: false,
    qari: null,
    qariNama: null,
    suratNomor: null,
    suratNama: null,
    daftar: [],
    mulai: kandidat.mulai,
    selesai: kandidat.selesai,
    berulang: kandidat.berulang,
    berulangSampai: kandidat.berulangSampai,
  }

  for (const baris of daftarSiaran) {
    if (baris.dihapusPada !== null || !baris.aktif) continue
    if (kandidat.id !== undefined && baris.id === kandidat.id) continue

    const jendela = jendelaCekBentrok(kandidat, baris, zona)
    if (!jendela) continue

    const occKandidat = ekspansiBarisSiaran(
      kandidatBaris,
      jendela.dari,
      jendela.sampai,
      zona,
    )
    if (occKandidat.length === 0) continue

    const occBaris = ekspansiBarisSiaran(baris, jendela.dari, jendela.sampai, zona)
    for (const a of occKandidat) {
      for (const b of occBaris) {
        if (
          a.mulai.getTime() < b.selesai.getTime() &&
          b.mulai.getTime() < a.selesai.getTime()
        ) {
          return baris
        }
      }
    }
  }

  return null
}

export async function daftarSiaran(db: Db, masjidId: number = 1) {
  return db
    .select()
    .from(siaran)
    .where(and(eq(siaran.masjidId, masjidId), isNull(siaran.dihapusPada)))
    .orderBy(asc(siaran.mulai), asc(siaran.id))
}

export async function simpanSiaran(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaSiaran.parse(input)

  if (data.id !== undefined) {
    const [ada] = await db
      .select({ id: siaran.id })
      .from(siaran)
      .where(
        and(
          eq(siaran.id, data.id),
          eq(siaran.masjidId, masjidId),
          isNull(siaran.dihapusPada),
        ),
      )
    if (!ada) {
      throw new Error('Siaran tidak ditemukan')
    }
  }

  const m = await bacaMasjid(db, masjidId)
  const zona = (m?.zonaWaktu as ZonaWaktu | undefined) ?? 'Asia/Makassar'
  const berulangSampai = data.berulang !== 'tidak' ? data.berulangSampai : null

  if (data.aktif) {
    const aktifLain = await db
      .select()
      .from(siaran)
      .where(
        and(
          eq(siaran.masjidId, masjidId),
          isNull(siaran.dihapusPada),
          eq(siaran.aktif, true),
        ),
      )

    const bentrok = deteksiBentrokSiaran(
      {
        id: data.id,
        mulai: data.mulai,
        selesai: data.selesai,
        berulang: data.berulang,
        berulangSampai,
      },
      aktifLain,
      zona,
    )
    if (bentrok) {
      throw new Error(`Jadwal siaran bertabrakan dengan "${bentrok.judul}"`)
    }
  }

  const daftar: ItemPlaylist[] =
    data.jenis === 'youtube'
      ? data.daftar.map((it) => ({
          videoId: ekstrakIdYoutube(it.videoId ?? '') ?? undefined,
          judul: it.judul || undefined,
        }))
      : data.daftar.map((it) => ({
          suratNomor: it.suratNomor,
          suratNama: it.suratNama || undefined,
        }))
  const pertama = daftar.at(0)

  const videoId =
    data.jenis === 'youtube'
      ? (pertama?.videoId ?? ekstrakIdYoutube(data.videoId || data.url || ''))
      : null

  let urlTersimpan = data.url
  if (
    data.jenis === 'murottal' &&
    !urlTersimpan &&
    daftar.length === 0 &&
    data.suratNomor &&
    data.qari
  ) {
    try {
      const { ambilInfoMurottal } = await import('#/lib/equran/ayat-doa')
      const info = await ambilInfoMurottal(data.suratNomor, data.qari)
      urlTersimpan = info.audioUrl
    } catch {
      // Abaikan bila offline; akan dicoba ulang saat buatSnapshot.
    }
  }

  const nilai = {
    jenis: data.jenis,
    judul: data.judul,
    pemateri: data.pemateri,
    videoId,
    url: urlTersimpan,
    isSiaranLangsung: data.jenis === 'youtube' ? data.isSiaranLangsung : false,
    qari: data.jenis === 'murottal' ? data.qari : null,
    qariNama: data.jenis === 'murottal' ? data.qariNama : null,
    suratNomor:
      data.jenis === 'murottal'
        ? (pertama?.suratNomor ?? data.suratNomor)
        : null,
    suratNama:
      data.jenis === 'murottal'
        ? (pertama?.suratNama ?? data.suratNama)
        : null,
    daftar,
    mulai: data.mulai,
    selesai: data.selesai,
    berulang: data.berulang,
    berulangSampai,
    aktif: data.aktif,
  }

  let baris: Siaran
  if (data.id !== undefined) {
    const hasil = await db
      .update(siaran)
      .set(nilai)
      .where(
        and(
          eq(siaran.id, data.id),
          eq(siaran.masjidId, masjidId),
          isNull(siaran.dihapusPada),
        ),
      )
      .returning()
    const updated = hasil.at(0)
    if (!updated) {
      throw new Error('Siaran tidak ditemukan')
    }
    baris = updated
  } else {
    const [baru] = await db
      .insert(siaran)
      .values({ ...nilai, masjidId })
      .returning()
    baris = baru
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function ubahAktifSiaran(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const { id, aktif } = SkemaUbahAktif.parse(input)

  const [ada] = await db
    .select()
    .from(siaran)
    .where(
      and(
        eq(siaran.id, id),
        eq(siaran.masjidId, masjidId),
        isNull(siaran.dihapusPada),
      ),
    )
  if (!ada) {
    throw new Error('Siaran tidak ditemukan')
  }

  if (aktif) {
    const m = await bacaMasjid(db, masjidId)
    const zona = (m?.zonaWaktu as ZonaWaktu | undefined) ?? 'Asia/Makassar'
    const aktifLain = await db
      .select()
      .from(siaran)
      .where(
        and(
          eq(siaran.masjidId, masjidId),
          isNull(siaran.dihapusPada),
          eq(siaran.aktif, true),
        ),
      )

    const bentrok = deteksiBentrokSiaran(
      {
        id: ada.id,
        mulai: ada.mulai,
        selesai: ada.selesai,
        berulang: ada.berulang as 'tidak' | 'harian' | 'mingguan',
        berulangSampai: ada.berulangSampai,
      },
      aktifLain,
      zona,
    )
    if (bentrok) {
      throw new Error(`Jadwal siaran bertabrakan dengan "${bentrok.judul}"`)
    }
  }

  const [baris] = await db
    .update(siaran)
    .set({ aktif })
    .where(
      and(
        eq(siaran.id, id),
        eq(siaran.masjidId, masjidId),
        isNull(siaran.dihapusPada),
      ),
    )
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function hapusSiaran(
  db: Db,
  pengguna: PenggunaSesi | null,
  id: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'editor')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const validId = SkemaId.parse(id)
  await db
    .update(siaran)
    .set({ dihapusPada: new Date(deps?.nowMs ?? Date.now()) })
    .where(
      and(
        eq(siaran.id, validId),
        eq(siaran.masjidId, masjidId),
        isNull(siaran.dihapusPada),
      ),
    )

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}
