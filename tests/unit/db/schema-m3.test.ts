import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { masjid, siaran } from '#/lib/db/schema'
import { buatDbUji } from './helper'

const dasarMasjid = {
  nama: 'Al Akhyar',
  alamat: 'Jl. Contoh',
  lat: -5.1,
  lng: 119.4,
  zonaWaktu: 'Asia/Makassar',
}

describe('skema database M3', () => {
  let uji: Awaited<ReturnType<typeof buatDbUji>>

  beforeAll(async () => {
    uji = await buatDbUji()
  })

  afterAll(() => uji.tutup())

  it('menyimpan default kolom M3 pada tabel masjid dan menegakkan check constraint bunyi_pengingat', async () => {
    await uji.db.insert(masjid).values(dasarMasjid)
    const [baris] = await uji.db.select().from(masjid)

    expect(baris.bunyiPengingat).toBe('mati')
    expect(baris.suaraPengumuman).toBe(false)

    for (const bunyi of ['mati', 'bip', 'nada'] as const) {
      const [updated] = await uji.db
        .update(masjid)
        .set({ bunyiPengingat: bunyi, suaraPengumuman: true })
        .where(eq(masjid.id, 1))
        .returning()
      expect(updated.bunyiPengingat).toBe(bunyi)
      expect(updated.suaraPengumuman).toBe(true)
    }

    await expect(
      uji.db
        .update(masjid)
        .set({ bunyiPengingat: 'sirine' })
        .where(eq(masjid.id, 1)),
    ).rejects.toThrow()
  })

  it('menyimpan siaran dengan default dan menegakkan check constraint jenis & berulang', async () => {
    const mulai = new Date('2026-12-12T10:00:00Z')
    const selesai = new Date('2026-12-12T11:00:00Z')

    const [yt] = await uji.db
      .insert(siaran)
      .values({
        jenis: 'youtube',
        judul: 'Kajian Ba’da Maghrib',
        pemateri: 'Ust. Fulan',
        videoId: 'dQw4w9WgXcQ',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        mulai,
        selesai,
      })
      .returning()

    expect(yt.id).toBeGreaterThan(0)
    expect(yt.jenis).toBe('youtube')
    expect(yt.isSiaranLangsung).toBe(false)
    expect(yt.berulang).toBe('tidak')
    expect(yt.berulangSampai).toBeNull()
    expect(yt.aktif).toBe(true)
    expect(yt.dihapusPada).toBeNull()
    expect(yt.dibuatPada).toBeInstanceOf(Date)
    expect(yt.qari).toBeNull()
    expect(yt.qariNama).toBeNull()
    expect(yt.suratNomor).toBeNull()
    expect(yt.suratNama).toBeNull()

    for (const berulang of ['tidak', 'harian', 'mingguan'] as const) {
      const [murottal] = await uji.db
        .insert(siaran)
        .values({
          jenis: 'murottal',
          judul: `Murottal Al-Kahfi (${berulang})`,
          qari: '05',
          qariNama: 'Misyari Rasyid Al-Afasi',
          suratNomor: 18,
          suratNama: 'Al-Kahf',
          url: 'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
          mulai,
          selesai,
          berulang,
          berulangSampai: berulang === 'tidak' ? null : '2027-01-31',
        })
        .returning()

      expect(murottal.jenis).toBe('murottal')
      expect(murottal.berulang).toBe(berulang)
    }

    await expect(
      uji.db.insert(siaran).values({
        jenis: 'radio',
        judul: 'Jenis Tidak Valid',
        mulai,
        selesai,
      }),
    ).rejects.toThrow()

    await expect(
      uji.db.insert(siaran).values({
        jenis: 'youtube',
        judul: 'Berulang Tidak Valid',
        mulai,
        selesai,
        berulang: 'bulanan',
      }),
    ).rejects.toThrow()
  })
})
