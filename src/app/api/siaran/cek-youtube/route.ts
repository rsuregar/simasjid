import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import { ambilSesi } from '#/lib/auth/sesi'
import { cekOembedYoutube } from '#/lib/siaran/youtube'

export async function GET(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  if (
    !punyaPeran(
      {
        peran: sesi.user.peran ?? [],
        nonaktifPada: sesi.user.nonaktifPada ?? null,
      },
      'admin',
      'editor',
    )
  ) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const url = searchParams.get('url')?.trim() ?? ''
  if (!url) {
    return NextResponse.json(
      { error: 'Parameter url wajib diisi' },
      { status: 400 },
    )
  }

  try {
    const hasil = await cekOembedYoutube(url)
    return NextResponse.json(hasil)
  } catch (err) {
    const pesan =
      err instanceof Error ? err.message : 'Tautan atau ID video YouTube tidak valid'
    return NextResponse.json({ error: pesan }, { status: 400 })
  }
}
