import {
  and,
  asc,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  lte,
  sql,
} from 'drizzle-orm'
import { punyaPeran, type Peran } from '#/lib/auth/peran'
import {
  jadwalSalat,
  masjid,
  ramadan,
  tvPairing,
  tvPerangkat,
  tvPerintah,
} from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { terapkanKoreksi } from '#/lib/jadwal/koreksi'
import type { JadwalHari } from '#/lib/jadwal/types'
import { bacaMasjid } from '#/lib/masjid/repo'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import { segarkanTv } from '#/lib/tv/segarkan'
import { apakahRamadan, geserPeriodeRamadan } from '#/lib/jadwal/ramadan'
import { tambahHari, tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import {
  buatKodePairing,
  buatTokenAcak,
  cocokHashToken,
  dekripsiToken,
  enkripsiToken,
  hashToken,
} from './kripto'
import { segarkanSinyalTv } from './segarkan-sinyal'
import {
  SkemaAckTv,
  SkemaKirimPerintah,
  SkemaMulaiPairing,
  SkemaPasangkanPerangkat,
  SkemaUbahPerangkat,
  SkemaUuidPerangkat,
} from './skema'
import { PERINTAH_TERKUNCI_SAAT_SALAT, type StatusTerakhirTv } from './types'

export const DURASI_PAIRING_MS = 10 * 60_000
export const DURASI_SESI_AKTIF_MS = 3 * 60_000
export const TTL_PERINTAH_MEDIA_MS = 60_000
export const TTL_PERINTAH_SISTEM_MS = 15 * 60_000

export type PenggunaRemote = {
  id: string
  name?: string | null
  peran: string[]
  nonaktifPada: Date | null
  masjidId?: number
}

export type DepsRemote = {
  nowMs?: number
  segarkanSinyal?: (perangkatId?: string) => Promise<void>
  segarkanTv?: (masjidId?: number) => Promise<void>
  secretEnkripsi?: string
}

export class GalatRemoteError extends Error {
  status: number
  kode: string
  constructor(status: number, kode: string, message: string) {
    super(message)
    this.status = status
    this.kode = kode
  }
}

export function pastikanPenggunaRemote(
  pengguna: PenggunaRemote | null,
  ...peranDiizinkan: Peran[]
): PenggunaRemote {
  if (!pengguna) {
    throw new GalatRemoteError(
      401,
      'belum_masuk',
      'Harus masuk terlebih dahulu',
    )
  }
  if (!punyaPeran(pengguna, ...peranDiizinkan)) {
    throw new GalatRemoteError(
      403,
      'dilarang',
      'Akses Remote khusus untuk peran Admin atau Editor',
    )
  }
  return pengguna
}

export async function mulaiPairingTv(
  db: Db,
  input: unknown,
  deps?: DepsRemote,
): Promise<{
  kode: string
  secretPolling: string
  kadaluwarsaPada: string
}> {
  const data = SkemaMulaiPairing.parse(input ?? {})
  const nowMs = deps?.nowMs ?? Date.now()
  const kadaluwarsa = new Date(nowMs + DURASI_PAIRING_MS)
  const secretPolling = buatTokenAcak(32)
  const secretPollingHash = hashToken(secretPolling)

  // Bersihkan pairing kedaluwarsa secara oportunistik agar tabel tetap ringkas.
  await db
    .delete(tvPairing)
    .where(lte(tvPairing.kadaluwarsaPada, new Date(nowMs)))

  for (let percobaan = 0; percobaan < 5; percobaan++) {
    const kode = buatKodePairing()
    const [inserted] = await db
      .insert(tvPairing)
      .values({
        kode,
        secretPollingHash,
        infoPerangkat: data.infoPerangkat,
        kadaluwarsaPada: kadaluwarsa,
      })
      .onConflictDoNothing({ target: tvPairing.kode })
      .returning({ kode: tvPairing.kode })

    if (inserted) {
      return {
        kode: inserted.kode,
        secretPolling,
        kadaluwarsaPada: kadaluwarsa.toISOString(),
      }
    }
  }

  throw new GalatRemoteError(
    500,
    'gagal_kode',
    'Tidak dapat membuat kode pairing unik. Coba lagi.',
  )
}

export async function konfirmasiPairingTv(
  db: Db,
  pengguna: PenggunaRemote | null,
  input: unknown,
  deps?: DepsRemote,
): Promise<{ perangkatId: string; nama: string }> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const data = SkemaPasangkanPerangkat.parse(input)
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)

  const deviceToken = buatTokenAcak(32)
  const tokenHash = hashToken(deviceToken)
  const tokenSiapAmbilEnc = enkripsiToken(deviceToken, deps?.secretEnkripsi)
  const lanSecret = buatTokenAcak(32)
  const lanSecretEnc = enkripsiToken(lanSecret, deps?.secretEnkripsi)

  return db.transaction(async (tx) => {
    const [entri] = await tx
      .select()
      .from(tvPairing)
      .where(eq(tvPairing.kode, data.kode))
      .limit(1)

    if (!entri) {
      throw new GalatRemoteError(
        404,
        'kode_tidak_ditemukan',
        'Kode pairing tidak ditemukan',
      )
    }
    if (entri.kadaluwarsaPada.getTime() <= nowMs) {
      throw new GalatRemoteError(
        410,
        'kode_kedaluwarsa',
        'Kode pairing sudah kedaluwarsa. Muat ulang kode di layar TV.',
      )
    }
    if (entri.perangkatId) {
      throw new GalatRemoteError(
        409,
        'kode_sudah_dipakai',
        'Kode pairing ini sudah digunakan',
      )
    }

    const masjidId = aktor.masjidId ?? 1
    const [perangkat] = await tx
      .insert(tvPerangkat)
      .values({
        masjidId,
        nama: data.nama,
        tokenHash,
        lanSecretEnc,
        versiApp: entri.infoPerangkat.versiApp ?? null,
        dibuatOleh: aktor.id,
        dibuatPada: now,
        terakhirTerlihat: now,
      })
      .returning({ id: tvPerangkat.id, nama: tvPerangkat.nama })

    const updated = await tx
      .update(tvPairing)
      .set({
        masjidId,
        dikonfirmasiOleh: aktor.id,
        perangkatId: perangkat.id,
        tokenSiapAmbilEnc,
      })
      .where(and(eq(tvPairing.kode, data.kode), isNull(tvPairing.perangkatId)))
      .returning({ kode: tvPairing.kode })

    if (updated.length === 0) {
      throw new GalatRemoteError(
        409,
        'kode_sudah_dipakai',
        'Kode pairing ini sudah digunakan',
      )
    }

    return { perangkatId: perangkat.id, nama: perangkat.nama }
  })
}

