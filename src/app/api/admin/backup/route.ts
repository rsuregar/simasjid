import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { punyaPeran } from '#/lib/auth/peran'
import { eksporBackupMasjid } from '#/lib/admin/backup'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'

export const dynamic = 'force-dynamic'

export async function GET() {
  const sesi = await ambilSesi()
  if (!sesi || sesi.user.nonaktifPada) {
    return NextResponse.json(
      { error: 'Harus masuk terlebih dahulu' },
      { status: 401 },
    )
  }
  const konteks = await bacaKonteksAdmin(db, sesi)
  if (
    !konteks ||
    !punyaPeran({ peran: konteks.peranDiMasjid, nonaktifPada: null }, 'admin')
  ) {
    return NextResponse.json(
      { error: 'Hanya Admin Takmir yang dapat mengunduh backup' },
      { status: 403 },
    )
  }

  try {
    const { slug, backup } = await eksporBackupMasjid(db, konteks.masjidId)
    const tanggal = new Date().toISOString().slice(0, 10)
    const namaFile = `backup-simasjid-${slug}-${tanggal}.json`
    return new NextResponse(JSON.stringify(backup, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${namaFile}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Gagal membuat berkas backup',
      },
      { status: 500 },
    )
  }
}
