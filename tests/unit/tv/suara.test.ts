import { describe, expect, it } from 'vitest'
import { tentukanAksiSuara } from '#/hooks/tv/useSuaraTv'
import type { CuplikanKeadaanSuara } from '#/hooks/tv/useSuaraTv'

const NORMAL: CuplikanKeadaanSuara = {
  jenis: 'normal',
  berikutnya: { waktu: 'maghrib', jam: '18:12', ms: 1_800_000_600_000 },
  sebelumnyaMs: 1_800_000_000_000,
}

const MENJELANG: CuplikanKeadaanSuara = {
  jenis: 'menjelang',
  berikutnya: { waktu: 'maghrib', jam: '18:12', ms: 1_800_000_600_000 },
  sebelumnyaMs: 1_800_000_000_000,
}

const IQAMAH_MS = 1_800_001_020_000

const iqamahPada = (sisaMs: number): CuplikanKeadaanSuara => ({
  jenis: 'iqamah',
  waktu: 'maghrib',
  adzanMs: IQAMAH_MS - 420_000,
  iqamahMs: IQAMAH_MS,
  nowMs: IQAMAH_MS - sisaMs,
})

const SALAT: CuplikanKeadaanSuara = {
  jenis: 'salat',
  waktu: 'maghrib',
  selesaiMs: IQAMAH_MS + 600_000,
}

const JUMAT: CuplikanKeadaanSuara = {
  jenis: 'jumat',
  selesaiMs: IQAMAH_MS + 2_700_000,
}

describe('tentukanAksiSuara', () => {
  it('tidak memicu suara saat mount awal (prev === null) atau saat semua mati', () => {
    expect(tentukanAksiSuara(null, MENJELANG, 'bip', true)).toEqual({
      pengingat: null,
      pengumuman: null,
    })
    expect(tentukanAksiSuara(NORMAL, MENJELANG, 'mati', false)).toEqual({
      pengingat: null,
      pengumuman: null,
    })
    expect(
      tentukanAksiSuara(
        IQAMAH_MS ? iqamahPada(65_000) : null,
        SALAT,
        'mati',
        false,
      ),
    ).toEqual({
      pengingat: null,
      pengumuman: null,
    })
  })

  it('memicu bip/nada dan opsional /suara/menjelang.mp3 hanya sekali saat masuk menjelang', () => {
    expect(tentukanAksiSuara(NORMAL, MENJELANG, 'bip', false)).toEqual({
      pengingat: 'bip',
      pengumuman: null,
    })
    expect(tentukanAksiSuara(NORMAL, MENJELANG, 'bip', true)).toEqual({
      pengingat: 'bip',
      pengumuman: '/suara/menjelang.mp3',
    })
    expect(tentukanAksiSuara(NORMAL, MENJELANG, 'nada', true)).toEqual({
      pengingat: 'nada',
      pengumuman: '/suara/menjelang.mp3',
    })
    expect(tentukanAksiSuara(NORMAL, MENJELANG, 'mati', true)).toEqual({
      pengingat: null,
      pengumuman: '/suara/menjelang.mp3',
    })
    // Detik berikutnya di dalam menjelang tidak memicu ulang
    expect(tentukanAksiSuara(MENJELANG, MENJELANG, 'nada', true)).toEqual({
      pengingat: null,
      pengumuman: null,
    })
  })

  it('memicu /suara/iqamah-1-menit.mp3 tepat sekali saat sisa iqamah melintasi <= 60 detik (> 5 detik)', () => {
    expect(
      tentukanAksiSuara(iqamahPada(61_000), iqamahPada(60_000), 'mati', true),
    ).toEqual({
      pengingat: null,
      pengumuman: '/suara/iqamah-1-menit.mp3',
    })

    // Detik berikutnya (59s) tidak memicu lagi
    expect(
      tentukanAksiSuara(iqamahPada(60_000), iqamahPada(59_000), 'bip', true),
    ).toEqual({
      pengingat: null,
      pengumuman: null,
    })

    // Sisa <= 5s tidak memicu
    expect(
      tentukanAksiSuara(iqamahPada(61_000), iqamahPada(5_000), 'mati', true),
    ).toEqual({
      pengingat: null,
      pengumuman: null,
    })

    // Tanpa suaraPengumuman aktif -> sunyi
    expect(
      tentukanAksiSuara(iqamahPada(61_000), iqamahPada(60_000), 'nada', false),
    ).toEqual({
      pengingat: null,
      pengumuman: null,
    })
  })

  it('memicu /suara/salat-dimulai.mp3 dan /suara/jumat.mp3 saat transisi bila suaraPengumuman aktif', () => {
    expect(tentukanAksiSuara(iqamahPada(1_000), SALAT, 'nada', true)).toEqual({
      pengingat: null,
      pengumuman: '/suara/salat-dimulai.mp3',
    })
    expect(tentukanAksiSuara(iqamahPada(1_000), SALAT, 'nada', false)).toEqual({
      pengingat: null,
      pengumuman: null,
    })

    expect(tentukanAksiSuara(MENJELANG, JUMAT, 'bip', true)).toEqual({
      pengingat: null,
      pengumuman: '/suara/jumat.mp3',
    })
    expect(tentukanAksiSuara(MENJELANG, JUMAT, 'bip', false)).toEqual({
      pengingat: null,
      pengumuman: null,
    })
  })
})