export type StatusPairingTvHasil =
  | { status: 'menunggu' }
  | { status: 'kedaluwarsa' }
  | { status: 'sudah_diambil' }
  | {
      status: 'terhubung'
      deviceId: string
      deviceToken: string
      nama: string
      masjidSlug?: string
      lanSecret?: string
    }

export async function ambilStatusPairingTv(
  db: Db,
  kodeMentah: string,
  secretPolling: string | null,
  deps?: DepsRemote,
): Promise<StatusPairingTvHasil> {
  const kode = kodeMentah.trim().toUpperCase()
  if (!/^[A-Z0-9]{6}$/.test(kode) || !secretPolling) {
    throw new GalatRemoteError(
      401,
      'secret_tidak_sah',
      'Kode atau kunci pairing tidak valid',
    )
  }

  const nowMs = deps?.nowMs ?? Date.now()
  const [entri] = await db
    .select()
    .from(tvPairing)
    .where(eq(tvPairing.kode, kode))
    .limit(1)

  if (!entri || !cocokHashToken(secretPolling, entri.secretPollingHash)) {
    throw new GalatRemoteError(
      401,
      'secret_tidak_sah',
      'Kode atau kunci pairing tidak valid',
    )
  }

  if (!entri.perangkatId) {
    if (entri.kadaluwarsaPada.getTime() <= nowMs) {
      return { status: 'kedaluwarsa' }
    }
    return { status: 'menunggu' }
  }

  if (!entri.tokenSiapAmbilEnc) {
    return { status: 'sudah_diambil' }
  }

  // Ambil sekali pakai secara atomik: kosongkan token_siap_ambil_enc begitu diambil.
  const [terambil] = await db
    .update(tvPairing)
    .set({ tokenSiapAmbilEnc: null })
    .where(
      and(eq(tvPairing.kode, kode), isNotNull(tvPairing.tokenSiapAmbilEnc)),
    )
    .returning({ perangkatId: tvPairing.perangkatId })

  if (!terambil || !terambil.perangkatId) {
    return { status: 'sudah_diambil' }
  }

  const deviceToken = dekripsiToken(
    entri.tokenSiapAmbilEnc,
    deps?.secretEnkripsi,
  )
  if (!deviceToken) {
    throw new GalatRemoteError(
      500,
      'token_rusak',
      'Token perangkat tidak dapat didekripsi',
    )
  }

  const [perangkat] = await db
    .select({
      id: tvPerangkat.id,
      nama: tvPerangkat.nama,
      masjidId: tvPerangkat.masjidId,
      lanSecretEnc: tvPerangkat.lanSecretEnc,
    })
    .from(tvPerangkat)
    .where(eq(tvPerangkat.id, terambil.perangkatId))
    .limit(1)

  const m = perangkat ? await bacaMasjid(db, perangkat.masjidId) : null
  const lanSecret = perangkat?.lanSecretEnc
    ? dekripsiToken(perangkat.lanSecretEnc, deps?.secretEnkripsi)
    : null

  return {
    status: 'terhubung',
    deviceId: terambil.perangkatId,
    deviceToken,
    nama: perangkat?.nama ?? 'Layar TV',
    ...(m?.slug ? { masjidSlug: m.slug } : {}),
    ...(lanSecret ? { lanSecret } : {}),
  }
}

