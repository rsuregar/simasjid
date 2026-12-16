import { describe, expect, it } from 'vitest'
import {
  formatPesanWaDonasi,
  formatPesanWaKurban,
  formatPesanWaPengingatInventaris,
  formatPesanWaPetugasHarian,
  formatPesanWaZakat,
} from '#/lib/admin/pesan-wa'

describe('formatPesanWa (laporan siap tempel WhatsApp)', () => {
  it('memformat progres donasi termasuk cap bar 100% saat melebihi target', () => {
    const teks = formatPesanWaDonasi({
      judul: 'Renovasi Tempat Wudhu',
      targetRp: 10_000_000,
      terkumpulRp: 12_500_000,
      persenAktual: 125,
      persenBar: 100,
    })
    expect(teks).toContain('*Renovasi Tempat Wudhu*')
    expect(teks).toContain('▓▓▓▓▓▓▓▓▓▓ *125%*')
    expect(teks).toContain('target dana telah tercapai')
  })

  it('memformat rekap zakat dan kurban tanpa data pribadi', () => {
    const zakat = formatPesanWaZakat({
      periodeNama: 'Zakat Fitrah 1448 H',
      totalJiwa: 120,
      totalBerasGram: 300_000,
      totalUangRp: 4_500_000,
      tersalurkanBerasGram: 150_000,
      tersalurkanUangRp: 2_000_000,
      jumlahMustahik: 40,
    })
    expect(zakat).toContain('*120 jiwa*')
    expect(zakat).toContain('300 kg')
    expect(zakat).toContain('*40 mustahik*')

    const kurban = formatPesanWaKurban({
      periodeNama: 'Idul Adha 1448 H',
      jumlahSapiKerbau: 3,
      jumlahKambingDomba: 8,
      slotTersedia: 2,
      totalPaketDistribusi: 250,
    })
    expect(kurban).toContain('*3 ekor*')
    expect(kurban).toContain('*2 slot tersedia*')
    expect(kurban).toContain('*250 paket daging*')
  })

  it('memformat jadwal imam/muadzin harian dan pengingat inventaris', () => {
    const jadwal = formatPesanWaPetugasHarian({
      hari: 5,
      slots: [
        { waktu: 'subuh', imam: 'Ust. Ali', muadzin: 'Pak Bilal' },
        { waktu: 'maghrib', imam: 'Ust. Umar', muadzin: null },
      ],
    })
    expect(jadwal).toContain('HARI JUMAT')
    expect(jadwal).toContain('Imam Ust. Ali | Muadzin Pak Bilal')
    expect(jadwal).toContain('Imam Ust. Umar | Muadzin —')

    const pengingat = formatPesanWaPengingatInventaris({
      pinjamanTerlambat: [
        {
          barangNama: 'Tenda 4x6',
          peminjamNama: 'RT 03',
          jatuhTempoKembali: '2026-12-10',
        },
      ],
      servisJatuhTempo: [
        {
          barangNama: 'AC Ruang Utama',
          judul: 'Cuci berkala',
          jadwalBerikutnya: '2026-12-20',
        },
      ],
    })
    expect(pengingat).toContain('Tenda 4x6 — RT 03')
    expect(pengingat).toContain('AC Ruang Utama — Cuci berkala')
  })
})
