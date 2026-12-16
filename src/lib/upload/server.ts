import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

export const KATEGORI_UPLOAD = [
  'poster',
  'qris',
  'foto-tema',
  'thumbnail-tema',
  'inventaris',
  'dkm',
] as const

export type KategoriUpload = (typeof KATEGORI_UPLOAD)[number]

const MIME_KE_EKSTENSI: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
}

const EKSTENSI_KE_MIME: Record<string, string> = {
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

const BATAS_UKURAN_BYTE: Record<KategoriUpload, number> = {
  qris: 2 * 1024 * 1024,
  poster: 1024 * 1024,
  'foto-tema': 1024 * 1024,
  'thumbnail-tema': 1024 * 1024,
  inventaris: 1024 * 1024,
  dkm: 1024 * 1024,
}

const NAMA_BERKAS_AMAN = /^[a-zA-Z0-9._-]+$/

export function apakahKategoriUpload(nilai: string): nilai is KategoriUpload {
  return (KATEGORI_UPLOAD as readonly string[]).includes(nilai)
}

export function batasUkuranUpload(kategori: KategoriUpload): number {
  return BATAS_UKURAN_BYTE[kategori]
}

export function validasiBerkasUpload(
  file: { type: string; size: number },
  kategori: KategoriUpload,
): void {
  if (!apakahKategoriUpload(kategori)) {
    throw new Error('Kategori unggahan tidak valid')
  }
  if (!(file.type in MIME_KE_EKSTENSI)) {
    throw new Error('Format gambar harus WebP, JPEG, atau PNG')
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    throw new Error('Berkas gambar tidak boleh kosong')
  }
  const maks = BATAS_UKURAN_BYTE[kategori]
  if (file.size > maks) {
    const maksMb = Math.round(maks / (1024 * 1024))
    throw new Error(`Ukuran gambar maksimal ${maksMb} MB`)
  }
}

function direktoriUploadDefault(): string {
  const dariEnv = process.env.UPLOAD_DIR?.trim()
  if (dariEnv) return path.resolve(dariEnv)
  return path.join(process.cwd(), '.uploads')
}

export async function simpanBerkasUpload({
  buffer,
  contentType,
  kategori,
  dirDasar,
}: {
  buffer: Buffer
  contentType: string
  kategori: KategoriUpload
  originalName?: string
  dirDasar?: string
}): Promise<{ url: string; penyimpanan: 'blob' | 'lokal' }> {
  validasiBerkasUpload({ type: contentType, size: buffer.byteLength }, kategori)

  const ekstensi = MIME_KE_EKSTENSI[contentType]
  const nama = `${crypto.randomUUID()}.${ekstensi}`

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob')
    const blob = await put(`${kategori}/${nama}`, buffer, {
      access: 'public',
      contentType,
    })
    return { url: blob.url, penyimpanan: 'blob' as const }
  }

  const root = dirDasar ?? direktoriUploadDefault()
  const dirKategori = path.join(/*turbopackIgnore: true*/ root, kategori)
  await mkdir(dirKategori, { recursive: true })
  await writeFile(path.join(/*turbopackIgnore: true*/ dirKategori, nama), buffer)

  return {
    url: `/api/media/${kategori}/${nama}`,
    penyimpanan: 'lokal' as const,
  }
}

export async function bacaBerkasLokal(
  segments: string[],
  dirDasar?: string,
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (!Array.isArray(segments) || segments.length !== 2) return null

  const [kategori, nama] = segments
  if (!kategori || !nama || !apakahKategoriUpload(kategori)) return null
  if (!NAMA_BERKAS_AMAN.test(nama) || nama === '.' || nama.includes('..')) {
    return null
  }

  const ekstensi = path.extname(nama).slice(1).toLowerCase()
  const contentType = EKSTENSI_KE_MIME[ekstensi]
  if (!contentType) return null

  const root = path.resolve(/*turbopackIgnore: true*/ dirDasar ?? direktoriUploadDefault())
  const dirKategori = path.resolve(/*turbopackIgnore: true*/ root, kategori)
  const target = path.resolve(/*turbopackIgnore: true*/ dirKategori, nama)
  if (!target.startsWith(`${dirKategori}${path.sep}`)) {
    return null
  }

  try {
    const buffer = await readFile(/*turbopackIgnore: true*/ target)
    return { buffer, contentType }
  } catch {
    return null
  }
}
