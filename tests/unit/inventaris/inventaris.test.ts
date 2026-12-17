import { afterEach, describe, expect, it } from 'vitest'
import { daftarPeringatan } from '#/lib/admin/peringatan'
import {
  InventarisError,
  jalankanArsipkanBarangInventaris,
  jalankanBatalPeminjaman,
  jalankanCatatPeminjaman,
  jalankanCatatPerawatan,
  jalankanKembalikanPeminjaman,
  jalankanSimpanBarangInventaris,
  type PenggunaInventaris,
} from '#/lib/inventaris/aksi'
import { daftarWakafPublik, muatHalamanInventaris } from '#/lib/inventaris/baca'
import { buatBerkasCsvInventaris } from '#/lib/inventaris/ekspor'
import { user } from '#/lib/db/auth-schema'
import { masjid } from '#/lib/db/schema'
import { eq } from 'drizzle-orm'
import { buatMasjidBaruUntukOwner, simpanMasjid } from '#/lib/masjid/repo'
import { buatDbUji } from '../db/helper'

const NOW = Date.parse('2026-12-16T04:00:00Z') // 2026-12-16 12:00 WITA

const adminMasjid1: PenggunaInventaris = {
  id: 'u-admin-1',
  nama: 'Admin Masjid 1',
  peran: ['admin'],
  nonaktifPada: null,
  masjidId: 1,
}

const editorMasjid1: PenggunaInventaris = {
  id: 'u-editor-1',
  nama: 'Editor Sarpras',
  peran: ['editor'],
  nonaktifPada: null,
  masjidId: 1,
}

const bendaharaMasjid1: PenggunaInventaris = {
  id: 'u-bendahara-1',
  nama: 'Bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
  masjidId: 1,
}

