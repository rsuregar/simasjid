import { NextResponse } from 'next/server'
import { db } from '#/lib/db/client'
import { jalankanDaftarPesertaPublik, KajianError } from '#/lib/kajian/aksi'
import { bacaMasjidBySlug } from '#/lib/masjid/repo'
import { ZodError } from 'zod'

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json(
      { error: 'Format permintaan tidak valid' },
      { status: 400 },
    )
  }

  let masjidId = 1
  if (typeof body.masjidSlug === 'string' && body.masjidSlug.trim()) {
    const m = await bacaMasjidBySlug(db, body.masjidSlug.trim())
    if (!m) {
      return NextResponse.json(
        { error: 'Masjid tidak ditemukan' },
        { status: 404 },
      )
    }
    masjidId = m.id
  }

  try {
    const res = await jalankanDaftarPesertaPublik(db, masjidId, body, {
      masjidId,
    })
    return NextResponse.json({
      ok: true,
      kodeDaftar: res.peserta.kodeDaftar,
      nama: res.peserta.nama,
      jumlahOrang: res.peserta.jumlahOrang,
    })
  } catch (err) {
    if (err instanceof KajianError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? 'Isian pendaftaran tidak valid' },
        { status: 400 },
      )
    }
    return NextResponse.json(
      { error: 'Gagal memproses pendaftaran acara' },
      { status: 500 },
    )
  }
}
