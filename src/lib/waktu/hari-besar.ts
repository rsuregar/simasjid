import { bagianHijriah } from './hijriah'
import { tambahHari } from './zona'

export type HariBesarIslam = {
  id: string
  nama: string
  arab: string
  tanggalHijriah: string
  tanggalMasehi: string
  hariLagi: number
  perkiraan: true
}

type DefinisiHariBesar = {
  bulan: number
  hari: number
  id: string
  nama: string
  arab: string
  labelBulan: string
}

const DAFTAR_HARI_BESAR: readonly DefinisiHariBesar[] = [
  {
    bulan: 1,
    hari: 1,
    id: 'tahun-baru',
    nama: 'Tahun Baru Hijriah',
    arab: 'رأس السنة الهجرية',
    labelBulan: 'Muharram',
  },
  {
    bulan: 1,
    hari: 10,
    id: 'asyura',
    nama: 'Hari Asyura',
    arab: 'يوم عاشوراء',
    labelBulan: 'Muharram',
  },
  {
    bulan: 3,
    hari: 12,
    id: 'maulid',
    nama: 'Maulid Nabi Muhammad ﷺ',
    arab: 'المولد النبوي',
    labelBulan: 'Rabiul Awal',
  },
  {
    bulan: 7,
    hari: 27,
    id: 'isra-miraj',
    nama: "Isra Mi'raj",
    arab: 'الإسراء والمعراج',
    labelBulan: 'Rajab',
  },
  {
    bulan: 9,
    hari: 1,
    id: 'ramadan',
    nama: 'Awal Ramadan',
    arab: 'رمضان المبارك',
    labelBulan: 'Ramadan',
  },
  {
    bulan: 9,
    hari: 17,
    id: 'nuzulul-quran',
    nama: "Nuzulul Qur'an",
    arab: 'نزول القرآن',
    labelBulan: 'Ramadan',
  },
  {
    bulan: 10,
    hari: 1,
    id: 'idul-fitri',
    nama: 'Idul Fitri',
    arab: 'عيد الفطر',
    labelBulan: 'Syawal',
  },
  {
    bulan: 12,
    hari: 10,
    id: 'idul-adha',
    nama: 'Idul Adha',
    arab: 'عيد الأضحى',
    labelBulan: 'Zulhijah',
  },
]

/**
 * Cari hari besar Islam terdekat dalam jendela `0..jendelaHari` hari sejak `hariIni`.
 * Mengembalikan `null` bila kalender `islamic-umalqura` tidak tersedia atau tidak ada kecocokan.
 */
export function cariHariBesarTerdekat(
  hariIni: string,
  koreksiHijriah = 0,
  jendelaHari = 45,
): HariBesarIslam | null {
  for (let i = 0; i <= jendelaHari; i++) {
    const tanggalMasehi = tambahHari(hariIni, i)
    const h = bagianHijriah(tanggalMasehi, koreksiHijriah)
    if (!h) return null

    const cocok = DAFTAR_HARI_BESAR.find(
      (item) => item.bulan === h.bulan && item.hari === h.hari,
    )
    if (cocok) {
      return {
        id: cocok.id,
        nama: cocok.nama,
        arab: cocok.arab,
        tanggalHijriah: `${h.hari} ${cocok.labelBulan} ${h.tahun} H`,
        tanggalMasehi,
        hariLagi: i,
        perkiraan: true,
      }
    }
  }
  return null
}