export async function autentikasiPerangkatTv(
  db: Db,
  bearerToken: string | null,
) {
  if (!bearerToken || bearerToken.trim().length < 16) return null
  const tokenHash = hashToken(bearerToken.trim())
  const [perangkat] = await db
    .select()
    .from(tvPerangkat)
    .where(
      and(
        eq(tvPerangkat.tokenHash, tokenHash),
        isNull(tvPerangkat.dicabutPada),
      ),
    )
    .limit(1)
  return perangkat ?? null
}

export async function bacaSinyalTv(
  db: Db,
  perangkatIdMentah: string,
): Promise<{ versi: number; sesiAktifSampai: number | null } | null> {
  const parsed = SkemaUuidPerangkat.safeParse(perangkatIdMentah)
  if (!parsed.success) return null

  const [row] = await db
    .select({
      versiPerintah: tvPerangkat.versiPerintah,
      sesiAktifSampai: tvPerangkat.sesiAktifSampai,
    })
    .from(tvPerangkat)
    .where(
      and(eq(tvPerangkat.id, parsed.data), isNull(tvPerangkat.dicabutPada)),
    )
    .limit(1)

  if (!row) return null
  return {
    versi: row.versiPerintah,
    sesiAktifSampai: row.sesiAktifSampai ? row.sesiAktifSampai.getTime() : null,
  }
}

