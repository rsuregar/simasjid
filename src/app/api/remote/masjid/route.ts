import { getAuth } from '#/lib/auth/auth'
import { db } from '#/lib/db/client'
import { bacaKonteksAdmin } from '#/lib/masjid/konteks'
import { daftarMasjidUntukPengguna } from '#/lib/masjid/repo'
import { responsOptionsRemote } from '#/lib/remote/cors'
import { jsonRemote, tanganiGalatRemote } from '#/lib/remote/sesi-api'

export const dynamic = 'force-dynamic'

export async function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

/**
 * Mengembalikan daftar masjid yang boleh dikendalikan pengguna via Remote
 * (khusus peran owner/admin/editor) agar Masjid Switcher bekerja di PWA & APK.
 */
export async function GET(request: Request) {
  try {
    const auth = await getAuth()
    const sesi = await auth.api.getSession({ headers: request.headers })
    if (!sesi || sesi.user.nonaktifPada) {
      return jsonRemote(
        request,
        { error: 'Harus masuk terlebih dahulu', kode: 'belum_masuk' },
        401,
      )
    }

    const akses = await daftarMasjidUntukPengguna(
      db,
      sesi.user.id,
      sesi.user.peran ?? [],
    )
    const bolehRemote = akses.filter(
      (a) =>
        a.adalahOwner ||
        a.peran.includes('admin') ||
        a.peran.includes('editor'),
    )
    if (bolehRemote.length === 0) {
      return jsonRemote(
        request,
        {
          error: 'Akses Remote khusus untuk peran Admin atau Editor',
          kode: 'dilarang',
        },
        403,
      )
    }

    const dimintaRaw = request.headers.get('x-masjid-id')?.trim()
    const diminta =
      dimintaRaw && /^\d+$/.test(dimintaRaw) ? Number(dimintaRaw) : undefined
    const konteks = await bacaKonteksAdmin(db, sesi, diminta)
    const masjidAktifId =
      konteks && bolehRemote.some((a) => a.masjid.id === konteks.masjidId)
        ? konteks.masjidId
        : bolehRemote[0].masjid.id

    return jsonRemote(request, {
      masjidAktifId,
      daftar: bolehRemote.map((a) => ({
        id: a.masjid.id,
        nama: a.masjid.nama,
        slug: a.masjid.slug,
      })),
    })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
