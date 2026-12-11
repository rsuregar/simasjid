import { redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { punyaPeran } from '#/lib/auth/peran'
import type { Peran } from '#/lib/auth/peran'
import type { Db } from '#/lib/db/types'
import type { EquranClient, HasilSinkron } from '#/lib/jadwal/sinkron'
import type { JadwalHari } from '#/lib/jadwal/types'
import type { NamaTema } from '#/lib/tv/snapshot'
import type { ZonaWaktu } from '#/lib/waktu/zona'
import type { Peringatan } from './peringatan'

export const DAFTAR_TEMA: readonly NamaTema[] = [
  'zaitun',
  'kobalt',
  'pualam',
  'bata',
  'arang',
] as const

export const ZONA_WAKTU = [
  'Asia/Jakarta',
  'Asia/Makassar',
  'Asia/Jayapura',
] as const

const koreksiAngka = z
  .number({ error: 'Koreksi menit harus berupa angka' })
  .int('Koreksi menit harus bilangan bulat')
  .min(-10, 'Koreksi menit harus antara -10 sampai +10')
  .max(10, 'Koreksi menit harus antara -10 sampai +10')

const iqamahAngka = z
  .number({ error: 'Durasi iqamah harus berupa angka' })
  .int('Durasi iqamah harus bilangan bulat')
  .min(0, 'Durasi iqamah harus antara 0 sampai 60 menit')
  .max(60, 'Durasi iqamah harus antara 0 sampai 60 menit')

export const SkemaJadwalPengaturan = z.object({
  koreksiMenit: z.object({
    imsak: koreksiAngka.optional(),
    subuh: koreksiAngka.optional(),
    terbit: koreksiAngka.optional(),
    dhuha: koreksiAngka.optional(),
    dzuhur: koreksiAngka.optional(),
    ashar: koreksiAngka.optional(),
    maghrib: koreksiAngka.optional(),
    isya: koreksiAngka.optional(),
  }),
  iqamahMenit: z.object({
    subuh: iqamahAngka,
    dzuhur: iqamahAngka,
    ashar: iqamahAngka,
    maghrib: iqamahAngka,
    isya: iqamahAngka,
  }),
  durasiSalatMenit: z
    .number({ error: 'Durasi salat harus berupa angka' })
    .int('Durasi salat harus bilangan bulat')
    .min(5, 'Durasi salat harus antara 5 sampai 30 menit')
    .max(30, 'Durasi salat harus antara 5 sampai 30 menit'),
  durasiJumatMenit: z
    .number({ error: 'Durasi salat Jumat harus berupa angka' })
    .int('Durasi salat Jumat harus bilangan bulat')
    .min(20, 'Durasi salat Jumat harus antara 20 sampai 90 menit')
    .max(90, 'Durasi salat Jumat harus antara 20 sampai 90 menit'),
  koreksiHijriah: z
    .number({ error: 'Koreksi Hijriah harus berupa angka' })
    .int('Koreksi Hijriah harus bilangan bulat')
    .min(-2, 'Koreksi Hijriah harus antara -2 sampai +2 hari')
    .max(2, 'Koreksi Hijriah harus antara -2 sampai +2 hari'),
})

export type InputJadwalPengaturan = z.infer<typeof SkemaJadwalPengaturan>

export const SkemaProfilMasjid = z.object({
  nama: z.string().trim().min(1, 'Nama masjid wajib diisi'),
  alamat: z.string().trim().min(1, 'Alamat masjid wajib diisi'),
  provinsi: z
    .string()
    .nullable()
    .transform((s) => s?.trim() || null),
  kabkota: z
    .string()
    .nullable()
    .transform((s) => s?.trim() || null),
  lat: z
    .number({ error: 'Lintang harus berupa angka' })
    .finite('Lintang tidak valid')
    .min(-90, 'Lintang harus antara -90 sampai 90')
    .max(90, 'Lintang harus antara -90 sampai 90'),
  lng: z
    .number({ error: 'Bujur harus berupa angka' })
    .finite('Bujur tidak valid')
    .min(-180, 'Bujur harus antara -180 sampai 180')
    .max(180, 'Bujur harus antara -180 sampai 180'),
  zonaWaktu: z.enum(ZONA_WAKTU, { error: 'Zona waktu tidak valid' }),
})

export type InputProfilMasjid = z.input<typeof SkemaProfilMasjid>

export const SkemaTema = z.object({
  tema: z.enum(['zaitun', 'kobalt', 'pualam', 'bata', 'arang'], {
    error: 'Tema tidak valid',
  }),
})

export type PenggunaSesi = {
  peran: string[]
  nonaktifPada: Date | null
}

export type DepsAksi = {
  segarkanTv?: () => Promise<void>
  ambilUlang?: (
    db: Db,
    nowMs: number,
    client?: EquranClient,
    opsi?: { lokasiBerubah?: boolean },
  ) => Promise<HasilSinkron>
  client?: EquranClient
  nowMs?: number
}

export function pastikanPeran(
  pengguna: PenggunaSesi | null,
  ...diizinkan: Peran[]
): void {
  if (!pengguna) throw redirect({ to: '/masuk' })
  if (!punyaPeran(pengguna, ...diizinkan)) {
    throw new Response('Dilarang', { status: 403 })
  }
}

async function segarkanDefault(deps?: DepsAksi) {
  const fn = deps?.segarkanTv ?? (await import('#/lib/tv/segarkan')).segarkanTv
  await fn()
}

export async function jalankanSimpanJadwalPengaturan(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const data = SkemaJadwalPengaturan.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(db, {
    koreksiMenit: data.koreksiMenit,
    iqamahMenit: data.iqamahMenit,
    durasiSalatMenit: data.durasiSalatMenit,
    durasiJumatMenit: data.durasiJumatMenit,
    koreksiHijriah: data.koreksiHijriah,
  })
  await segarkanDefault(deps)
  return { ok: true as const, masjid }
}

export async function jalankanSimpanProfilMasjid(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const data = SkemaProfilMasjid.parse(input)
  const { bacaMasjid, simpanMasjid } = await import('#/lib/masjid/repo')
  const lama = await bacaMasjid(db)
  const lokasiBerubah =
    lama !== null &&
    (lama.provinsi !== data.provinsi ||
      lama.kabkota !== data.kabkota ||
      lama.lat !== data.lat ||
      lama.lng !== data.lng ||
      lama.zonaWaktu !== data.zonaWaktu)

  const masjid = await simpanMasjid(db, {
    nama: data.nama,
    alamat: data.alamat,
    provinsi: data.provinsi,
    kabkota: data.kabkota,
    lat: data.lat,
    lng: data.lng,
    zonaWaktu: data.zonaWaktu,
  })

  if (lokasiBerubah) {
    const fnAmbilUlang =
      deps?.ambilUlang ?? (await import('#/lib/jadwal/sinkron')).ambilUlang
    try {
      await fnAmbilUlang(db, deps?.nowMs ?? Date.now(), deps?.client, {
        lokasiBerubah: true,
      })
    } catch (err) {
      console.warn('[admin] ambil ulang setelah ubah lokasi gagal', err)
    }
  }

  await segarkanDefault(deps)
  return { ok: true as const, masjid, lokasiBerubah }
}

export async function jalankanSimpanTema(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin')
  const data = SkemaTema.parse(input)
  const { simpanMasjid } = await import('#/lib/masjid/repo')
  const masjid = await simpanMasjid(db, { tema: data.tema })
  await segarkanDefault(deps)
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
  const { bacaMasjid } = await import('#/lib/masjid/repo')
  const m = await bacaMasjid(db)
  if (!m) {
    return { ok: false, alasan: 'Data masjid belum diatur' }
  }

  const fnAmbilUlang =
    deps?.ambilUlang ?? (await import('#/lib/jadwal/sinkron')).ambilUlang

  let hasil: HasilSinkron
  try {
    hasil = await fnAmbilUlang(db, deps?.nowMs ?? Date.now(), deps?.client)
  } catch (err) {
    await segarkanDefault(deps)
    return {
      ok: false,
      alasan:
        err instanceof Error
          ? err.message
          : 'Gagal mengambil ulang jadwal Kemenag',
    }
  }

  await segarkanDefault(deps)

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

export async function bacaJadwal7Hari(
  db: Db,
  nowMs: number,
): Promise<JadwalHari[]> {
  const { and, gte, lte } = await import('drizzle-orm')
  const { jadwalSalat } = await import('#/lib/db/schema')
  const { hitungJadwal } = await import('#/lib/jadwal/hitung')
  const { terapkanKoreksi } = await import('#/lib/jadwal/koreksi')
  const { bacaMasjid } = await import('#/lib/masjid/repo')
  const { tambahHari, tanggalDiZona } = await import('#/lib/waktu/zona')

  const m = await bacaMasjid(db)
  if (!m) return []

  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const akhir = tambahHari(hariIni, 6)

  const baris = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(gte(jadwalSalat.tanggal, hariIni), lte(jadwalSalat.tanggal, akhir)),
    )
  const ada = new Map(baris.map((b) => [b.tanggal, b]))

  return Array.from({ length: 7 }, (_, i) => {
    const tanggal = tambahHari(hariIni, i)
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

export type SesiAdmin = {
  id: string
  nama: string
  email: string
  peran: string[]
}

export const ambilSesiAdmin = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SesiAdmin | null> => {
    const { ambilSesi } = await import('#/lib/auth/sesi')
    const sesi = await ambilSesi()
    if (!sesi || sesi.user.nonaktifPada) return null
    return {
      id: sesi.user.id,
      nama: sesi.user.name,
      email: sesi.user.email,
      peran: sesi.user.peran ?? [],
    }
  },
)

export const ambilDataBeranda = createServerFn({ method: 'GET' }).handler(
  async (): Promise<{
    namaMasjid: string
    peringatan: Peringatan[]
  }> => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    await wajibPeran('admin', 'bendahara', 'editor')
    const { db } = await import('#/lib/db/client')
    const { bacaMasjid } = await import('#/lib/masjid/repo')
    const { daftarPeringatan } = await import('./peringatan')
    const [m, peringatan] = await Promise.all([
      bacaMasjid(db),
      daftarPeringatan(db, Date.now()),
    ])
    return {
      namaMasjid: m?.nama ?? 'SiMasjid',
      peringatan,
    }
  },
)

export const ambilDataJadwal = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    const { bacaMasjid } = await import('#/lib/masjid/repo')
    const [m, jadwal7Hari] = await Promise.all([
      bacaMasjid(db),
      bacaJadwal7Hari(db, Date.now()),
    ])
    if (!m) throw new Error('Masjid belum diatur')
    return {
      masjid: {
        koreksiMenit: m.koreksiMenit,
        iqamahMenit: m.iqamahMenit,
        durasiSalatMenit: m.durasiSalatMenit,
        durasiJumatMenit: m.durasiJumatMenit,
        koreksiHijriah: m.koreksiHijriah,
      },
      jadwal7Hari,
    }
  },
)