export async function ambilPerintahTv(
  db: Db,
  perangkatId: string,
  setelahId: number,
  deps?: DepsRemote,
) {
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)

  // Tandai perintah lama yang melewati TTL sebagai kedaluwarsa.
  await db
    .update(tvPerintah)
    .set({ status: 'kedaluwarsa', catatan: 'Melewati batas waktu (TTL)' })
    .where(
      and(
        eq(tvPerintah.perangkatId, perangkatId),
        eq(tvPerintah.status, 'menunggu'),
        lte(tvPerintah.kadaluwarsaPada, now),
      ),
    )

  await db
    .update(tvPerangkat)
    .set({ terakhirTerlihat: now })
    .where(eq(tvPerangkat.id, perangkatId))

  const baris = await db
    .select({
      id: tvPerintah.id,
      jenis: tvPerintah.jenis,
      payload: tvPerintah.payload,
      dibuatPada: tvPerintah.dibuatPada,
      kadaluwarsaPada: tvPerintah.kadaluwarsaPada,
      dibuatOlehNama: tvPerintah.dibuatOlehNama,
    })
    .from(tvPerintah)
    .where(
      and(
        eq(tvPerintah.perangkatId, perangkatId),
        eq(tvPerintah.status, 'menunggu'),
        gt(tvPerintah.id, Math.max(0, Math.floor(setelahId))),
        gt(tvPerintah.kadaluwarsaPada, now),
      ),
    )
    .orderBy(asc(tvPerintah.id))
    .limit(20)

  return baris.map((b) => ({
    id: b.id,
    jenis: b.jenis,
    payload: b.payload,
    dibuatPada: b.dibuatPada.toISOString(),
    kadaluwarsaPada: b.kadaluwarsaPada.toISOString(),
    dibuatOlehNama: b.dibuatOlehNama,
  }))
}

export async function catatAckTv(
  db: Db,
  perangkatId: string,
  statusLama: StatusTerakhirTv,
  input: unknown,
  deps?: DepsRemote,
): Promise<{ ok: true }> {
  const data = SkemaAckTv.parse(input ?? {})
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)

  if (data.perintahId) {
    await db
      .update(tvPerintah)
      .set({
        status: data.status ?? 'dieksekusi',
        dieksekusiPada: now,
        catatan: data.catatan ?? null,
      })
      .where(
        and(
          eq(tvPerintah.id, data.perintahId),
          eq(tvPerintah.perangkatId, perangkatId),
        ),
      )
  }

  const statusBaru: StatusTerakhirTv = data.statusTerakhir
    ? { ...statusLama, ...data.statusTerakhir }
    : statusLama

  await db
    .update(tvPerangkat)
    .set({
      terakhirTerlihat: now,
      statusTerakhir: statusBaru,
      ...(data.versiApp !== undefined ? { versiApp: data.versiApp } : {}),
    })
    .where(eq(tvPerangkat.id, perangkatId))

  return { ok: true }
}

export async function daftarPerangkatRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  deps?: DepsRemote,
) {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const rows = await db
    .select({
      id: tvPerangkat.id,
      nama: tvPerangkat.nama,
      lanSecretEnc: tvPerangkat.lanSecretEnc,
      versiPerintah: tvPerangkat.versiPerintah,
      sesiAktifSampai: tvPerangkat.sesiAktifSampai,
      versiApp: tvPerangkat.versiApp,
      statusTerakhir: tvPerangkat.statusTerakhir,
      terakhirTerlihat: tvPerangkat.terakhirTerlihat,
      dibuatPada: tvPerangkat.dibuatPada,
    })
    .from(tvPerangkat)
    .where(
      and(eq(tvPerangkat.masjidId, masjidId), isNull(tvPerangkat.dicabutPada)),
    )
    .orderBy(asc(tvPerangkat.dibuatPada))

  const hasil = []
  for (const r of rows) {
    let lanSecret = r.lanSecretEnc
      ? dekripsiToken(r.lanSecretEnc, deps?.secretEnkripsi)
      : null
    if (!lanSecret) {
      lanSecret = buatTokenAcak(32)
      const enc = enkripsiToken(lanSecret, deps?.secretEnkripsi)
      await db
        .update(tvPerangkat)
        .set({ lanSecretEnc: enc })
        .where(eq(tvPerangkat.id, r.id))
    }
    hasil.push({
      id: r.id,
      nama: r.nama,
      lanSecret,
      versiPerintah: r.versiPerintah,
      sesiAktifSampai: r.sesiAktifSampai
        ? r.sesiAktifSampai.toISOString()
        : null,
      versiApp: r.versiApp,
      statusTerakhir: r.statusTerakhir,
      terakhirTerlihat: r.terakhirTerlihat
        ? r.terakhirTerlihat.toISOString()
        : null,
      dibuatPada: r.dibuatPada.toISOString(),
    })
  }
  return hasil
}

