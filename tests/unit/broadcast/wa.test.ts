import { describe, expect, it } from 'vitest'
import {
  buatTautanWa,
  formatWaAgenda,
  formatWaLaporanKas,
  formatWaPetugasJumat,
} from '#/lib/broadcast/wa'

describe('Broadcast WhatsApp helper', () => {
  it('formatWaLaporanKas merangkai ringkasan saldo dan per pos tanpa PII', () => {
    const teks = formatWaLaporanKas({
      namaMasjid: 'Masjid Al-Ikhlas',
      bulan: '2026-12',
      saldoAwal: 10_000_000,
      masuk: 3_500_000,
      keluar: 1_200_000,
      saldoAkhir: 12_300_000,
      perPos: [{ nama: 'Kas Umum', saldoAkhir: 12_300_000 }],
      tautanPublik: 'https://masjid.id/kas',
    })

    expect(teks).toContain('*LAPORAN KAS MASJID AL-IKHLAS*')
    expect(teks).toContain('Rp 12.300.000')
    expect(teks).toContain('- Kas Umum: Rp 12.300.000')
    expect(teks).toContain('https://masjid.id/kas')
  })

  it('formatWaPetugasJumat dan formatWaAgenda menghasilkan teks rapi dan tautan wa.me valid', () => {
    const jumat = formatWaPetugasJumat({
      namaMasjid: 'Masjid Dzulkifli',
      tanggalLabel: 'Jum, 18 Des 2026',
      khatib: 'Ust. Abdullah',
      imam: 'Ust. Syamsul',
      muadzin: 'Rahmat',
      tema: 'Menjaga Amanah',
    })
    expect(jumat).toContain('Khatib: Ust. Abdullah')
    expect(jumat).toContain('Tema Khutbah: _"Menjaga Amanah"_')

    const agenda = formatWaAgenda({
      namaMasjid: 'Masjid Dzulkifli',
      daftar: [
        {
          judul: 'Kajian Subuh',
          waktuLabel: 'Min, 20 Des 05:00 WITA',
          pemateri: 'Ust. Khalid',
          tempat: 'Ruang Utama',
        },
      ],
    })
    expect(agenda).toContain('1. *Kajian Subuh*')
    expect(buatTautanWa(agenda)).toMatch(/^https:\/\/wa\.me\/\?text=/)
  })
})
