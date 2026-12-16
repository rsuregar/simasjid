import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import type { Peran } from '#/lib/auth/peran'
import { ambilSesi } from '#/lib/auth/sesi'
import {
  apakahKategoriUpload,
  simpanBerkasUpload,
  validasiBerkasUpload,
} from '#/lib/upload/server'
import type { KategoriUpload } from '#/lib/upload/server'

const PERAN_KATEGORI: Record<KategoriUpload, Peran[]> = {
  qris: ['admin', 'bendahara'],
  poster: ['admin', 'editor'],
  'foto-tema': ['admin'],
  'thumbnail-tema': ['admin'],
  inventaris: ['admin', 'editor'],
  dkm: ['admin', 'editor'],
}

export async function POST(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json(
      { error: 'Permintaan unggahan tidak valid' },
      { status: 400 },
    )
  }

  const kategoriRaw = formData.get('kategori')
  if (typeof kategoriRaw !== 'string' || !apakahKategoriUpload(kategoriRaw)) {
    return NextResponse.json(
      { error: 'Kategori unggahan tidak valid' },
      { status: 400 },
    )
  }

  const diizinkan = PERAN_KATEGORI[kategoriRaw]
  if (
    !punyaPeran(
      {
        peran: sesi.user.peran ?? [],
        nonaktifPada: sesi.user.nonaktifPada ?? null,
      },
      ...diizinkan,
    )
  ) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Berkas gambar wajib disertakan' },
      { status: 400 },
    )
  }

  try {
    validasiBerkasUpload(
      { type: file.type, size: file.size },
      kategoriRaw,
    )
    const buffer = Buffer.from(await file.arrayBuffer())
    const hasil = await simpanBerkasUpload({
      buffer,
      contentType: file.type,
      kategori: kategoriRaw,
      originalName: file.name,
    })
    return NextResponse.json({ ok: true, url: hasil.url })
  } catch (err) {
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengunggah berkas gambar'
    return NextResponse.json({ error: pesan }, { status: 400 })
  }
}