export async function ubahNamaPerangkatRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  perangkatId: string,
  input: unknown,
): Promise<{ id: string; nama: string }> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const id = SkemaUuidPerangkat.parse(perangkatId)
  const data = SkemaUbahPerangkat.parse(input)

  const [baris] = await db
    .update(tvPerangkat)
    .set({ nama: data.nama })
    .where(
      and(
        eq(tvPerangkat.id, id),
        eq(tvPerangkat.masjidId, masjidId),
        isNull(tvPerangkat.dicabutPada),
      ),
    )
    .returning({ id: tvPerangkat.id, nama: tvPerangkat.nama })

  if (!baris) {
    throw new GalatRemoteError(
      404,
      'perangkat_tidak_ditemukan',
      'Perangkat TV tidak ditemukan',
    )
  }
  return baris
}

export async function cabutPerangkatRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  perangkatId: string,
  deps?: DepsRemote,
): Promise<{ ok: true }> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin')
  const masjidId = aktor.masjidId ?? 1
  const id = SkemaUuidPerangkat.parse(perangkatId)
  const now = new Date(deps?.nowMs ?? Date.now())

  const [baris] = await db
    .update(tvPerangkat)
    .set({ dicabutPada: now })
    .where(
      and(
        eq(tvPerangkat.id, id),
        eq(tvPerangkat.masjidId, masjidId),
        isNull(tvPerangkat.dicabutPada),
      ),
    )
    .returning({ id: tvPerangkat.id })

  if (!baris) {
    throw new GalatRemoteError(
      404,
      'perangkat_tidak_ditemukan',
      'Perangkat TV tidak ditemukan',
    )
  }

  await (deps?.segarkanSinyal ?? segarkanSinyalTv)(id)
  return { ok: true }
}

export async function perpanjangSesiRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  perangkatId: string,
  deps?: DepsRemote,
): Promise<{ perangkatId: string; sesiAktifSampai: string }> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const id = SkemaUuidPerangkat.parse(perangkatId)
  const nowMs = deps?.nowMs ?? Date.now()
  const sampai = new Date(nowMs + DURASI_SESI_AKTIF_MS)

  const [baris] = await db
    .update(tvPerangkat)
    .set({ sesiAktifSampai: sampai })
    .where(
      and(
        eq(tvPerangkat.id, id),
        eq(tvPerangkat.masjidId, masjidId),
        isNull(tvPerangkat.dicabutPada),
      ),
    )
    .returning({ id: tvPerangkat.id })

  if (!baris) {
    throw new GalatRemoteError(
      404,
      'perangkat_tidak_ditemukan',
      'Perangkat TV tidak ditemukan',
    )
  }

  await (deps?.segarkanSinyal ?? segarkanSinyalTv)(id)
  return { perangkatId: id, sesiAktifSampai: sampai.toISOString() }
}

