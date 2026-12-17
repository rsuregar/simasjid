import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { buatDbUji } from '../db/helper'
import {
  jadwalSalat,
  tvPairing,
  tvPerangkat,
  tvPerintah,
} from '#/lib/db/schema'
import { simpanMasjid } from '#/lib/masjid/repo'
import {
  ambilPerintahTv,
  ambilStatusPairingTv,
  autentikasiPerangkatTv,
  bacaSinyalTv,
  cabutPerangkatRemote,
  catatAckTv,
  daftarPerangkatRemote,
  DURASI_PAIRING_MS,
  GalatRemoteError,
  kirimPerintahRemote,
  konfirmasiPairingTv,
  mulaiPairingTv,
  perpanjangSesiRemote,
  riwayatPerintahRemote,
  TTL_PERINTAH_MEDIA_MS,
  ubahNamaPerangkatRemote,
  type PenggunaRemote,
} from '#/lib/remote/aksi'

const ADMIN: PenggunaRemote = {
  id: 'u-admin',
  name: 'Admin Masjid',
  peran: ['admin'],
  nonaktifPada: null,
}
const EDITOR: PenggunaRemote = {
  id: 'u-editor',
  name: 'Editor Konten',
  peran: ['editor'],
  nonaktifPada: null,
}
const BENDAHARA: PenggunaRemote = {
  id: 'u-bendahara',
  name: 'Bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
}
const NONAKTIF: PenggunaRemote = {
  id: 'u-off',
  name: 'Mantan Admin',
  peran: ['admin'],
  nonaktifPada: new Date('2026-01-01T00:00:00Z'),
}

/** 2026-12-16 10:00 WITA (keadaan normal, jauh dari waktu salat). */
const NOW_NORMAL = Date.parse('2026-12-16T02:00:00Z')
/** 2026-12-16 11:55 WITA (5 menit sebelum Dzuhur 12:00 -> keadaan menjelang). */
const NOW_MENJELANG = Date.parse('2026-12-16T03:55:00Z')