export const ambilDataPengaturan = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    const { bacaMasjid } = await import('#/lib/masjid/repo')
    const m = await bacaMasjid(db)
    if (!m) throw new Error('Masjid belum diatur')
    return {
      nama: m.nama,
      alamat: m.alamat,
      provinsi: m.provinsi,
      kabkota: m.kabkota,
      lat: m.lat,
      lng: m.lng,
      zonaWaktu: m.zonaWaktu as ZonaWaktu,
      tema: m.tema as NamaTema,
    }
  },
)

export const ambilDaftarProvinsi = createServerFn({ method: 'GET' }).handler(
  async () => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    await wajibPeran('admin')
    const { ambilProvinsi } = await import('#/lib/equran/client')
    try {
      return { ok: true as const, daftar: await ambilProvinsi() }
    } catch (err) {
      console.warn('[admin] daftar provinsi gagal dimuat', err)
      return { ok: false as const, daftar: [] as string[] }
    }
  },
)

export const ambilDaftarKabkota = createServerFn({ method: 'POST' })
  .validator((d: { provinsi: string }) => ({ provinsi: String(d.provinsi) }))
  .handler(async ({ data }) => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    await wajibPeran('admin')
    const { ambilKabkota } = await import('#/lib/equran/client')
    try {
      return { ok: true as const, daftar: await ambilKabkota(data.provinsi) }
    } catch (err) {
      console.warn('[admin] daftar kab/kota gagal dimuat', err)
      return { ok: false as const, daftar: [] as string[] }
    }
  })

