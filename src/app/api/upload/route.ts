import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import type { Peran } from '#/lib/auth/peran'
import { headerCorsRemote, responsOptionsRemote } from '#/lib/remote/cors'
import { bacaPenggunaApiRemote } from '#/lib/remote/sesi-api'
import {
  apakahKategoriUpload,
  simpanBerkasUpload,
  validasiBerkasUpload,
} from '#/lib/upload/server'
import type { KategoriUpload } from '#/lib/upload/server'

const PERAN_KATEGORI: Record<KategoriUpload, Peran[]> = {
  qris: ['admin', 'bendahara'],
  poster: ['admin', 'editor'],
  'foto-tema': ['admin', 'editor'],
  'thumbnail-tema': ['admin'],
  inventaris: ['admin', 'editor'],
  dkm: ['admin', 'editor'],
  'audio-tarhim': ['admin', 'editor'],
}

export async function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function POST(request: Request) {
  const cors = headerCorsRemote(request)
  const pengguna = await bacaPenggunaApiRemote(request)
  if (!pengguna || pengguna.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401, headers: cors },
    )
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json(
      { error: 'Permintaan unggahan tidak valid' },
      { status: 400, headers: cors },
    )
  }

  const kategoriRaw = formData.get('kategori')
  if (typeof kategoriRaw !== 'string' || !apakahKategoriUpload(kategoriRaw)) {
    return NextResponse.json(
      { error: 'Kategori unggahan tidak valid' },
      { status: 400, headers: cors },
    )
  }

  const diizinkan = PERAN_KATEGORI[kategoriRaw]
  if (
    !punyaPeran(
      {
        peran: pengguna.peran,
        nonaktifPada: pengguna.nonaktifPada,
      },
      ...diizinkan,
    )
  ) {
    return NextResponse.json(
      { error: 'Dilarang' },
      { status: 403, headers: cors },
    )
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Berkas gambar wajib disertakan' },
      { status: 400, headers: cors },
    )
  }

  try {
    validasiBerkasUpload({ type: file.type, size: file.size }, kategoriRaw)
    const buffer = Buffer.from(await file.arrayBuffer())
    const hasil = await simpanBerkasUpload({
      buffer,
      contentType: file.type,
      kategori: kategoriRaw,
      originalName: file.name,
    })
    return NextResponse.json({ ok: true, url: hasil.url }, { headers: cors })
  } catch (err) {
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengunggah berkas gambar'
    return NextResponse.json({ error: pesan }, { status: 400, headers: cors })
  }
}
