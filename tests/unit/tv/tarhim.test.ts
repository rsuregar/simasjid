import { describe, expect, it } from 'vitest'
import type { JadwalHari } from '#/lib/jadwal/types'
import { hitungTarhimAktif } from '#/lib/tv/tarhim'
import { validasiBerkasUpload } from '#/lib/upload/server'
import { keEpoch } from '#/lib/waktu/zona'

const JADWAL_HARI: JadwalHari = {
  tanggal: '2026-12-17',
  imsak: '04:15',
  subuh: '04:25',
  terbit: '05:45',
  dhuha: '06:12',
  dzuhur: '11:55',
  ashar: '15:20',
  maghrib: '18:05',
  isya: '19:20',
  sumber: 'kemenag',
}

describe('Audio Tarhim Kustom', () => {
  it('aktif tepat di jendela menit sebelum adzan pada waktu salat terpilih', () => {
    const nowMs = keEpoch('2026-12-17', '04:16', 'Asia/Jakarta')
    const hasil = hitungTarhimAktif(JADWAL_HARI, nowMs, 'Asia/Jakarta', {
      url: '/api/media/audio-tarhim/tarhim.mp3',
      menitSebelum: 10,
      waktu: ['subuh', 'maghrib'],
    })

    expect(hasil).not.toBeNull()
    expect(hasil?.waktu).toBe('subuh')
    expect(hasil?.kunci).toBe('2026-12-17:subuh')
  })

  it('tidak aktif di luar jendela, 5 detik sebelum adzan, atau pada waktu tidak dipilih', () => {
    const terlaluAwal = keEpoch('2026-12-17', '04:10', 'Asia/Jakarta')
    expect(
      hitungTarhimAktif(JADWAL_HARI, terlaluAwal, 'Asia/Jakarta', {
        url: '/api/media/audio-tarhim/tarhim.mp3',
        menitSebelum: 10,
        waktu: ['subuh'],
      }),
    ).toBeNull()

    const limaDetikSebelumAdzan =
      keEpoch('2026-12-17', '04:25', 'Asia/Jakarta') - 5_000
    expect(
      hitungTarhimAktif(JADWAL_HARI, limaDetikSebelumAdzan, 'Asia/Jakarta', {
        url: '/api/media/audio-tarhim/tarhim.mp3',
        menitSebelum: 10,
        waktu: ['subuh'],
      }),
    ).toBeNull()

    const jelangDzuhur = keEpoch('2026-12-17', '11:50', 'Asia/Jakarta')
    expect(
      hitungTarhimAktif(JADWAL_HARI, jelangDzuhur, 'Asia/Jakarta', {
        url: '/api/media/audio-tarhim/tarhim.mp3',
        menitSebelum: 10,
        waktu: ['subuh', 'maghrib'],
      }),
    ).toBeNull()
  })

  it('validasiBerkasUpload menerima MP3 <= 5 MB untuk audio-tarhim dan menolak gambar/terlalu besar', () => {
    expect(() =>
      validasiBerkasUpload(
        { type: 'audio/mpeg', size: 2 * 1024 * 1024 },
        'audio-tarhim',
      ),
    ).not.toThrow()

    expect(() =>
      validasiBerkasUpload({ type: 'image/png', size: 1024 }, 'audio-tarhim'),
    ).toThrow(/Format audio/)

    expect(() =>
      validasiBerkasUpload(
        { type: 'audio/mpeg', size: 6 * 1024 * 1024 },
        'audio-tarhim',
      ),
    ).toThrow(/maksimal 5 MB/)
  })
})
