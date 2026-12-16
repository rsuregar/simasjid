import { and, eq, gte, lte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import { jadwalSalat, petugasJumat } from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export type KodePeringatan =
  | 'jadwal-cadangan'
  | 'sinkron-gagal'
  | 'petugas-jumat-kosong'

export type Peringatan = {
  kode: KodePeringatan
  pesan: string
}

const DUA_HARI_MS = 2 * 86_400_000

export async function daftarPeringatan(
  db: Db,
  nowMs: number,
  masjidId: number = 1,
): Promise<Peringatan[]> {
  const m = await bacaMasjid(db, masjidId)
  if (!m) return []

  const zona = m.zonaWaktu as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const akhir = tambahHari(hariIni, 6)

  const baris = await db
    .select({ tanggal: jadwalSalat.tanggal, sumber: jadwalSalat.sumber })
    .from(jadwalSalat)
    .where(
      and(
        eq(jadwalSalat.masjidId, m.id),
        gte(jadwalSalat.tanggal, hariIni),
        lte(jadwalSalat.tanggal, akhir),
      ),
    )

  const sumberByTanggal = new Map(baris.map((b) => [b.tanggal, b.sumber]))
  let cadangan = 0
  for (let i = 0; i < 7; i++) {
    const tanggal = tambahHari(hariIni, i)
    const sumber = sumberByTanggal.get(tanggal)
    if (!sumber || sumber === 'hitung') cadangan++
  }

  const hasil: Peringatan[] = []
  if (cadangan > 0) {
    hasil.push({
      kode: 'jadwal-cadangan',
      pesan: `Jadwal ${cadangan} hari ke depan memakai perhitungan lokal karena jadwal Kemenag belum berhasil diambil. Coba ambil ulang`,
    })
  }

  if (
    m.sinkronGagalSejak &&
    m.sinkronGagalSejak.getTime() <= nowMs - DUA_HARI_MS
  ) {
    hasil.push({
      kode: 'sinkron-gagal',
      pesan:
        'Sinkronisasi jadwal Kemenag gagal selama 2 hari atau lebih. Periksa koneksi atau nama wilayah lalu coba ambil ulang',
    })
  }

  let tanggalJumat: string | null = null
  for (let i = 0; i < 7; i++) {
    const tanggal = tambahHari(hariIni, i)
    if (new Date(`${tanggal}T12:00:00Z`).getUTCDay() === 5) {
      tanggalJumat = tanggal
      break
    }
  }

  if (tanggalJumat) {
    const [petugas] = await db
      .select({ khatib: petugasJumat.khatib })
      .from(petugasJumat)
      .where(
        and(
          eq(petugasJumat.masjidId, m.id),
          eq(petugasJumat.tanggal, tanggalJumat),
        ),
      )
      .limit(1)
    if (!petugas || petugas.khatib.trim() === '') {
      hasil.push({
        kode: 'petugas-jumat-kosong',
        pesan: 'Petugas Jumat ini belum diisi',
      })
    }
  }

  return hasil
}
