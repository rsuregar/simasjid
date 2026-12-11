import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { ambilDaftarSurat } from '#/lib/equran/ayat-doa'

export async function GET() {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  try {
    const daftar = await ambilDaftarSurat()
    return NextResponse.json({ daftar })
  } catch (err) {
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengambil daftar surat'
    return NextResponse.json({ error: pesan }, { status: 502 })
  }
}
