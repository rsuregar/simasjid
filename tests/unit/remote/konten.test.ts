import { afterEach, describe, expect, it, vi } from 'vitest'
import { simpanMasjid } from '#/lib/masjid/repo'
import { GalatRemoteError, type PenggunaRemote } from '#/lib/remote/aksi'
import {
  jalankanAksiKontenRemote,
  muatRingkasanKontenRemote,
} from '#/lib/remote/konten'
import { buatDbUji } from '../db/helper'

const NOW = Date.parse('2026-12-16T04:00:00Z') // Rabu, 16 Des 2026 12:00 WITA

const EDITOR: PenggunaRemote = {
  id: 'u-editor',
  name: 'Editor Konten',
  peran: ['editor'],
  nonaktifPada: null,
  masjidId: 1,
}

const BENDAHARA: PenggunaRemote = {
  id: 'u-bendahara',
  name: 'Bendahara',
  peran: ['bendahara'],
  nonaktifPada: null,
  masjidId: 1,
}

describe('Remote Konten & Tema TV (/api/remote/konten)', () => {
  let tutup: (() => Promise<void>) | null = null

  afterEach(async () => {
    if (tutup) {
      await tutup()
      tutup = null
    }
  })

  it('menolak pengguna anonim dan peran bendahara', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await simpanMasjid(
      uji.db,
      {
        nama: 'Masjid Uji',
        alamat: 'Jl. Uji',
        lat: -5.14,
        lng: 119.43,
        zonaWaktu: 'Asia/Makassar',
      },
      1,
    )

    await expect(muatRingkasanKontenRemote(uji.db, null, NOW)).rejects.toThrow(
      GalatRemoteError,
    )
    await expect(
      muatRingkasanKontenRemote(uji.db, BENDAHARA, NOW),
    ).rejects.toMatchObject({ status: 403 })
    await expect(
      jalankanAksiKontenRemote(uji.db, BENDAHARA, {
        aksi: 'simpan_running_text',
        runningText: 'Halo',
      }),
    ).rejects.toMatchObject({ status: 403 })
  })

  it('mengelola tema, running text, petugas Jumat, agenda, poster/tayangan, dan siaran dari Remote', async () => {
    const uji = await buatDbUji()
    tutup = uji.tutup
    await simpanMasjid(
      uji.db,
      {
        nama: 'Masjid Dzulkifli',
        alamat: 'Jl. Al Akhyar',
        lat: -5.14,
        lng: 119.43,
        zonaWaktu: 'Asia/Makassar',
      },
      1,
    )
    const segarkanTv = vi.fn(async () => {})
    const deps = { nowMs: NOW, segarkanTv }

    // 1. Tema foto tanpa URL ditolak; tema kobalt + opsi tampilan berhasil
    await expect(
      jalankanAksiKontenRemote(
        uji.db,
        EDITOR,
        { aksi: 'simpan_tema_tampilan', tema: 'foto', fotoLatarUrl: '' },
        deps,
      ),
    ).rejects.toMatchObject({ status: 400, kode: 'foto_tema_wajib' })

    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_tema_tampilan',
        tema: 'kobalt',
        tampilkanKasSorotan: true,
        tampilkanTerjemahanMurottal: true,
        murottalPutarKarousel: false,
        bunyiPengingat: 'nada',
        suaraPengumuman: true,
      },
      deps,
    )

    // 2. Running text + kecepatan
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_running_text',
        runningText: 'Luruskan shaf | Matikan HP',
        kecepatanTicker: 'cepat',
      },
      deps,
    )

    // 3. Petugas Khutbah Jumat (2026-12-18 adalah hari Jumat)
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_petugas_jumat',
        data: {
          tanggal: '2026-12-18',
          khatib: 'Ust. Abdullah',
          imam: 'Ust. Syamsul',
          muadzin: 'Rahmat',
          tema: 'Menjaga Amanah',
        },
      },
      deps,
    )

    // 4. Agenda
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_agenda',
        data: {
          judul: 'Kajian Ba’da Maghrib',
          mulai: '2026-12-17T10:30:00.000Z',
          selesai: null,
          pemateri: 'Ust. Khalid',
          tempat: 'Ruang Utama',
          tayangDiTv: true,
          berulang: 'mingguan',
        },
      },
      deps,
    )

    // 5. Poster + Sorot Penuh + Aktif/Nonaktif
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_tayangan',
        data: {
          jenis: 'poster',
          judul: 'Poster Tabligh Akbar',
          gambarUrl: '/api/media/poster/tabligh.webp',
          sorot: false,
          mulaiTanggal: '2026-12-16',
          selesaiTanggal: null,
          aktif: true,
        },
      },
      deps,
    )

    // 6. Siaran Murottal
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      {
        aksi: 'simpan_siaran',
        data: {
          jenis: 'murottal',
          judul: 'Murottal Jelang Maghrib',
          qari: '05',
          qariNama: 'Misyari Rasyid Al-Afasi',
          suratNomor: 18,
          suratNama: 'Al-Kahf',
          mulai: '2026-12-16T09:30:00.000Z',
          selesai: '2026-12-16T10:10:00.000Z',
          berulang: 'harian',
          aktif: true,
        },
      },
      deps,
    )

    const ringkasan = await muatRingkasanKontenRemote(uji.db, EDITOR, NOW)
    expect(ringkasan.tema).toBe('kobalt')
    expect(ringkasan.tampilkanKasSorotan).toBe(true)
    expect(ringkasan.tampilkanTerjemahanMurottal).toBe(true)
    expect(ringkasan.murottalPutarKarousel).toBe(false)
    expect(ringkasan.bunyiPengingat).toBe('nada')
    expect(ringkasan.suaraPengumuman).toBe(true)
    expect(ringkasan.runningText).toBe('Luruskan shaf | Matikan HP')
    expect(ringkasan.kecepatanTicker).toBe('cepat')
    expect(ringkasan.jumatBerikutnya).toBe('2026-12-18')
    expect(ringkasan.petugasJumat).toHaveLength(1)
    expect(ringkasan.agenda).toHaveLength(1)
    expect(ringkasan.tayangan).toHaveLength(1)
    expect(ringkasan.siaran).toHaveLength(1)

    // Toggle sorot & nonaktifkan siaran, lalu hapus
    const posterId = ringkasan.tayangan[0].id
    const siaranId = ringkasan.siaran[0].id
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'ubah_sorot_tayangan', id: posterId, sorot: true },
      deps,
    )
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'ubah_aktif_siaran', id: siaranId, aktif: false },
      deps,
    )

    const sesudahToggle = await muatRingkasanKontenRemote(uji.db, EDITOR, NOW)
    expect(sesudahToggle.tayangan[0].sorot).toBe(true)
    expect(sesudahToggle.siaran[0].aktif).toBe(false)

    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'hapus_tayangan', id: posterId },
      deps,
    )
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'hapus_siaran', id: siaranId },
      deps,
    )
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'hapus_agenda', id: ringkasan.agenda[0].id },
      deps,
    )
    await jalankanAksiKontenRemote(
      uji.db,
      EDITOR,
      { aksi: 'hapus_petugas_jumat', id: ringkasan.petugasJumat[0].id },
      deps,
    )

    const akhir = await muatRingkasanKontenRemote(uji.db, EDITOR, NOW)
    expect(akhir.tayangan).toHaveLength(0)
    expect(akhir.siaran).toHaveLength(0)
    expect(akhir.agenda).toHaveLength(0)
    expect(akhir.petugasJumat).toHaveLength(0)
    expect(segarkanTv).toHaveBeenCalled()
  })
})