function lemparPesanValidasi(err: unknown): never {
  if (err instanceof z.ZodError) {
    throw new Error(err.issues[0]?.message ?? 'Isian tidak valid')
  }
  throw err
}

export const simpanJadwalPengaturan = createServerFn({ method: 'POST' })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    const sesi = await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    try {
      return await jalankanSimpanJadwalPengaturan(
        db,
        {
          peran: sesi.user.peran ?? [],
          nonaktifPada: sesi.user.nonaktifPada ?? null,
        },
        data,
      )
    } catch (err) {
      lemparPesanValidasi(err)
    }
  })

export const simpanProfilMasjid = createServerFn({ method: 'POST' })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    const sesi = await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    try {
      return await jalankanSimpanProfilMasjid(
        db,
        {
          peran: sesi.user.peran ?? [],
          nonaktifPada: sesi.user.nonaktifPada ?? null,
        },
        data,
      )
    } catch (err) {
      lemparPesanValidasi(err)
    }
  })

export const simpanTema = createServerFn({ method: 'POST' })
  .validator((d: unknown) => d)
  .handler(async ({ data }) => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    const sesi = await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    try {
      return await jalankanSimpanTema(
        db,
        {
          peran: sesi.user.peran ?? [],
          nonaktifPada: sesi.user.nonaktifPada ?? null,
        },
        data,
      )
    } catch (err) {
      lemparPesanValidasi(err)
    }
  })

export const ambilUlangJadwal = createServerFn({ method: 'POST' }).handler(
  async () => {
    const { wajibPeran } = await import('#/lib/auth/sesi')
    const sesi = await wajibPeran('admin')
    const { db } = await import('#/lib/db/client')
    return jalankanAmbilUlangJadwal(db, {
      peran: sesi.user.peran ?? [],
      nonaktifPada: sesi.user.nonaktifPada ?? null,
    })
  },
)
