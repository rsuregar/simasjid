import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { ambilDaftarDoa } from '#/lib/equran/ayat-doa'

export async function GET(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')?.trim().toLowerCase() ?? ''

  try {
    const semua = await ambilDaftarDoa()
    const daftar = query
      ? semua.filter(
          (item) =>
            item.nama.toLowerCase().includes(query) ||
            item.grup.toLowerCase().includes(query) ||
            item.idn.toLowerCase().includes(query),
        )
      : semua
    return NextResponse.json({ daftar })
  } catch (err) {
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengambil daftar doa'
    return NextResponse.json({ error: pesan }, { status: 502 })
  }
}
