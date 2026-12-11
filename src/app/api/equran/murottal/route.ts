import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { ValidasiAyatError, ambilInfoMurottal } from '#/lib/equran/ayat-doa'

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
  const qariRaw = searchParams.get('qari')

  const suratNomor =
    suratRaw !== null && suratRaw.trim() !== '' ? Number(suratRaw) : undefined
  const qariId = qariRaw && qariRaw.trim() !== '' ? qariRaw.trim() : '05'

  try {
    const hasil = await ambilInfoMurottal(suratNomor, qariId)
    return NextResponse.json(hasil)
  } catch (err) {
    if (err instanceof ValidasiAyatError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengambil info murottal'
    return NextResponse.json({ error: pesan }, { status: 502 })
  }
}
