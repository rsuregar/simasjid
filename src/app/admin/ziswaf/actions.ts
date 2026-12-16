'use server'

import { revalidatePath } from 'next/cache'
import { db } from '#/lib/db/client'
import {
  jalankanAturTampilTvKurban,
  jalankanAturTampilTvZakat,
  jalankanBatalPesertaKurban,
  jalankanBatalZakatSalur,
  jalankanBatalZakatTerima,
  jalankanBuatKurbanPeriode,
  jalankanBuatZakatPeriode,
  jalankanCatatDistribusiKurban,
  jalankanCatatZakatSalur,
  jalankanCatatZakatTerima,
  jalankanDaftarPesertaKurban,
  jalankanLunasiPesertaKurban,
  jalankanTambahHewanKurban,
  jalankanTandaiTerkirimDistribusi,
  jalankanTandaiTersalurkanZakat,
  jalankanUbahStatusHewanKurban,
} from '#/lib/ziswaf/aksi'
import { pesanGalat, sesiPeranAtauError } from '../sesi-aksi'

type HasilAksi = { ok: true } | { ok: false; error: string }

function segarkanHalaman() {
  revalidatePath('/admin/ziswaf')
}

export async function buatZakatPeriodeAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanBuatZakatPeriode(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function aturTampilTvZakatAction(
  periodeId: number,
  tampilDiTv: boolean,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanAturTampilTvZakat(db, s.pengguna, periodeId, tampilDiTv, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function catatZakatTerimaAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanCatatZakatTerima(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function batalZakatTerimaAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanBatalZakatTerima(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function catatZakatSalurAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanCatatZakatSalur(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function tandaiTersalurkanZakatAction(
  salurId: number,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanTandaiTersalurkanZakat(db, s.pengguna, salurId, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function batalZakatSalurAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanBatalZakatSalur(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function buatKurbanPeriodeAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanBuatKurbanPeriode(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function aturTampilTvKurbanAction(
  periodeId: number,
  tampilDiTv: boolean,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanAturTampilTvKurban(db, s.pengguna, periodeId, tampilDiTv, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function tambahHewanKurbanAction(input: unknown): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanTambahHewanKurban(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function ubahStatusHewanKurbanAction(
  hewanId: number,
  status: 'terbuka' | 'penuh' | 'disembelih' | 'selesai',
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanUbahStatusHewanKurban(db, s.pengguna, hewanId, status, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function daftarPesertaKurbanAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanDaftarPesertaKurban(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function lunasiPesertaKurbanAction(
  pesertaId: number,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanLunasiPesertaKurban(db, s.pengguna, pesertaId, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function batalPesertaKurbanAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanBatalPesertaKurban(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function catatDistribusiKurbanAction(
  input: unknown,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanCatatDistribusiKurban(db, s.pengguna, input, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}

export async function tandaiTerkirimDistribusiAction(
  distribusiId: number,
): Promise<HasilAksi> {
  const s = await sesiPeranAtauError('admin', 'bendahara')
  if (!s.ok) return s
  try {
    await jalankanTandaiTerkirimDistribusi(db, s.pengguna, distribusiId, {
      masjidId: s.pengguna.masjidId,
    })
    segarkanHalaman()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: pesanGalat(e, 'Gagal memproses data ZISWAF') }
  }
}
