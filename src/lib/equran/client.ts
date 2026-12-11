import { z } from 'zod'
import type { JadwalHari } from '../jadwal/types'

const BASE = 'https://equran.id/api/v2'
const TIMEOUT_MS = 10000

export class EquranGagal extends Error {
  constructor(
    public readonly alasan: 'jaringan' | 'wilayah' | 'format',
    pesan: string,
    options?: { cause?: unknown },
  ) {
    super(pesan, options)
    this.name = 'EquranGagal'
  }
}

const jam = z.string().regex(/^\d{2}:\d{2}$/)
const tanggal = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const amplop = <T extends z.ZodType>(data: T) =>
  z.object({ code: z.literal(200), data })

const SkemaDaftar = amplop(z.array(z.string()))

const SkemaJadwal = amplop(
  z.object({
    bulan: z.number(),
    tahun: z.number(),
    jadwal: z.array(
      z.object({
        tanggal_lengkap: tanggal,
        imsak: jam,
        subuh: jam,
        terbit: jam,
        dhuha: jam,
        dzuhur: jam,
        ashar: jam,
        maghrib: jam,
        isya: jam,
      }),
    ),
  }),
)

const SkemaImsakiyah = amplop(
  z.object({
    hijriah: z.coerce.number().int().min(1400),
    mulai: tanggal,
    selesai: tanggal,
    perkiraan: z.boolean(),
  }),
)

async function get(
  path: string,
  params: Record<string, string> = {},
): Promise<Response> {
  const query = new URLSearchParams(params).toString()
  try {
    return await fetch(`${BASE}${path}${query ? `?${query}` : ''}`, {
      method: 'GET',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (cause) {
    throw new EquranGagal('jaringan', 'Gagal menghubungi equran.id', { cause })
  }
}

async function parse<T extends z.ZodType>(
  res: Response,
  skema: T,
): Promise<z.output<T>> {
  // equran.id menjawab 404 untuk provinsi/kab-kota yang tidak dikenal.
  if (res.status === 404) {
    throw new EquranGagal('wilayah', 'Wilayah tidak ditemukan di equran.id')
  }
  if (!res.ok)
    throw new EquranGagal('jaringan', `equran.id menjawab HTTP ${res.status}`)
  let json: unknown
  try {
    json = await res.json()
  } catch (cause) {
    // Timeout atau koneksi putus saat membaca body tetap masalah jaringan.
    if (cause instanceof SyntaxError) {
      throw new EquranGagal('format', 'Respons equran.id bukan JSON', { cause })
    }
    throw new EquranGagal('jaringan', 'Koneksi ke equran.id terputus', {
      cause,
    })
  }
  const hasil = skema.safeParse(json)
  if (!hasil.success) {
    throw new EquranGagal('format', 'Respons equran.id tidak sesuai format', {
      cause: hasil.error,
    })
  }
  return hasil.data
}

export async function ambilProvinsi(): Promise<string[]> {
  return (await parse(await get('/shalat/provinsi'), SkemaDaftar)).data
}

export async function ambilKabkota(provinsi: string): Promise<string[]> {
  return (await parse(await get('/shalat/kabkota', { provinsi }), SkemaDaftar))
    .data
}

export async function ambilJadwalBulan(
  provinsi: string,
  kabkota: string,
  bulan: number,
  tahun: number,
): Promise<JadwalHari[]> {
  const res = await get('/shalat', {
    provinsi,
    kabkota,
    bulan: String(bulan),
    tahun: String(tahun),
  })
  const data = (await parse(res, SkemaJadwal)).data
  const { jadwal } = data
  if (jadwal.length === 0) {
    throw new EquranGagal(
      'wilayah',
      `Jadwal kosong untuk ${kabkota}, ${provinsi}`,
    )
  }
  // equran.id diam-diam menjawab bulan berjalan bila `bulan` tidak valid.
  const awalan = `${tahun}-${String(bulan).padStart(2, '0')}-`
  const unik = new Set(jadwal.map((j) => j.tanggal_lengkap))
  if (
    data.bulan !== bulan ||
    data.tahun !== tahun ||
    unik.size !== jadwal.length ||
    jadwal.some((j) => j.tanggal_lengkap.indexOf(awalan) !== 0)
  ) {
    throw new EquranGagal(
      'format',
      `equran.id tidak mengirim jadwal ${bulan}/${tahun}`,
    )
  }
  return jadwal.map(
    ({
      tanggal_lengkap,
      imsak,
      subuh,
      terbit,
      dhuha,
      dzuhur,
      ashar,
      maghrib,
      isya,
    }) => ({
      tanggal: tanggal_lengkap,
      imsak,
      subuh,
      terbit,
      dhuha,
      dzuhur,
      ashar,
      maghrib,
      isya,
      sumber: 'kemenag' as const,
    }),
  )
}

export async function ambilImsakiyah(
  provinsi: string,
  kabkota: string,
): Promise<{
  tahunHijriah: number
  mulai: string
  selesai: string
  perkiraan: boolean
} | null> {
  const res = await get('/imsakiyah', { provinsi, kabkota })
  if (res.status === 404) return null
  const { data } = await parse(res, SkemaImsakiyah)
  return {
    tahunHijriah: data.hijriah,
    mulai: data.mulai,
    selesai: data.selesai,
    perkiraan: data.perkiraan,
  }
}
