import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bulanValid } from '#/lib/kas/baca'
import { buatBerkasCsvKas } from '#/lib/kas/ekspor'

export async function GET(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  const pengguna = {
    id: sesi.user.id,
    nama: sesi.user.name,
    peran: sesi.user.peran ?? [],
    nonaktifPada: sesi.user.nonaktifPada ?? null,
  }
  if (!punyaPeran(pengguna, 'admin', 'bendahara')) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const bulan = new URL(request.url).searchParams.get('bulan') ?? ''
  if (!bulanValid(bulan)) {
    return NextResponse.json({ error: 'Bulan tidak valid' }, { status: 400 })
  }

  const { namaBerkas, isi } = await buatBerkasCsvKas(db, pengguna, bulan)
  return new Response(isi, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${namaBerkas}"`,
      'Cache-Control': 'no-store',
    },
  })
}