describe('remote TV: pairing, sinyal, perintah, ack, dan otorisasi', () => {
  let db: Awaited<ReturnType<typeof buatDbUji>>['db']
  let tutup: () => Promise<void>

  beforeAll(async () => {
    const uji = await buatDbUji()
    db = uji.db
    tutup = uji.tutup

    await simpanMasjid(db, {
      nama: 'Masjid Al Akhyar',
      alamat: 'Jl. Perintis Kemerdekaan',
      provinsi: 'Sulawesi Selatan',
      kabkota: 'Kota Makassar',
      lat: -5.14,
      lng: 119.41,
      zonaWaktu: 'Asia/Makassar',
    })

    for (const tanggal of ['2026-12-15', '2026-12-16', '2026-12-17']) {
      await db.insert(jadwalSalat).values({
        tanggal,
        imsak: '04:15',
        subuh: '04:25',
        terbit: '05:45',
        dhuha: '06:10',
        dzuhur: '12:00',
        ashar: '15:25',
        maghrib: '18:10',
        isya: '19:25',
        sumber: 'kemenag',
      })
    }
  })

  afterAll(async () => {
    await tutup()
  })

  beforeEach(async () => {
    await db.delete(tvPerintah)
    await db.delete(tvPairing)
    await db.delete(tvPerangkat)
  })

  async function pasangkanTv(nama = 'TV Ruang Utama', nowMs = NOW_NORMAL) {
    const mulai = await mulaiPairingTv(
      db,
      {
        infoPerangkat: {
          model: 'Mi Box S',
          osVersi: 'Android TV 12',
          versiApp: '1.0.0',
          platform: 'android-tv',
        },
      },
      { nowMs },
    )
    const konfirm = await konfirmasiPairingTv(
      db,
      EDITOR,
      { kode: mulai.kode, nama },
      { nowMs },
    )
    const status = await ambilStatusPairingTv(
      db,
      mulai.kode,
      mulai.secretPolling,
      { nowMs },
    )
    if (status.status !== 'terhubung') {
      throw new Error(`Expected terhubung, got ${status.status}`)
    }
    return { ...mulai, ...konfirm, ...status }
  }

  it('alur pairing sekali-ambil berhasil dan menolak pengambilan kedua', async () => {
    const mulai = await mulaiPairingTv(db, {}, { nowMs: NOW_NORMAL })
    expect(mulai.kode).toMatch(/^[A-Z0-9]{6}$/)

    const sebelum = await ambilStatusPairingTv(
      db,
      mulai.kode,
      mulai.secretPolling,
      { nowMs: NOW_NORMAL },
    )
    expect(sebelum).toEqual({ status: 'menunggu' })

    // Secret salah ditolak 401
    await expect(
      ambilStatusPairingTv(db, mulai.kode, 'secret-palsu', {
        nowMs: NOW_NORMAL,
      }),
    ).rejects.toMatchObject({ status: 401 })

    const konfirm = await konfirmasiPairingTv(
      db,
      ADMIN,
      { kode: mulai.kode.toLowerCase(), nama: 'TV Utama' },
      { nowMs: NOW_NORMAL },
    )
    expect(konfirm.nama).toBe('TV Utama')

    const pertama = await ambilStatusPairingTv(
      db,
      mulai.kode,
      mulai.secretPolling,
      { nowMs: NOW_NORMAL },
    )
    expect(pertama.status).toBe('terhubung')
    if (pertama.status === 'terhubung') {
      expect(pertama.deviceId).toBe(konfirm.perangkatId)
      expect(pertama.deviceToken.length).toBeGreaterThanOrEqual(32)
      const auth = await autentikasiPerangkatTv(db, pertama.deviceToken)
      expect(auth?.id).toBe(konfirm.perangkatId)
    }

    // Pengambilan kedua tidak mengembalikan token lagi
    const kedua = await ambilStatusPairingTv(
      db,
      mulai.kode,
      mulai.secretPolling,
      { nowMs: NOW_NORMAL },
    )
    expect(kedua).toEqual({ status: 'sudah_diambil' })
  })

  it('pairing kedaluwarsa ditolak dengan 410 saat dikonfirmasi', async () => {
    const mulai = await mulaiPairingTv(db, {}, { nowMs: NOW_NORMAL })
    const lewat = NOW_NORMAL + DURASI_PAIRING_MS + 1000

    await expect(
      konfirmasiPairingTv(
        db,
        ADMIN,
        { kode: mulai.kode, nama: 'TV Telat' },
        { nowMs: lewat },
      ),
    ).rejects.toMatchObject({ status: 410 })

    const status = await ambilStatusPairingTv(
      db,
      mulai.kode,
      mulai.secretPolling,
      { nowMs: lewat },
    )
    expect(status).toEqual({ status: 'kedaluwarsa' })
  })

  it('menolak pengguna anonim, nonaktif, dan peran bendahara; hanya admin boleh cabut TV', async () => {
    const tv = await pasangkanTv()

    await expect(daftarPerangkatRemote(db, null)).rejects.toMatchObject({
      status: 401,
    })
    await expect(daftarPerangkatRemote(db, BENDAHARA)).rejects.toMatchObject({
      status: 403,
    })
    await expect(daftarPerangkatRemote(db, NONAKTIF)).rejects.toMatchObject({
      status: 403,
    })
    await expect(
      kirimPerintahRemote(
        db,
        BENDAHARA,
        { perangkatId: tv.deviceId, jenis: 'putar_jeda' },
        { nowMs: NOW_NORMAL },
      ),
    ).rejects.toMatchObject({ status: 403 })

    // Editor boleh ubah nama, tapi tidak boleh cabut perangkat
    const ubah = await ubahNamaPerangkatRemote(db, EDITOR, tv.deviceId, {
      nama: 'TV Serambi',
    })
    expect(ubah.nama).toBe('TV Serambi')

    await expect(
      cabutPerangkatRemote(db, EDITOR, tv.deviceId),
    ).rejects.toBeInstanceOf(GalatRemoteError)
    await expect(
      cabutPerangkatRemote(db, EDITOR, tv.deviceId),
    ).rejects.toMatchObject({ status: 403 })

    // Admin mencabut perangkat -> token & sinyal langsung tidak sah
    const segarkan = vi.fn(async () => {})
    await cabutPerangkatRemote(db, ADMIN, tv.deviceId, {
      nowMs: NOW_NORMAL,
      segarkanSinyal: segarkan,
    })
    expect(segarkan).toHaveBeenCalledWith(tv.deviceId)
    expect(await autentikasiPerangkatTv(db, tv.deviceToken)).toBeNull()
    expect(await bacaSinyalTv(db, tv.deviceId)).toBeNull()
  })

  it('alur sinyal dua tahap, perintah, TTL 60 detik, ack, dan riwayat audit', async () => {
    const tv = await pasangkanTv()
    const segarkan = vi.fn(async () => {})

    const sinyalAwal = await bacaSinyalTv(db, tv.deviceId)
    expect(sinyalAwal).toEqual({ versi: 0, sesiAktifSampai: null })

    await perpanjangSesiRemote(db, EDITOR, tv.deviceId, {
      nowMs: NOW_NORMAL,
      segarkanSinyal: segarkan,
    })
    const sinyalSesi = await bacaSinyalTv(db, tv.deviceId)
    expect(sinyalSesi?.sesiAktifSampai).toBeGreaterThan(NOW_NORMAL)

    // Kirim perintah volume (media TTL 60 detik) + sinkron (sistem TTL 15 menit)
    const cmdVol = await kirimPerintahRemote(
      db,
      ADMIN,
      {
        perangkatId: tv.deviceId,
        jenis: 'atur_volume',
        payload: { volume: 65 },
      },
      { nowMs: NOW_NORMAL, segarkanSinyal: segarkan },
    )
    expect(cmdVol.ok).toBe(true)
    if (!cmdVol.ok) return
    expect(cmdVol.versiPerintah).toBe(1)

    const cmdSync = await kirimPerintahRemote(
      db,
      EDITOR,
      { perangkatId: tv.deviceId, jenis: 'segarkan_snapshot' },
      { nowMs: NOW_NORMAL, segarkanSinyal: segarkan },
    )
    expect(cmdSync.ok).toBe(true)
    if (!cmdSync.ok) return
    expect(cmdSync.versiPerintah).toBe(2)

    // Setelah 61 detik, atur_volume kedaluwarsa, tetapi segarkan_snapshot tetap menunggu
    const setelah61s = NOW_NORMAL + TTL_PERINTAH_MEDIA_MS + 1000
    const antrean = await ambilPerintahTv(db, tv.deviceId, 0, {
      nowMs: setelah61s,
    })
    expect(antrean).toHaveLength(1)
    expect(antrean[0].id).toBe(cmdSync.perintah.id)
    expect(antrean[0].jenis).toBe('segarkan_snapshot')

    // TV mengirim ack + status terakhir
    await catatAckTv(
      db,
      tv.deviceId,
      {},
      {
        perintahId: cmdSync.perintah.id,
        status: 'dieksekusi',
        versiApp: '1.0.1',
        statusTerakhir: {
          modeLayar: 'normal',
          volume: 65,
          bisu: false,
          backendPenyimpanan: 'sqlite-android',
          audioOfflineJumlah: 5,
          audioOfflineMb: 42.5,
        },
      },
      { nowMs: setelah61s + 1000 },
    )

    const daftar = await daftarPerangkatRemote(db, ADMIN)
    expect(daftar).toHaveLength(1)
    expect(daftar[0].versiApp).toBe('1.0.1')
    expect(daftar[0].statusTerakhir.volume).toBe(65)
    expect(daftar[0].statusTerakhir.audioOfflineJumlah).toBe(5)

    const riwayat = await riwayatPerintahRemote(db, ADMIN, tv.deviceId)
    expect(riwayat).toHaveLength(2)
    expect(riwayat[0].status).toBe('dieksekusi')
    expect(riwayat[1].status).toBe('kedaluwarsa')
  })

  it('mengunci perintah media/volume saat menjelang/salat tetapi tetap mengizinkan sinkron', async () => {
    const tv = await pasangkanTv('TV Utama', NOW_MENJELANG)
    const segarkan = vi.fn(async () => {})

    const ditolak = await kirimPerintahRemote(
      db,
      ADMIN,
      { perangkatId: tv.deviceId, jenis: 'putar_jeda' },
      { nowMs: NOW_MENJELANG, segarkanSinyal: segarkan },
    )
    expect(ditolak.ok).toBe(false)
    if (!ditolak.ok) {
      expect(ditolak.alasan).toBe('terkunci_salat')
      expect(ditolak.keadaan).toBe('menjelang')
    }
    expect(segarkan).not.toHaveBeenCalled()

    // Perintah sistem tetap boleh saat menjelang salat
    const boleh = await kirimPerintahRemote(
      db,
      ADMIN,
      { perangkatId: tv.deviceId, jenis: 'segarkan_snapshot' },
      { nowMs: NOW_MENJELANG, segarkanSinyal: segarkan },
    )
    expect(boleh.ok).toBe(true)
    expect(segarkan).toHaveBeenCalledTimes(1)

    const riwayat = await riwayatPerintahRemote(db, ADMIN, tv.deviceId)
    expect(riwayat.some((r) => r.status === 'ditolak_salat')).toBe(true)
  })

  it('menerbitkan lanSecret saat pairing dan ganti_tema menyimpan tema masjid serta menyegarkan TV', async () => {
    const tv = await pasangkanTv('TV LAN Utama', NOW_NORMAL)
    expect(tv.lanSecret).toBeDefined()
    expect(tv.lanSecret!.length).toBeGreaterThanOrEqual(32)

    const daftar = await daftarPerangkatRemote(db, ADMIN)
    expect(daftar).toHaveLength(1)
    expect(daftar[0].lanSecret).toBe(tv.lanSecret)

    const segarkanSinyal = vi.fn(async () => {})
    const segarkanTvMock = vi.fn(async () => {})
    const res = await kirimPerintahRemote(
      db,
      EDITOR,
      {
        perangkatId: tv.deviceId,
        jenis: 'ganti_tema',
        payload: { tema: 'kobalt' },
      },
      {
        nowMs: NOW_NORMAL,
        segarkanSinyal,
        segarkanTv: segarkanTvMock,
      },
    )
    expect(res.ok).toBe(true)
    expect(segarkanTvMock).toHaveBeenCalledWith(1)
    expect(segarkanSinyal).toHaveBeenCalledWith(tv.deviceId)

    const { bacaMasjid } = await import('#/lib/masjid/repo')
    const m = await bacaMasjid(db, 1)
    expect(m?.tema).toBe('kobalt')
  })
})