describe('M6 · Inventaris & Aset Masjid', () => {
  let tutup: (() => Promise<void>) | null = null
  afterEach(async () => {
    if (tutup) {
      await tutup()
      tutup = null
    }
  })

  async function siapkanMasjid(db: Awaited<ReturnType<typeof buatDbUji>>['db']) {
    await simpanMasjid(db, {
      nama: 'Masjid Al Akhyar',
      alamat: 'Jl. Utama 1',
      lat: -5.14,
      lng: 119.43,
      zonaWaktu: 'Asia/Makassar',
    })
  }

  it('CRUD barang + penomoran otomatis + validasi stok peminjaman + pengembalian + arsip', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await siapkanMasjid(uji.db)

    // Bendahara tidak berhak kelola inventaris
    await expect(
      jalankanSimpanBarangInventaris(uji.db, bendaharaMasjid1, {
        nama: 'AC Split 2 PK',
        kategori: 'pendingin',
        jumlah: 4,
        satuan: 'unit',
        kondisi: 'baik',
        lokasi: 'Ruang Utama',
        sumber: 'kas',
      }),
    ).rejects.toThrow()

    // Editor bisa menambah barang dengan kode otomatis INV-001
    const r1 = await jalankanSimpanBarangInventaris(uji.db, editorMasjid1, {
      nama: 'Tenda Lipat 3x3',
      kategori: 'perabot',
      jumlah: 2,
      satuan: 'unit',
      kondisi: 'baik',
      lokasi: 'Gudang',
      sumber: 'wakaf',
      nilaiEstimasi: 3_000_000,
    })
    expect(r1.barang.kode).toBe('INV-001')

    // Catat peminjaman 2 unit -> stok habis (tersedia 0)
    const p1 = await jalankanCatatPeminjaman(uji.db, editorMasjid1, {
      barangId: r1.barang.id,
      peminjamNama: 'Bpk. Ahmad',
      peminjamKontak: '08123456789',
      jumlah: 2,
      tanggalPinjam: '2026-12-10',
      jatuhTempoKembali: '2026-12-14', // sudah lewat dari NOW (16 Des) -> terlambat
      keperluan: 'Pengajian RT 03',
    })
    expect(p1.peminjaman.status).toBe('dipinjam')

    // Pinjam lagi 1 unit ditolak karena stok 0
    await expect(
      jalankanCatatPeminjaman(uji.db, adminMasjid1, {
        barangId: r1.barang.id,
        peminjamNama: 'Bpk. Budi',
        jumlah: 1,
        tanggalPinjam: '2026-12-16',
      }),
    ).rejects.toBeInstanceOf(InventarisError)

    // Arsipkan saat sedang dipinjam ditolak
    await expect(
      jalankanArsipkanBarangInventaris(uji.db, adminMasjid1, r1.barang.id),
    ).rejects.toThrow(/sedang dipinjam/i)

    // Muat halaman menunjukkan 2 sedang dipinjam, 0 tersedia, 1 terlambat
    const sebelumKembali = await muatHalamanInventaris(uji.db, 1, NOW)
    expect(sebelumKembali.ringkasan.sedangDipinjam).toBe(2)
    expect(sebelumKembali.ringkasan.pinjamanTerlambat).toBe(1)
    expect(sebelumKembali.barang[0]!.tersedia).toBe(0)

    // Peringatan Beranda Admin mendeteksi pinjaman terlambat
    const peringatanAwal = await daftarPeringatan(uji.db, NOW, 1)
    expect(
      peringatanAwal.some((p) => p.kode === 'inventaris-pinjaman-terlambat'),
    ).toBe(true)

    // Kembalikan barang sekaligus ubah kondisi barang jadi perlu_perbaikan
    await jalankanKembalikanPeminjaman(uji.db, adminMasjid1, {
      id: p1.peminjaman.id,
      kondisiKembali: 'perlu_perbaikan',
      perbaruiKondisiBarang: true,
      catatanKembali: 'Rangka kaki sedikit bengkok',
    })

    const sesudahKembali = await muatHalamanInventaris(uji.db, 1, NOW)
    expect(sesudahKembali.ringkasan.sedangDipinjam).toBe(0)
    expect(sesudahKembali.ringkasan.pinjamanTerlambat).toBe(0)
    expect(sesudahKembali.barang[0]!.tersedia).toBe(2)
    expect(sesudahKembali.barang[0]!.kondisi).toBe('perlu_perbaikan')

    // Setelah kembali, arsip berhasil
    await jalankanArsipkanBarangInventaris(uji.db, adminMasjid1, r1.barang.id)
    const setelahArsip = await muatHalamanInventaris(uji.db, 1, NOW)
    expect(setelahArsip.barang).toHaveLength(0)
  })

  it('perawatan berkala memicu peringatan 7 hari sebelumnya dan hilang setelah servis baru dicatat', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await siapkanMasjid(uji.db)

    const { barang } = await jalankanSimpanBarangInventaris(
      uji.db,
      adminMasjid1,
      {
        nama: 'AC Ruang Utama',
        kategori: 'pendingin',
        jumlah: 6,
        satuan: 'unit',
        kondisi: 'baik',
        lokasi: 'Ruang Utama',
        sumber: 'kas',
      },
    )

    // Jadwal berikutnya 2026-12-20 -> dalam jendela 7 hari dari 2026-12-16
    await jalankanCatatPerawatan(uji.db, adminMasjid1, {
      barangId: barang.id,
      judul: 'Cuci AC rutin',
      tanggalServis: '2026-09-20',
      jadwalBerikutnya: '2026-12-20',
      biaya: 450_000,
      pelaksana: 'CV Sejuk',
    })

    const p1 = await daftarPeringatan(uji.db, NOW, 1)
    expect(p1.some((p) => p.kode === 'inventaris-servis-jatuh-tempo')).toBe(
      true,
    )

    // Catat servis baru hari ini dengan jadwal 3 bulan lagi -> peringatan hilang!
    await jalankanCatatPerawatan(uji.db, adminMasjid1, {
      barangId: barang.id,
      judul: 'Cuci AC Desember',
      tanggalServis: '2026-12-16',
      jadwalBerikutnya: '2027-03-16',
      biaya: 450_000,
    })

    const p2 = await daftarPeringatan(uji.db, NOW, 1)
    expect(p2.some((p) => p.kode === 'inventaris-servis-jatuh-tempo')).toBe(
      false,
    )
  })

  it('isolasi ketat antar masjid dan ekspor CSV aman dari formula injection', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await siapkanMasjid(uji.db)

    await uji.db.insert(user).values({
      id: 'owner-1',
      name: 'Owner Uji',
      email: 'owner@uji.id',
      emailVerified: true,
      peran: ['owner', 'admin'],
    })

    const hasilMasjid2 = await buatMasjidBaruUntukOwner(uji.db, 'owner-1', {
      nama: 'Masjid Kedua',
      alamat: 'Jl. Dua',
      provinsi: null,
      kabkota: null,
      lat: -5.15,
      lng: 119.44,
      zonaWaktu: 'Asia/Makassar',
    })
    if (!hasilMasjid2.ok) throw new Error(hasilMasjid2.alasan)
    const adminMasjid2: PenggunaInventaris = {
      id: 'u-admin-2',
      nama: 'Admin Masjid 2',
      peran: ['admin'],
      nonaktifPada: null,
      masjidId: hasilMasjid2.masjid.id,
    }

    // Masjid 1 tambah barang dengan potensi CSV formula injection di catatan
    const { barang: b1 } = await jalankanSimpanBarangInventaris(
      uji.db,
      adminMasjid1,
      {
        nama: 'Sound Portable',
        kategori: 'elektronik',
        jumlah: 1,
        satuan: 'set',
        kondisi: 'baik',
        lokasi: 'Sekretariat',
        sumber: 'hibah',
        catatan: '=CMD("calc")',
      },
    )

    // Masjid 2 tidak bisa pinjam atau arsipkan barang milik Masjid 1
    await expect(
      jalankanCatatPeminjaman(uji.db, adminMasjid2, {
        barangId: b1.id,
        peminjamNama: 'Penyusup',
        jumlah: 1,
        tanggalPinjam: '2026-12-16',
      }),
    ).rejects.toBeInstanceOf(InventarisError)

    await expect(
      jalankanArsipkanBarangInventaris(uji.db, adminMasjid2, b1.id),
    ).rejects.toBeInstanceOf(InventarisError)

    // Batal peminjaman aktif bekerja untuk masjid pemiliknya
    const pinjam = await jalankanCatatPeminjaman(uji.db, adminMasjid1, {
      barangId: b1.id,
      peminjamNama: 'Warga',
      jumlah: 1,
      tanggalPinjam: '2026-12-16',
    })
    await expect(
      jalankanBatalPeminjaman(uji.db, adminMasjid2, pinjam.peminjaman.id),
    ).rejects.toBeInstanceOf(InventarisError)
    await jalankanBatalPeminjaman(uji.db, adminMasjid1, pinjam.peminjaman.id)

    // CSV Masjid 1 berisi barang dan menetralisir '=CMD("calc")'
    const csv1 = await buatBerkasCsvInventaris(uji.db, adminMasjid1, NOW)
    expect(csv1.namaBerkas).toBe('inventaris-masjid-2026-12-16.csv')
    expect(csv1.isi).toContain('Sound Portable')
    expect(csv1.isi).toContain("'=CMD")

    // CSV Masjid 2 tidak memuat barang Masjid 1
    const csv2 = await buatBerkasCsvInventaris(uji.db, adminMasjid2, NOW)
    expect(csv2.isi).not.toContain('Sound Portable')
  })

  it('daftarWakafPublik hanya menampilkan aset wakaf aktif tanpa nilai/catatan saat sakelar aktif', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await siapkanMasjid(uji.db)

    await jalankanSimpanBarangInventaris(uji.db, adminMasjid1, {
      nama: 'Karpet Sajadah Turki',
      kategori: 'karpet_ibadah',
      jumlah: 10,
      satuan: 'gulung',
      kondisi: 'baik',
      lokasi: 'Ruang Utama',
      sumber: 'wakaf',
      nilaiEstimasi: 25_000_000,
      catatan: 'Wakaf H. Fulan Rahasia',
    })
    await jalankanSimpanBarangInventaris(uji.db, adminMasjid1, {
      nama: 'Kipas Angin Kas',
      kategori: 'pendingin',
      jumlah: 4,
      satuan: 'unit',
      kondisi: 'baik',
      lokasi: 'Serambi',
      sumber: 'kas',
    })

    // Default tampilkanWakafPublik = false -> kosong
    expect(await daftarWakafPublik(uji.db, 1)).toEqual([])

    // Aktifkan sakelar wakaf publik
    await uji.db
      .update(masjid)
      .set({ tampilkanWakafPublik: true })
      .where(eq(masjid.id, 1))

    const publik = await daftarWakafPublik(uji.db, 1)
    expect(publik).toHaveLength(1)
    expect(publik[0].nama).toBe('Karpet Sajadah Turki')
    expect(publik[0].jumlah).toBe(10)
    expect(JSON.stringify(publik)).not.toContain('25000000')
    expect(JSON.stringify(publik)).not.toContain('Fulan')
  })
})
