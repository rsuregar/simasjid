import { redirect } from 'next/navigation'
import { punyaPeran } from '#/lib/auth/peran'
import type { Peran } from '#/lib/auth/peran'
import type { Db } from '#/lib/db/types'
import type { EquranClient, HasilSinkron } from '#/lib/jadwal/sinkron'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import {
  DAFTAR_TEMA,
  KECEPATAN_TICKER,
  SkemaJadwalPengaturan,
  SkemaKecepatanTicker,
  SkemaPengaturanSuara,
  SkemaProfilMasjid,
  SkemaTampilkanKas,
  SkemaTema,
  ZONA_WAKTU,
} from './skema'
import { SkemaFotoLatar, SkemaTemaThumbnail } from './skema-m2'
import type {
  InputJadwalPengaturan,
  InputKecepatanTicker,
  InputPengaturanSuara,
  InputProfilMasjid,
} from './skema'

export {
  DAFTAR_TEMA,
  KECEPATAN_TICKER,
  SkemaJadwalPengaturan,
  SkemaKecepatanTicker,
  SkemaPengaturanSuara,
  SkemaProfilMasjid,
  SkemaTampilkanKas,
  SkemaTema,
  ZONA_WAKTU,
}
export type {
  InputJadwalPengaturan,
  InputKecepatanTicker,
  InputPengaturanSuara,
  InputProfilMasjid,
}

export type PenggunaSesi = {
  id?: string
  nama?: string
  peran: string[]
  nonaktifPada: Date | null
  masjidId?: number
}

export type DepsAksi = {
  segarkanTv?: (masjidId?: number) => Promise<void>
  ambilUlang?: (
    db: Db,
    nowMs: number,
    client?: EquranClient,
    opsi?: { lokasiBerubah?: boolean; masjidId?: number },
  ) => Promise<HasilSinkron>
  client?: EquranClient
  nowMs?: number
  masjidId?: number
}

export function pastikanPeran(
  pengguna: PenggunaSesi | null,
  ...diizinkan: Peran[]
): void {
  if (!pengguna) redirect('/masuk')
  if (!punyaPeran(pengguna, ...diizinkan)) {
    throw new Response('Dilarang', { status: 403 })
  }
}

export async function segarkanDefault(deps?: DepsAksi, masjidId?: number) {
  const fn = deps?.segarkanTv ?? (await import('#/lib/tv/segarkan')).segarkanTv
  await fn(masjidId ?? deps?.masjidId)
}

