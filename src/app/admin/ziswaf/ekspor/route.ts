import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { buatBerkasCsvZiswaf } from '#/lib/ziswaf/ekspor'

export async function GET(request: Request) {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }

  const konteks = await bacaKonteksAdmin(db, sesi)
  if (!konteks) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const pengguna = {
    id: sesi.user.id,
    nama: sesi.user.name,
    peran: konteks.peranDiMasjid,
    nonaktifPada: sesi.user.nonaktifPada ?? null,
    masjidId: konteks.masjidId,
  }
  if (!punyaPeran(pengguna, 'admin', 'bendahara')) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const bagian = searchParams.get('bagian') === 'kurban' ? 'kurban' : 'zakat'

  const { namaBerkas, isi } = await buatBerkasCsvZiswaf(
    db,
    pengguna,
    bagian,
    Date.now(),
  )
  return new Response(isi, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${namaBerkas}"`,
      'Cache-Control': 'no-store',
    },
  })
}
