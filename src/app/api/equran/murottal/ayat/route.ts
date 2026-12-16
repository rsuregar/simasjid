import { NextResponse } from 'next/server'
import { ValidasiAyatError, ambilAyatMurottal } from '#/lib/equran/ayat-doa'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const suratRaw = searchParams.get('surat')
  const qariRaw = searchParams.get('qari')

  const suratNomor =
    suratRaw !== null && suratRaw.trim() !== '' ? Number(suratRaw) : NaN
  const qariId = qariRaw && qariRaw.trim() !== '' ? qariRaw.trim() : '05'

  try {
    const hasil = await ambilAyatMurottal(suratNomor, qariId)
    return NextResponse.json(hasil, {
      headers: {
        'Cache-Control':
          'public, s-maxage=86400, stale-while-revalidate=604800',
      },
    })
  } catch (err) {
    if (err instanceof ValidasiAyatError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    const pesan =
      err instanceof Error ? err.message : 'Gagal mengambil ayat murottal'
    return NextResponse.json({ error: pesan }, { status: 502 })
  }
}
