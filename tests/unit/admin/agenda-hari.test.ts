import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buatDbUji } from '../db/helper'
import {
  agendaDalam7Hari,
  agendaDalamHari,
  daftarAgenda,
  simpanAgenda,
} from '#/lib/admin/aksi-m2'
import { simpanMasjid } from '#/lib/masjid/repo'

const NOW = Date.parse('2026-12-11T05:00:00Z') // Jumat, 2026-12-11 WITA
const EDITOR = {
  id: 'u-editor',
  nama: 'Editor Konten',
  peran: ['editor'],
  nonaktifPada: null,
}

let uji: Awaited<ReturnType<typeof buatDbUji>>
beforeEach(async () => {
  uji = await buatDbUji()
  await simpanMasjid(uji.db, {
    nama: 'Masjid Uji',
    alamat: 'Jl. Uji 1',
    lat: -5.14,
    lng: 119.41,
    zonaWaktu: 'Asia/Makassar',
  })
})
afterEach(() => uji.tutup())

describe('agendaDalamHari', () => {
  it('jendela 14 hari menyertakan kejadian mingguan pekan kedua yang tidak masuk jendela 7 hari', async () => {
    const segarkanTv = vi.fn(async () => {})
    await simpanAgenda(
      uji.db,
      EDITOR,
      {
        judul: 'Kajian Pekanan Ahad',
        mulai: '2026-12-13T09:00:00+08:00',
        selesai: '2026-12-13T10:30:00+08:00',
        tayangDiTv: true,
        berulang: 'mingguan',
      },
      { segarkanTv },
    )

    const semua = await daftarAgenda(uji.db)
    const tujuh = agendaDalam7Hari(semua, '2026-12-11', 'Asia/Makassar', NOW)
    const empatBelas = agendaDalamHari(
      semua,
      '2026-12-11',
      'Asia/Makassar',
      NOW,
      14,
    )

    expect(tujuh.map((a) => a.tanggal)).toEqual(['2026-12-13'])
    expect(empatBelas.map((a) => a.tanggal)).toEqual([
      '2026-12-13',
      '2026-12-20',
    ])
  })
})