export async function jalankanSimpanJadwalPengaturan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaJadwalPengaturan.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(
    db,
    {
      koreksiMenit: data.koreksiMenit,
      iqamahMenit: data.iqamahMenit,
      durasiSalatMenit: data.durasiSalatMenit,
      durasiJumatMenit: data.durasiJumatMenit,
      koreksiHijriah: data.koreksiHijriah,
      ramadanSelisihHari: data.ramadanSelisihHari,
    },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanProfilMasjid(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaProfilMasjid.parse(input)
  const { bacaMasjid, simpanMasjid } = await import('#/lib/masjid/repo')
  const lama = await bacaMasjid(db, masjidId)
  const lokasiBerubah =
    lama !== null &&
    (lama.provinsi !== data.provinsi ||
      lama.kabkota !== data.kabkota ||
      lama.lat !== data.lat ||
      lama.lng !== data.lng ||
      lama.zonaWaktu !== data.zonaWaktu)

  const masjid = await simpanMasjid(
    db,
    {
      nama: data.nama,
      alamat: data.alamat,
      provinsi: data.provinsi,
      kabkota: data.kabkota,
      lat: data.lat,
      lng: data.lng,
      zonaWaktu: data.zonaWaktu,
    },
    masjidId,
  )

  if (lokasiBerubah) {
    const fnAmbilUlang =
      deps?.ambilUlang ?? (await import('#/lib/jadwal/sinkron')).ambilUlang
    try {
      await fnAmbilUlang(db, deps?.nowMs ?? Date.now(), deps?.client, {
        lokasiBerubah: true,
        ...(masjidId !== 1 ? { masjidId } : {}),
      })
    } catch (err) {
      console.warn('[admin] ambil ulang setelah ubah lokasi gagal', err)
    }
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid, lokasiBerubah }
}

export async function jalankanSimpanTema(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaTema.parse(input)
  const { bacaMasjid, simpanMasjid } = await import('#/lib/masjid/repo')
  if (data.tema === 'foto') {
    const m = await bacaMasjid(db, masjidId)
    if (!m?.fotoLatarUrl?.trim()) {
      throw new Error(
        'Unggah foto latar masjid terlebih dahulu sebelum memilih tema Foto masjid sendiri',
      )
    }
  }
  const masjid = await simpanMasjid(db, { tema: data.tema }, masjidId)
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanFotoLatar(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaFotoLatar.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(
    db,
    { fotoLatarUrl: data.fotoLatarUrl },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanTemaThumbnail(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaTemaThumbnail.parse(input)
  const { bacaMasjid, simpanMasjid } = await import('#/lib/masjid/repo')
  const lama = await bacaMasjid(db, masjidId)
  const temaThumbnails = { ...(lama?.temaThumbnails ?? {}) }
  if (data.url === null) {
    delete temaThumbnails[data.tema]
  } else {
    temaThumbnails[data.tema] = data.url
  }
  const masjid = await simpanMasjid(db, { temaThumbnails }, masjidId)
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanPengaturanSuara(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaPengaturanSuara.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(
    db,
    {
      bunyiPengingat: data.bunyiPengingat,
      suaraPengumuman: data.suaraPengumuman,
      ...(data.tampilkanTerjemahanMurottal !== undefined
        ? { tampilkanTerjemahanMurottal: data.tampilkanTerjemahanMurottal }
        : {}),
      ...(data.murottalPutarKarousel !== undefined
        ? { murottalPutarKarousel: data.murottalPutarKarousel }
        : {}),
      ...(data.audioTarhimUrl !== undefined
        ? { audioTarhimUrl: data.audioTarhimUrl || null }
        : {}),
      ...(data.audioTarhimMenitSebelum !== undefined
        ? { audioTarhimMenitSebelum: data.audioTarhimMenitSebelum }
        : {}),
      ...(data.audioTarhimWaktu !== undefined
        ? { audioTarhimWaktu: data.audioTarhimWaktu }
        : {}),
    },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanKecepatanTicker(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaKecepatanTicker.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(
    db,
    {
      kecepatanTicker: data.kecepatanTicker,
    },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanTampilkanKas(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaTampilkanKas.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(
    db,
    {
      tampilkanKasPublik: data.tampilkan,
      ...(data.sorotTv !== undefined
        ? { tampilkanKasSorotan: data.tampilkan ? data.sorotTv : false }
        : {}),
    },
    masjidId,
  )
  await segarkanDefault(deps, masjidId)
  return { ok: true as const, masjid }
}

export type HasilAmbilUlang =
  { ok: true; hasil: HasilSinkron } | { ok: false; alasan: string }

export async function jalankanAmbilUlangJadwal(
  db: Db,
  pengguna: PenggunaSesi | null,
  deps?: DepsAksi,
): Promise<HasilAmbilUlang> {
  pastikanPeran(pengguna, 'admin')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const { bacaMasjid } = await import('#/lib/masjid/repo')
  const m = await bacaMasjid(db, masjidId)
  if (!m) {
    return { ok: false, alasan: 'Data masjid belum diatur' }
  }

  const fnAmbilUlang =
    deps?.ambilUlang ?? (await import('#/lib/jadwal/sinkron')).ambilUlang

  let hasil: HasilSinkron
  try {
    hasil = await fnAmbilUlang(db, deps?.nowMs ?? Date.now(), deps?.client, {
      masjidId,
    })
  } catch (err) {
    await segarkanDefault(deps, masjidId)
    return {
      ok: false,
      alasan:
        err instanceof Error
          ? err.message
          : 'Gagal mengambil ulang jadwal Kemenag',
    }
  }

  await segarkanDefault(deps, masjidId)

  if (!m.provinsi || !m.kabkota) {
    return {
      ok: false,
      alasan:
        'Provinsi dan kabupaten/kota belum diatur. Lengkapi wilayah di Pengaturan terlebih dahulu',
    }
  }

  if (hasil.bulan.some((b) => b.hasil === 'hitung')) {
    return {
      ok: false,
      alasan:
        'Jadwal Kemenag belum berhasil diambil dari equran.id. Periksa koneksi internet atau ejaan nama wilayah lalu coba lagi',
    }
  }

  return { ok: true, hasil }
}

/** Jadwal `jumlahHari` hari berurutan mulai `tanggalMulai` (YYYY-MM-DD, zona masjid): baris DB bila ada, selain itu dihitung lokal; koreksi menit diterapkan. */
export async function bacaJadwalRentang(
  db: Db,
  tanggalMulai: string,
  jumlahHari: number,
  masjidId: number = 1,
): Promise<JadwalHari[]> {
  const { and, eq, gte, lte } = await import('drizzle-orm')
  const { jadwalSalat } = await import('#/lib/db/schema')
  const { hitungJadwal } = await import('#/lib/jadwal/hitung')
  const { terapkanKoreksi } = await import('#/lib/jadwal/koreksi')
  const { bacaMasjid } = await import('#/lib/masjid/repo')
  const { tambahHari } = await import('#/lib/waktu/zona')

  const m = await bacaMasjid(db, masjidId)
  if (!m || jumlahHari < 1) return []

  const zona = m.zonaWaktu as ZonaWaktu
  const akhir = tambahHari(tanggalMulai, jumlahHari - 1)

  const baris = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(
        eq(jadwalSalat.masjidId, m.id),
        gte(jadwalSalat.tanggal, tanggalMulai),
        lte(jadwalSalat.tanggal, akhir),
      ),
    )
  const ada = new Map(baris.map((b) => [b.tanggal, b]))

  return Array.from({ length: jumlahHari }, (_, i) => {
    const tanggal = tambahHari(tanggalMulai, i)
    const b = ada.get(tanggal)
    const mentah: JadwalHari = b
      ? {
          tanggal,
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
      : hitungJadwal(tanggal, m.lat, m.lng, zona)
    return terapkanKoreksi(mentah, m.koreksiMenit)
  })
}

export async function bacaJadwal7Hari(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<JadwalHari[]> {
  const { bacaMasjid } = await import('#/lib/masjid/repo')
  const { tanggalDiZona } = await import('#/lib/waktu/zona')
  const m = await bacaMasjid(db, masjidId)
  if (!m) return []
  const hariIni = tanggalDiZona(nowMs, m.zonaWaktu as ZonaWaktu)
  return bacaJadwalRentang(db, hariIni, 7, masjidId)
}
