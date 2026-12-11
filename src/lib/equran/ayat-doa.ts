import { EQuran } from 'equran'
import { z } from 'zod'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const DOA_URL = 'https://equran.id/api/doa'
const TIMEOUT_DOA_MS = 10_000

const equranSdk = new EQuran({
  cache: { enabled: true, ttl: CACHE_TTL_MS },
})

export class ValidasiAyatError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'ValidasiAyatError'
  }
}

export type InfoSurat = {
  nomor: number
  nama: string
  namaLatin: string
  jumlahAyat: number
  arti: string
}

export type HasilRentangAyat = {
  surat: {
    nomor: number
    namaLatin: string
    nama: string
  }
  teksArab: string
  terjemahan: string
  rujukan: string
}

const SkemaItemDoa = z.object({
  id: z.number(),
  grup: z.string(),
  nama: z.string(),
  ar: z.string(),
  tr: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
  idn: z.string(),
  tentang: z
    .string()
    .nullish()
    .transform((v) => v ?? undefined),
})

const SkemaDaftarDoa = z.object({
  data: z.array(SkemaItemDoa),
})

export type ItemDoa = z.output<typeof SkemaItemDoa>

export type DepsAyatDoa = {
  sdk?: Pick<EQuran, 'getAllSurat' | 'getAyatRange'>
  fetchFn?: typeof fetch
  nowMs?: () => number
}

let cacheDoa: { daftar: ItemDoa[]; kedaluwarsaPada: number } | null = null

export function bersihkanCacheDoa(): void {
  cacheDoa = null
}

export async function ambilDaftarSurat(
  deps?: DepsAyatDoa,
): Promise<InfoSurat[]> {
  const sdk = deps?.sdk ?? equranSdk
  try {
    const daftar = await sdk.getAllSurat()
    return daftar.map((s) => ({
      nomor: s.nomor,
      nama: s.nama,
      namaLatin: s.namaLatin,
      jumlahAyat: s.jumlahAyat,
      arti: s.arti,
    }))
  } catch (err) {
    throw new Error('Gagal mengambil daftar surat dari equran.id', {
      cause: err,
    })
  }
}

export async function ambilRentangAyat(
  suratNomor: number,
  dari: number,
  sampai: number,
  deps?: DepsAyatDoa,
): Promise<HasilRentangAyat> {
  if (!Number.isInteger(suratNomor) || suratNomor < 1 || suratNomor > 114) {
    throw new ValidasiAyatError('Nomor surat harus antara 1 sampai 114')
  }
  if (!Number.isInteger(dari) || dari < 1) {
    throw new ValidasiAyatError('Nomor ayat awal minimal 1')
  }
  if (!Number.isInteger(sampai) || sampai < dari) {
    throw new ValidasiAyatError(
      'Nomor ayat akhir tidak boleh lebih kecil dari ayat awal',
    )
  }
  if (sampai - dari > 9) {
    throw new ValidasiAyatError(
      'Maksimal 10 ayat per tayangan agar tetap terbaca di layar TV',
    )
  }

  const sdk = deps?.sdk ?? equranSdk
  let hasil: Awaited<ReturnType<EQuran['getAyatRange']>>
  try {
    hasil = await sdk.getAyatRange(suratNomor, dari, sampai)
  } catch (err) {
    if (err instanceof Error && err.message.includes('Invalid ayat')) {
      throw new ValidasiAyatError('Nomor ayat melebihi jumlah ayat pada surat ini')
    }
    throw new Error('Gagal mengambil ayat dari equran.id', { cause: err })
  }

  if (!hasil.ayat || hasil.ayat.length === 0) {
    throw new ValidasiAyatError('Ayat tidak ditemukan pada surat tersebut')
  }

  const teksArab =
    hasil.ayat.length === 1
      ? hasil.ayat[0].teksArab.trim()
      : hasil.ayat
          .map((a) => `${a.teksArab.trim()} (${a.nomorAyat})`)
          .join(' ')

  const terjemahan =
    hasil.ayat.length === 1
      ? hasil.ayat[0].teksIndonesia.trim()
      : hasil.ayat
          .map((a) => `(${a.nomorAyat}) ${a.teksIndonesia.trim()}`)
          .join(' ')

  const rujukan =
    dari === sampai
      ? `QS ${hasil.suratNamaLatin} ${hasil.suratNomor}:${dari}`
      : `QS ${hasil.suratNamaLatin} ${hasil.suratNomor}:${dari}-${sampai}`

  return {
    surat: {
      nomor: hasil.suratNomor,
      namaLatin: hasil.suratNamaLatin,
      nama: hasil.suratNama,
    },
    teksArab,
    terjemahan,
    rujukan,
  }
}

export async function ambilDaftarDoa(
  deps?: DepsAyatDoa,
): Promise<ItemDoa[]> {
  const sekarang = deps?.nowMs?.() ?? Date.now()
  if (cacheDoa && sekarang < cacheDoa.kedaluwarsaPada) {
    return cacheDoa.daftar
  }

  const fetchFn = deps?.fetchFn ?? fetch
  let res: Response
  try {
    res = await fetchFn(DOA_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(TIMEOUT_DOA_MS),
    })
  } catch (err) {
    throw new Error('Gagal menghubungi layanan doa equran.id', { cause: err })
  }

  if (!res.ok) {
    throw new Error(`Layanan doa equran.id menjawab HTTP ${res.status}`)
  }

  let json: unknown
  try {
    json = await res.json()
  } catch (err) {
    throw new Error('Respons daftar doa equran.id bukan JSON yang valid', {
      cause: err,
    })
  }

  const terurai = SkemaDaftarDoa.safeParse(json)
  if (!terurai.success) {
    throw new Error('Format daftar doa equran.id tidak sesuai')
  }

  cacheDoa = {
    daftar: terurai.data.data,
    kedaluwarsaPada: sekarang + CACHE_TTL_MS,
  }
  return terurai.data.data
}