export async function apakahTerkunciSalatSekarang(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<{ terkunci: boolean; keadaan: string | null }> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) return { terkunci: false, keadaan: null }

  const zona = m.zonaWaktu as ZonaWaktu
  const hariIniTgl = tanggalDiZona(nowMs, zona)
  const kemarinTgl = tambahHari(hariIniTgl, -1)
  const besokTgl = tambahHari(hariIniTgl, 1)

  const rows = await db
    .select()
    .from(jadwalSalat)
    .where(
      and(
        eq(jadwalSalat.masjidId, m.id),
        sql`${jadwalSalat.tanggal} in (${kemarinTgl}, ${hariIniTgl}, ${besokTgl})`,
      ),
    )
  const byTgl = new Map(rows.map((r) => [r.tanggal, r]))

  const ambilHari = (tgl: string): JadwalHari => {
    const baris = byTgl.get(tgl)
    const mentah: JadwalHari = baris
      ? {
          tanggal: baris.tanggal,
          imsak: baris.imsak,
          subuh: baris.subuh,
          terbit: baris.terbit,
          dhuha: baris.dhuha,
          dzuhur: baris.dzuhur,
          ashar: baris.ashar,
          maghrib: baris.maghrib,
          isya: baris.isya,
          sumber: baris.sumber === 'kemenag' ? 'kemenag' : 'hitung',
        }
      : hitungJadwal(tgl, m.lat, m.lng, zona)
    return terapkanKoreksi(mentah, m.koreksiMenit)
  }

  const hariIni = ambilHari(hariIniTgl)
  const besok = ambilHari(besokTgl)
  const kemarin = ambilHari(kemarinTgl)

  const ramadanRows = await db.select().from(ramadan)
  const ramadanAktif = ramadanRows.some((r) =>
    apakahRamadan(hariIniTgl, geserPeriodeRamadan(r, m.ramadanSelisihHari)),
  )

  const keadaan = hitungKeadaan({
    nowMs,
    kemarin,
    hariIni,
    besok,
    zona,
    iqamahMenit: m.iqamahMenit,
    durasiSalatMenit: m.durasiSalatMenit,
    durasiJumatMenit: m.durasiJumatMenit,
    ramadan: ramadanAktif,
  })

  const terkunci =
    keadaan.jenis === 'menjelang' ||
    keadaan.jenis === 'iqamah' ||
    keadaan.jenis === 'salat' ||
    keadaan.jenis === 'jumat'

  return { terkunci, keadaan: keadaan.jenis }
}

export async function kirimPerintahRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  input: unknown,
  deps?: DepsRemote,
): Promise<
  | {
      ok: true
      perintah: {
        id: number
        perangkatId: string
        jenis: string
        status: string
        kadaluwarsaPada: string
      }
      versiPerintah: number
    }
  | {
      ok: false
      alasan: 'terkunci_salat'
      keadaan: string
      pesan: string
    }
> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const data = SkemaKirimPerintah.parse(input)
  const nowMs = deps?.nowMs ?? Date.now()
  const now = new Date(nowMs)

  const [perangkat] = await db
    .select({ id: tvPerangkat.id })
    .from(tvPerangkat)
    .where(
      and(
        eq(tvPerangkat.id, data.perangkatId),
        eq(tvPerangkat.masjidId, masjidId),
        isNull(tvPerangkat.dicabutPada),
      ),
    )
    .limit(1)

  if (!perangkat) {
    throw new GalatRemoteError(
      404,
      'perangkat_tidak_ditemukan',
      'Perangkat TV tidak ditemukan atau sudah dicabut',
    )
  }

  const aktorNama = aktor.name?.trim() || aktor.id

  if (PERINTAH_TERKUNCI_SAAT_SALAT.has(data.jenis)) {
    const kunci = await apakahTerkunciSalatSekarang(db, nowMs, masjidId)
    if (kunci.terkunci) {
      await db.insert(tvPerintah).values({
        perangkatId: data.perangkatId,
        jenis: data.jenis,
        payload: data.payload,
        dibuatOleh: aktor.id,
        dibuatOlehNama: aktorNama,
        dibuatPada: now,
        kadaluwarsaPada: now,
        status: 'ditolak_salat',
        dieksekusiPada: now,
        catatan: `Ditolak otomatis karena masjid dalam keadaan ${kunci.keadaan}`,
      })
      return {
        ok: false,
        alasan: 'terkunci_salat',
        keadaan: kunci.keadaan ?? 'salat',
        pesan: 'Kontrol media terkunci otomatis menjelang/selama waktu salat',
      }
    }
  }

  const ttlMs = PERINTAH_TERKUNCI_SAAT_SALAT.has(data.jenis)
    ? TTL_PERINTAH_MEDIA_MS
    : TTL_PERINTAH_SISTEM_MS
  const kadaluwarsa = new Date(nowMs + ttlMs)
  const sesiSampai = new Date(nowMs + DURASI_SESI_AKTIF_MS)

  const hasil = await db.transaction(async (tx) => {
    const [baru] = await tx
      .insert(tvPerintah)
      .values({
        perangkatId: data.perangkatId,
        jenis: data.jenis,
        payload: data.payload,
        dibuatOleh: aktor.id,
        dibuatOlehNama: aktorNama,
        dibuatPada: now,
        kadaluwarsaPada: kadaluwarsa,
        status: 'menunggu',
      })
      .returning({
        id: tvPerintah.id,
        perangkatId: tvPerintah.perangkatId,
        jenis: tvPerintah.jenis,
        status: tvPerintah.status,
        kadaluwarsaPada: tvPerintah.kadaluwarsaPada,
      })

    const [updated] = await tx
      .update(tvPerangkat)
      .set({
        versiPerintah: sql`${tvPerangkat.versiPerintah} + 1`,
        sesiAktifSampai: sesiSampai,
      })
      .where(eq(tvPerangkat.id, data.perangkatId))
      .returning({ versiPerintah: tvPerangkat.versiPerintah })

    return {
      perintah: baru,
      versiPerintah: updated?.versiPerintah ?? 1,
    }
  })

  if (data.jenis === 'ganti_tema' && typeof data.payload.tema === 'string') {
    await db
      .update(masjid)
      .set({ tema: data.payload.tema })
      .where(eq(masjid.id, masjidId))
    await (deps?.segarkanTv ?? segarkanTv)(masjidId)
  }

  await (deps?.segarkanSinyal ?? segarkanSinyalTv)(data.perangkatId)

  return {
    ok: true,
    perintah: {
      id: hasil.perintah.id,
      perangkatId: hasil.perintah.perangkatId,
      jenis: hasil.perintah.jenis,
      status: hasil.perintah.status,
      kadaluwarsaPada: hasil.perintah.kadaluwarsaPada.toISOString(),
    },
    versiPerintah: hasil.versiPerintah,
  }
}

export async function riwayatPerintahRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  perangkatId?: string,
) {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const idValid = perangkatId ? SkemaUuidPerangkat.parse(perangkatId) : null

  const rows = await db
    .select({
      id: tvPerintah.id,
      perangkatId: tvPerintah.perangkatId,
      jenis: tvPerintah.jenis,
      payload: tvPerintah.payload,
      dibuatOlehNama: tvPerintah.dibuatOlehNama,
      dibuatPada: tvPerintah.dibuatPada,
      status: tvPerintah.status,
      dieksekusiPada: tvPerintah.dieksekusiPada,
      catatan: tvPerintah.catatan,
    })
    .from(tvPerintah)
    .innerJoin(tvPerangkat, eq(tvPerangkat.id, tvPerintah.perangkatId))
    .where(
      and(
        eq(tvPerangkat.masjidId, masjidId),
        idValid ? eq(tvPerintah.perangkatId, idValid) : undefined,
      ),
    )
    .orderBy(desc(tvPerintah.id))
    .limit(50)

  return rows.map((r) => ({
    id: r.id,
    perangkatId: r.perangkatId,
    jenis: r.jenis,
    payload: r.payload,
    dibuatOlehNama: r.dibuatOlehNama,
    dibuatPada: r.dibuatPada.toISOString(),
    status: r.status,
    dieksekusiPada: r.dieksekusiPada ? r.dieksekusiPada.toISOString() : null,
    catatan: r.catatan,
  }))
}
