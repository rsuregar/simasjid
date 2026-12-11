import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { ValidasiAyatError, ambilRentangAyat } from '#/lib/equran/ayat-doa'

export async function GET(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  const { searchParams } = new URL(request.url)
  const suratRaw = searchParams.get('surat')
  const dariRaw = searchParams.get('dari')
  const sampaiRaw = searchParams.get('sampai')

  if (!suratRaw || !dariRaw || !sampaiRaw) {
    return NextResponse.json(
      { error: 'Parameter surat, dari, dan sampai wajib diisi' },
      { status: 400 },
    )
  }

  const surat = Number(suratRaw)
  const dari = Number(dariRaw)
  const sampai = Number(sampaiRaw)

  try {
    const hasil = await ambilRentangAyat(surat, dari, sampai)
    return NextResponse.json({ hasil })
  } catch (err) {
    if (err instanceof ValidasiAyatError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    const pesan = err instanceof Error ? err.message : 'Gagal mengambil ayat'
    return NextResponse.json({ error: pesan }, { status: 502 })
  }
}
