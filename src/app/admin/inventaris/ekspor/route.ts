import { NextResponse } from 'next/server'
import { punyaPeran } from '#/lib/auth/peran'
import { ambilSesi } from '#/lib/auth/sesi'
import { db } from '#/lib/db/client'
import { buatBerkasCsvInventaris } from '#/lib/inventaris/ekspor'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'

export async function GET() {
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
  if (!punyaPeran(pengguna, 'admin', 'editor')) {
    return NextResponse.json({ error: 'Dilarang' }, { status: 403 })
  }

  const { namaBerkas, isi } = await buatBerkasCsvInventaris(
    db,
    pengguna,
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
