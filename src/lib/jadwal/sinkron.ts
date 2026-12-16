import { and, between, eq, gte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { jadwalSalat, ramadan } from '#/lib/db/schema'
import * as equran from '#/lib/equran/client'
import { hitungJadwal } from '#/lib/jadwal/hitung'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'

export type EquranClient = Pick<
  typeof equran,
  'ambilJadwalBulan' | 'ambilImsakiyah'
>

type HasilBulan = 'kemenag' | 'hitung' | 'dilewati'
export type HasilSinkron = {
  bulan: { tahun: number; bulan: number; hasil: HasilBulan }[]
  ramadan: 'diperbarui' | 'tidak-ada' | 'gagal'
}

function hariDalamBulan(tahun: number, bulan: number): string[] {
  const awal = `${tahun}-${String(bulan).padStart(2, '0')}-01`
  const n = new Date(Date.UTC(tahun, bulan, 0)).getUTCDate()
  return Array.from({ length: n }, (_, i) => tambahHari(awal, i))
}

async function sinkronBulan(
  db: Db,
  m: NonNullable<Awaited<ReturnType<typeof bacaMasjid>>>,
  tahun: number,
  bulan: number,
  now: Date,
  client: EquranClient,
  paksa: boolean,
): Promise<HasilBulan> {
  const hari = hariDalamBulan(tahun, bulan)
  const ada = await db
    .select({ tanggal: jadwalSalat.tanggal, sumber: jadwalSalat.sumber })
    .from(jadwalSalat)
    .where(
      and(
        eq(jadwalSalat.masjidId, m.id),
        between(jadwalSalat.tanggal, hari[0], hari[hari.length - 1]),
      ),
    )
  const kemenag = ada.filter((r) => r.sumber === 'kemenag').length
  if (!paksa && kemenag === hari.length) return 'dilewati'

  let dariKemenag: Awaited<ReturnType<EquranClient['ambilJadwalBulan']>> = []
  if (m.provinsi && m.kabkota) {
    try {
      dariKemenag = await client.ambilJadwalBulan(
        m.provinsi,
        m.kabkota,
        bulan,
        tahun,
      )
    } catch (err) {
      console.warn('[sinkron] jadwal bulan gagal diambil', err)
      dariKemenag = [] // gagal apa pun: data lama tidak disentuh
    }
  }

  await db.transaction(async (tx) => {
    for (const j of dariKemenag) {
      const baris = {
        ...j,
        masjidId: m.id,
        sumber: 'kemenag' as const,
        diambilPada: now,
      }
      await tx
        .insert(jadwalSalat)
        .values(baris)
        .onConflictDoUpdate({
          target: [jadwalSalat.masjidId, jadwalSalat.tanggal],
          set: baris,
        })
    }
    // Cadangan hanya untuk hari tanpa baris sama sekali.
    const terisi = new Set([
      ...ada.map((r) => r.tanggal),
      ...dariKemenag.map((j) => j.tanggal),
    ])
    for (const tanggal of hari.filter((t) => !terisi.has(t))) {
      await tx
        .insert(jadwalSalat)
        .values({
          ...hitungJadwal(tanggal, m.lat, m.lng, m.zonaWaktu as never),
          masjidId: m.id,
          sumber: 'hitung',
          diambilPada: now,
        })
        .onConflictDoNothing()
    }
  })

  const lengkap = dariKemenag.length >= hari.length
  return lengkap ? 'kemenag' : 'hitung'
}

async function jalankan(
  db: Db,
  nowMs: number,
  client: EquranClient,
  paksa: boolean,
  lokasiBerubah: boolean,
  masjidId: number = 1,
): Promise<HasilSinkron> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) throw new Error('Masjid belum diatur')
  const now = new Date(nowMs)

  if (lokasiBerubah) {
    // Jadwal kota lama tidak boleh bertahan; baris sebelum hari ini dipertahankan.
    await db
      .delete(jadwalSalat)
      .where(
        and(
          eq(jadwalSalat.masjidId, m.id),
          gte(jadwalSalat.tanggal, tanggalDiZona(nowMs, m.zonaWaktu as never)),
        ),
      )
  }

  const [tahun0, bulan0] = tanggalDiZona(nowMs, m.zonaWaktu as never)
    .split('-')
    .map(Number) as [number, number]
  const depan =
    bulan0 === 12
      ? { tahun: tahun0 + 1, bulan: 1 }
      : { tahun: tahun0, bulan: bulan0 + 1 }

  const bulan: HasilSinkron['bulan'] = []
  for (const { tahun, bulan: b } of [{ tahun: tahun0, bulan: bulan0 }, depan]) {
    bulan.push({
      tahun,
      bulan: b,
      hasil: await sinkronBulan(db, m, tahun, b, now, client, paksa),
    })
  }

  let hasilRamadan: HasilSinkron['ramadan'] = 'tidak-ada'
  if (m.provinsi && m.kabkota) {
    let r: Awaited<ReturnType<EquranClient['ambilImsakiyah']>> | undefined
    try {
      r = await client.ambilImsakiyah(m.provinsi, m.kabkota)
    } catch (err) {
      console.warn('[sinkron] imsakiyah gagal diambil', err)
      hasilRamadan = 'gagal'
    }
    if (r) {
      const baris = { ...r, diambilPada: now }
      await db
        .insert(ramadan)
        .values(baris)
        .onConflictDoUpdate({ target: ramadan.tahunHijriah, set: baris })
      hasilRamadan = 'diperbarui'
    }
  }

  const gagal = bulan.some((b) => b.hasil === 'hitung')
  await simpanMasjid(
    db,
    gagal
      ? { sinkronGagalSejak: m.sinkronGagalSejak ?? now }
      : { sinkronBerhasilPada: now, sinkronGagalSejak: null },
    m.id,
  )
  return { bulan, ramadan: hasilRamadan }
}

export function sinkronJadwal(
  db: Db,
  nowMs: number,
  client: EquranClient = equran,
  masjidId: number = 1,
): Promise<HasilSinkron> {
  return jalankan(db, nowMs, client, false, false, masjidId)
}

/**
 * Seperti `sinkronJadwal` tetapi tidak melewati bulan yang sudah lengkap.
 * `lokasiBerubah` menghapus jadwal mulai hari ini lebih dulu agar tidak ada
 * waktu kota lama tersisa bila pengambilan gagal.
 */
export function ambilUlang(
  db: Db,
  nowMs: number,
  client: EquranClient = equran,
  opsi: { lokasiBerubah?: boolean; masjidId?: number } = {},
): Promise<HasilSinkron> {
  return jalankan(
    db,
    nowMs,
    client,
    true,
    opsi.lokasiBerubah ?? false,
    opsi.masjidId ?? 1,
  )
}
