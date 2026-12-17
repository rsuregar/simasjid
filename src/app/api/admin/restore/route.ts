import { NextResponse } from 'next/server'
import { ambilSesi } from '#/lib/auth/sesi'
import { punyaPeran } from '#/lib/auth/peran'
import { pulihkanBackupMasjid } from '#/lib/admin/backup'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { segarkanTv } from '#/lib/tv/segarkan'

export const dynamic = 'force-dynamic'

const BATAS_BACKUP_BYTE = 20 * 1024 * 1024

export async function POST(request: Request) {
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
      { error: 'Hanya Admin Takmir yang dapat memulihkan backup' },
      { status: 403 },
    )
  }

  const panjang = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(panjang) && panjang > BATAS_BACKUP_BYTE) {
    return NextResponse.json(
      { error: 'Ukuran berkas backup maksimal 20 MB' },
      { status: 413 },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Berkas backup harus berupa JSON yang valid' },
      { status: 400 },
    )
  }

  try {
    const hasil = await pulihkanBackupMasjid(db, konteks.masjidId, body)
    await segarkanTv(konteks.masjidId)
    return NextResponse.json({ ok: true, ...hasil })
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memulihkan data dari berkas backup',
      },
      { status: 400 },
    )
  }
}
