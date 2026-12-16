import { and, eq, gte, isNull, lt, lte } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  inventarisBarang,
  inventarisPeminjaman,
  inventarisPerawatan,
  jadwalSalat,
  petugasJumat,
} from '#/lib/db/schema'
import {
  JENDELA_PENGINGAT_SERVIS_HARI,
  hitungServisAktifPerBarang,
} from '#/lib/inventaris/baca'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

export type KodePeringatan =
  | 'jadwal-cadangan'
  | 'sinkron-gagal'
  | 'petugas-jumat-kosong'
  | 'inventaris-pinjaman-terlambat'
  | 'inventaris-servis-jatuh-tempo'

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

  const [pinjamTerlambat, barangAktif, semuaPerawatan] = await Promise.all([
    db
      .select({ id: inventarisPeminjaman.id })
      .from(inventarisPeminjaman)
      .where(
        and(
          eq(inventarisPeminjaman.masjidId, m.id),
          eq(inventarisPeminjaman.status, 'dipinjam'),
          lt(inventarisPeminjaman.jatuhTempoKembali, hariIni),
        ),
      ),
    db
      .select({ id: inventarisBarang.id })
      .from(inventarisBarang)
      .where(
        and(
          eq(inventarisBarang.masjidId, m.id),
          isNull(inventarisBarang.diarsipkanPada),
        ),
      ),
    db
      .select({
        barangId: inventarisPerawatan.barangId,
        tanggalServis: inventarisPerawatan.tanggalServis,
        jadwalBerikutnya: inventarisPerawatan.jadwalBerikutnya,
      })
      .from(inventarisPerawatan)
      .where(eq(inventarisPerawatan.masjidId, m.id)),
  ])

  if (pinjamTerlambat.length > 0) {
    hasil.push({
      kode: 'inventaris-pinjaman-terlambat',
      pesan: `${pinjamTerlambat.length} peminjaman inventaris melewati jatuh tempo pengembalian`,
    })
  }

  const aktifIds = new Set(barangAktif.map((b) => b.id))
  const batasServis = tambahHari(hariIni, JENDELA_PENGINGAT_SERVIS_HARI)
  const servisPerBarang = hitungServisAktifPerBarang(
    semuaPerawatan.filter((p) => aktifIds.has(p.barangId)),
  )
  let jumlahServisJatuhTempo = 0
  for (const info of servisPerBarang.values()) {
    if (info.servisBerikutnya && info.servisBerikutnya <= batasServis) {
      jumlahServisJatuhTempo += 1
    }
  }
  if (jumlahServisJatuhTempo > 0) {
    hasil.push({
      kode: 'inventaris-servis-jatuh-tempo',
      pesan: `${jumlahServisJatuhTempo} barang inventaris mendekati atau melewati jadwal perawatan berkala`,
    })
  }

  return hasil
}
