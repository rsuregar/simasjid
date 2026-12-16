import { eq } from 'drizzle-orm'
import { afterEach, describe, expect, it } from 'vitest'
import { daftarTayangan, simpanTayangan } from '#/lib/admin/aksi-m2'
import {
  daftarPengurusMasjid,
  tambahPengurusMasjid,
} from '#/lib/admin/pengurus'
import { user } from '#/lib/db/auth-schema'
import { muatKategori, muatPos } from '#/lib/kas/baca'
import { resolusiKonteksMasjid } from '#/lib/masjid/konteks'
import {
  buatMasjidBaruUntukOwner,
  MAKS_MASJID_PER_OWNER,
} from '#/lib/masjid/repo'
import { selesaikanSetup } from '#/lib/setup/setup'
import { tanganiTv } from '#/lib/tv/api'
import { buatSnapshot } from '#/lib/tv/snapshot'
import { buatDbUji } from '../db/helper'

const NOW = Date.parse('2026-12-16T04:00:00Z')
const equranMati = {
  ambilJadwalBulan: async () => [],
  ambilImsakiyah: async () => null,
}

describe('multi-masjid: role owner (maks 3 masjid) dan isolasi admin per masjid', () => {
  let tutup: (() => Promise<void>) | null = null
  afterEach(async () => {
    if (tutup) {
      await tutup()
      tutup = null
    }
  })

  it('owner bisa membuat maksimal 3 masjid, masjid ke-4 ditolak, dan tiap masjid punya kas bawaan sendiri', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup

    const setup = await selesaikanSetup(
      uji.db,
      {
        nama: 'Pemilik Yayasan',
        email: 'owner@yayasan.id',
        kataSandi: 'sandi-panjang-owner-1',
        namaMasjid: 'Masjid Al Akhyar',
        alamat: 'Jl. Utama 1',
        provinsi: 'Sulawesi Selatan',
        kabkota: 'Kota Makassar',
        lat: -5.1476,
        lng: 119.4327,
        zonaWaktu: 'Asia/Makassar',
      },
      equranMati,
      NOW,
    )
    expect(setup.ok).toBe(true)

    const [owner] = await uji.db
      .select()
      .from(user)
      .where(eq(user.email, 'owner@yayasan.id'))
    expect(owner.peran).toEqual(['owner', 'admin'])

    // Masjid ke-2
    const m2 = await buatMasjidBaruUntukOwner(uji.db, owner.id, {
      nama: 'Masjid Al Ikhlas',
      alamat: 'Jl. Cabang 2',
      provinsi: 'Sulawesi Selatan',
      kabkota: 'Kota Makassar',
      lat: -5.15,
      lng: 119.44,
      zonaWaktu: 'Asia/Makassar',
    })
    expect(m2.ok).toBe(true)
    if (!m2.ok) throw new Error('harus sukses')
    expect(m2.masjid.id).toBe(2)
    expect(m2.masjid.slug).toBe('masjid-al-ikhlas')

    // Benih kas bawaan tercipta khusus untuk masjid ke-2
    expect((await muatPos(uji.db, m2.masjid.id)).length).toBe(1)
    expect((await muatKategori(uji.db, m2.masjid.id)).length).toBe(9)

    // Masjid ke-3
    const m3 = await buatMasjidBaruUntukOwner(uji.db, owner.id, {
      nama: 'Masjid An Nur',
      alamat: 'Jl. Cabang 3',
      provinsi: 'Sulawesi Selatan',
      kabkota: 'Kota Makassar',
      lat: -5.16,
      lng: 119.45,
      zonaWaktu: 'Asia/Makassar',
    })
    expect(m3.ok).toBe(true)

    // Masjid ke-4 harus ditolak (kuota = 3)
    const m4 = await buatMasjidBaruUntukOwner(uji.db, owner.id, {
      nama: 'Masjid Keempat',
      alamat: 'Jl. Cabang 4',
      provinsi: null,
      kabkota: null,
      lat: -5.17,
      lng: 119.46,
      zonaWaktu: 'Asia/Makassar',
    })
    expect(m4.ok).toBe(false)
    if (!m4.ok) {
      expect(m4.alasan).toBe('batas-tercapai')
      expect(m4.pesan).toContain(String(MAKS_MASJID_PER_OWNER))
    }
  })

  it('admin yang ditugaskan ke masjid ke-2 hanya bisa mengelola masjid ke-2, bukan masjid ke-1 atau membuat masjid', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup

    await selesaikanSetup(
      uji.db,
      {
        nama: 'Owner',
        email: 'owner@masjid.id',
        kataSandi: 'sandi-panjang-owner-2',
        namaMasjid: 'Masjid Pertama',
        alamat: 'Alamat 1',
        provinsi: null,
        kabkota: null,
        lat: -5.14,
        lng: 119.43,
        zonaWaktu: 'Asia/Makassar',
      },
      equranMati,
      NOW,
    )
    const [owner] = await uji.db
      .select()
      .from(user)
      .where(eq(user.email, 'owner@masjid.id'))

    const m2Res = await buatMasjidBaruUntukOwner(uji.db, owner.id, {
      nama: 'Masjid Kedua',
      alamat: 'Alamat 2',
      provinsi: null,
      kabkota: null,
      lat: -6.2,
      lng: 106.8,
      zonaWaktu: 'Asia/Jakarta',
    })
    if (!m2Res.ok) throw new Error('gagal buat masjid 2')
    const m2 = m2Res.masjid

    // Owner menambahkan Admin khusus untuk Masjid Kedua
    const tambah = await tambahPengurusMasjid(
      uji.db,
      {
        id: owner.id,
        nama: owner.name,
        peran: ['owner', 'admin'],
        nonaktifPada: null,
        masjidId: m2.id,
      },
      {
        nama: 'Admin Masjid 2',
        email: 'admin2@masjid.id',
        kataSandi: 'sandi-panjang-admin2',
        peran: ['admin'],
      },
    )
    expect(tambah.ok).toBe(true)

    const [admin2] = await uji.db
      .select()
      .from(user)
      .where(eq(user.email, 'admin2@masjid.id'))

    // Admin 2 mencoba meminta masjidId=1 -> sistem mengunci ke Masjid Kedua
    const konteksAdmin2 = await resolusiKonteksMasjid(
      uji.db,
      { id: admin2.id, peran: admin2.peran, nonaktifPada: null },
      1,
    )
    expect(konteksAdmin2).not.toBeNull()
    expect(konteksAdmin2!.masjidId).toBe(m2.id)
    expect(konteksAdmin2!.daftarMasjid.map((d) => d.masjid.id)).toEqual([m2.id])
    expect(konteksAdmin2!.adalahOwner).toBe(false)

    // Admin 2 dilarang membuat masjid baru
    const cobaBuat = await buatMasjidBaruUntukOwner(uji.db, admin2.id, {
      nama: 'Masjid Ilegal',
      alamat: 'Alamat X',
      provinsi: null,
      kabkota: null,
      lat: -6.2,
      lng: 106.8,
      zonaWaktu: 'Asia/Jakarta',
    })
    expect(cobaBuat.ok).toBe(false)
    if (!cobaBuat.ok) expect(cobaBuat.alasan).toBe('bukan-owner')

    // Daftar pengurus Masjid 1 tidak mengandung Admin 2
    const pengurusM1 = await daftarPengurusMasjid(uji.db, 1)
    expect(pengurusM1.some((p) => p.email === 'admin2@masjid.id')).toBe(false)

    // Isolasi data tayangan & snapshot TV antar masjid
    await simpanTayangan(
      uji.db,
      {
        id: admin2.id,
        nama: admin2.name,
        peran: ['admin'],
        nonaktifPada: null,
        masjidId: m2.id,
      },
      {
        jenis: 'teks',
        judul: 'Pengumuman Khusus Masjid Kedua',
        isi: 'Hanya tampil di masjid 2',
        mulaiTanggal: '2026-12-01',
        selesaiTanggal: null,
        aktif: true,
      },
      { segarkanTv: async () => {} },
    )

    expect((await daftarTayangan(uji.db, 1)).length).toBe(0)
    expect((await daftarTayangan(uji.db, m2.id)).length).toBe(1)

    const snap1 = await buatSnapshot(uji.db, NOW, 1)
    const snap2 = await buatSnapshot(uji.db, NOW, m2.id)
    expect(snap1?.masjid.nama).toBe('Masjid Pertama')
    expect(snap1?.tayangan).toEqual([])
    expect(snap2?.masjid.nama).toBe('Masjid Kedua')
    expect(snap2?.tayangan?.map((t) => t.judul)).toEqual([
      'Pengumuman Khusus Masjid Kedua',
    ])

    // Endpoint /api/tv?masjid=<slug> mengembalikan snapshot & tag cache masjid yang tepat
    const res1 = await tanganiTv(
      uji.db,
      new Request('http://localhost/api/tv'),
      NOW,
    )
    expect(res1.status).toBe(200)
    expect(res1.headers.get('Vercel-Cache-Tag')).toBe('tv')

    const res2 = await tanganiTv(
      uji.db,
      new Request(`http://localhost/api/tv?masjid=${m2.slug}`),
      NOW,
    )
    expect(res2.status).toBe(200)
    expect(res2.headers.get('Vercel-Cache-Tag')).toBe(`tv-${m2.id}`)
    const body2 = (await res2.json()) as { masjid: { nama: string } }
    expect(body2.masjid.nama).toBe('Masjid Kedua')
  })
})
