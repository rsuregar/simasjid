import { and, desc, eq, gt, isNull } from 'drizzle-orm'
import { buatPengumumanDarurat } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { pengumuman } from '#/lib/db/schema'
import { pastikanPenggunaRemote } from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import {
  bacaPenggunaApiRemote,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
    const masjidId = aktor.masjidId ?? 1
    const now = new Date()
    const [aktif] = await db
      .select({
        id: pengumuman.id,
        judul: pengumuman.judul,
        isi: pengumuman.isi,
        mulai: pengumuman.mulai,
        selesai: pengumuman.selesai,
      })
      .from(pengumuman)
      .where(
        and(
          eq(pengumuman.masjidId, masjidId),
          eq(pengumuman.jenis, 'darurat'),
          isNull(pengumuman.dihentikanPada),
          gt(pengumuman.selesai, now),
        ),
      )
      .orderBy(desc(pengumuman.mulai))
      .limit(1)

    return jsonRemote(request, {
      aktif: aktif
        ? {
            id: aktif.id,
            judul: aktif.judul,
            isi: aktif.isi,
            mulai: aktif.mulai.toISOString(),
            selesai: aktif.selesai.toISOString(),
          }
        : null,
    })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}

export async function POST(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
    const body: unknown = await request.json()
    const hasil = await buatPengumumanDarurat(db, aktor, body)
    if (!hasil.ok) {
      return jsonRemote(
        request,
        {
          ok: false,
          butuhKonfirmasi: true,
          aktifSaatIni: {
            id: hasil.aktifSaatIni.id,
            judul: hasil.aktifSaatIni.judul,
            selesai: hasil.aktifSaatIni.selesai.toISOString(),
          },
        },
        409,
      )
    }
    return jsonRemote(
      request,
      {
        ok: true,
        darurat: {
          id: hasil.baris.id,
          judul: hasil.baris.judul,
          isi: hasil.baris.isi,
          mulai: hasil.baris.mulai.toISOString(),
          selesai: hasil.baris.selesai.toISOString(),
        },
      },
      201,
    )
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
