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
    hijriah: z.coerce.number().int(),
    mulai: tanggal,
    selesai: tanggal,
    perkiraan: z.boolean(),
  }),
)

async function get(path: string, params: Record<string, string> = {}): Promise<Response> {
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

async function parse<T extends z.ZodType>(res: Response, skema: T): Promise<z.output<T>> {
  if (!res.ok) throw new EquranGagal('jaringan', `equran.id menjawab HTTP ${res.status}`)
  let json: unknown
  try {
    json = await res.json()
  } catch (cause) {
    throw new EquranGagal('format', 'Respons equran.id bukan JSON', { cause })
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
  return (await parse(await get('/shalat/kabkota', { provinsi }), SkemaDaftar)).data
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
  const { jadwal } = (await parse(res, SkemaJadwal)).data
  if (jadwal.length === 0) {
    throw new EquranGagal('wilayah', `Jadwal kosong untuk ${kabkota}, ${provinsi}`)
  }
  return jadwal.map(({ tanggal_lengkap, imsak, subuh, terbit, dhuha, dzuhur, ashar, maghrib, isya }) => ({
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
  }))
}

export async function ambilImsakiyah(
  provinsi: string,
  kabkota: string,
): Promise<{ tahunHijriah: number; mulai: string; selesai: string; perkiraan: boolean } | null> {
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
