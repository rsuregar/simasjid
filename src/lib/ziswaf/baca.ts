import { and, asc, desc, eq } from 'drizzle-orm'
import type { Db } from '#/lib/db/types'
import {
  kurbanDistribusi,
  kurbanHewan,
  kurbanPeriode,
  kurbanPeserta,
  zakatPeriode,
  zakatSalur,
  zakatTerima,
} from '#/lib/db/schema'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import type {
  AsnafZakat,
  BentukZakat,
  JenisHewanKurban,
  JenisZakat,
  StatusBayarKurban,
  StatusHewanKurban,
} from './skema'

export type DataHalamanZiswaf = {
  hariIni: string
  zakat: {
    daftarPeriode: Array<{
      id: number
      nama: string
      tahunHijriah: string
      standarBerasGram: number
      standarUangRp: number
      aktif: boolean
      tampilDiTv: boolean
    }>
    periodeAktifId: number | null
    ringkasan: {
      totalJiwa: number
      totalBerasGram: number
      totalUangRp: number
      tersalurkanBerasGram: number
      tersalurkanUangRp: number
      jumlahMustahik: number
    }
    terima: Array<{
      id: number
      jenis: JenisZakat
      bentuk: BentukZakat
      namaMuzakki: string
      jumlahJiwa: number
      beratBerasGram: number
      nominalRp: number
      tanggal: string
      catatan: string | null
      dicatatOlehNama: string
      dibatalkan: boolean
      alasanBatal: string | null
    }>
    salur: Array<{
      id: number
      namaMustahik: string
      asnaf: AsnafZakat
      beratBerasGram: number
      nominalRp: number
      tanggal: string
      status: 'terjadwal' | 'tersalurkan' | 'batal'
      catatan: string | null
      dicatatOlehNama: string
      alasanBatal: string | null
    }>
  }
  kurban: {
    daftarPeriode: Array<{
      id: number
      nama: string
      tahunHijriah: string
      hargaPatunganSapiRp: number
      hargaKambingRp: number
      aktif: boolean
      tampilDiTv: boolean
    }>
    periodeAktifId: number | null
    ringkasan: {
      jumlahSapiKerbau: number
      jumlahKambingDomba: number
      pesertaAktif: number
      pesertaLunas: number
      totalDanaMasukRp: number
      slotTersedia: number
      totalPaketDistribusi: number
    }
    hewan: Array<{
      id: number
      kode: string
      jenis: JenisHewanKurban
      kapasitasPeserta: number
      terisi: number
      hargaEstimasiRp: number | null
      status: StatusHewanKurban
      catatan: string | null
    }>
    peserta: Array<{
      id: number
      hewanId: number
      hewanKode: string
      hewanJenis: JenisHewanKurban
      namaPeserta: string
      atasNama: string | null
      kontak: string | null
      nominalRp: number
      statusBayar: StatusBayarKurban
      tanggalDaftar: string
      catatan: string | null
      alasanBatal: string | null
    }>
    distribusi: Array<{
      id: number
      kelompokPenerima: string
      jumlahPaket: number
      estimasiGramPerPaket: number
      status: 'terjadwal' | 'terkirim'
      catatan: string | null
    }>
  }
}

export async function muatHalamanZiswaf(
  db: Db,
  masjidId: number,
  nowMs: number = Date.now(),
  opsi?: { zakatPeriodeId?: number; kurbanPeriodeId?: number },
): Promise<DataHalamanZiswaf> {
  const m = await bacaMasjid(db, masjidId)
  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)

  const [daftarZakatPeriode, daftarKurbanPeriode] = await Promise.all([
    db
      .select()
      .from(zakatPeriode)
      .where(eq(zakatPeriode.masjidId, masjidId))
      .orderBy(desc(zakatPeriode.id)),
    db
      .select()
      .from(kurbanPeriode)
      .where(eq(kurbanPeriode.masjidId, masjidId))
      .orderBy(desc(kurbanPeriode.id)),
  ])

  const zakatAktif =
    daftarZakatPeriode.find((p) => p.id === opsi?.zakatPeriodeId) ??
    daftarZakatPeriode.find((p) => p.aktif) ??
    daftarZakatPeriode[0] ??
    null

  const kurbanAktif =
    daftarKurbanPeriode.find((p) => p.id === opsi?.kurbanPeriodeId) ??
    daftarKurbanPeriode.find((p) => p.aktif) ??
    daftarKurbanPeriode[0] ??
    null

  const [terimaRows, salurRows, hewanRows, pesertaRows, distRows] =
    await Promise.all([
      zakatAktif
        ? db
            .select()
            .from(zakatTerima)
            .where(
              and(
                eq(zakatTerima.masjidId, masjidId),
                eq(zakatTerima.periodeId, zakatAktif.id),
              ),
            )
            .orderBy(desc(zakatTerima.dibuatPada), desc(zakatTerima.id))
        : Promise.resolve([]),
      zakatAktif
        ? db
            .select()
            .from(zakatSalur)
            .where(
              and(
                eq(zakatSalur.masjidId, masjidId),
                eq(zakatSalur.periodeId, zakatAktif.id),
              ),
            )
            .orderBy(desc(zakatSalur.dibuatPada), desc(zakatSalur.id))
        : Promise.resolve([]),
      kurbanAktif
        ? db
            .select()
            .from(kurbanHewan)
            .where(
              and(
                eq(kurbanHewan.masjidId, masjidId),
                eq(kurbanHewan.periodeId, kurbanAktif.id),
              ),
            )
            .orderBy(asc(kurbanHewan.kode), asc(kurbanHewan.id))
        : Promise.resolve([]),
      kurbanAktif
        ? db
            .select()
            .from(kurbanPeserta)
            .where(
              and(
                eq(kurbanPeserta.masjidId, masjidId),
                eq(kurbanPeserta.periodeId, kurbanAktif.id),
              ),
            )
            .orderBy(desc(kurbanPeserta.dibuatPada), desc(kurbanPeserta.id))
        : Promise.resolve([]),
      kurbanAktif
        ? db
            .select()
            .from(kurbanDistribusi)
            .where(
              and(
                eq(kurbanDistribusi.masjidId, masjidId),
                eq(kurbanDistribusi.periodeId, kurbanAktif.id),
              ),
            )
            .orderBy(desc(kurbanDistribusi.id))
        : Promise.resolve([]),
    ])

  const ringkasanZakat = {
    totalJiwa: 0,
    totalBerasGram: 0,
    totalUangRp: 0,
    tersalurkanBerasGram: 0,
    tersalurkanUangRp: 0,
    jumlahMustahik: 0,
  }
  for (const t of terimaRows) {
    if (t.dibatalkanPada) continue
    ringkasanZakat.totalJiwa += t.jumlahJiwa
    ringkasanZakat.totalBerasGram += t.beratBerasGram
    ringkasanZakat.totalUangRp += t.nominalRp
  }
  for (const s of salurRows) {
    if (s.dibatalkanPada || s.status === 'batal') continue
    if (s.status === 'tersalurkan') {
      ringkasanZakat.tersalurkanBerasGram += s.beratBerasGram
      ringkasanZakat.tersalurkanUangRp += s.nominalRp
      ringkasanZakat.jumlahMustahik += 1
    }
  }

  const hewanById = new Map(hewanRows.map((h) => [h.id, h]))
  const terisiPerHewan = new Map<number, number>()
  let pesertaAktif = 0
  let pesertaLunas = 0
  let totalDanaMasukRp = 0
  for (const p of pesertaRows) {
    if (p.dibatalkanPada || p.statusBayar === 'batal') continue
    pesertaAktif += 1
    terisiPerHewan.set(p.hewanId, (terisiPerHewan.get(p.hewanId) ?? 0) + 1)
    if (p.statusBayar === 'lunas') {
      pesertaLunas += 1
      totalDanaMasukRp += p.nominalRp
    }
  }

  let jumlahSapiKerbau = 0
  let jumlahKambingDomba = 0
  let slotTersedia = 0
  const hewan = hewanRows.map((h) => {
    const terisi = terisiPerHewan.get(h.id) ?? 0
    if (h.jenis === 'sapi' || h.jenis === 'kerbau') jumlahSapiKerbau += 1
    else jumlahKambingDomba += 1
    if (h.status === 'terbuka') {
      slotTersedia += Math.max(0, h.kapasitasPeserta - terisi)
    }
    return {
      id: h.id,
      kode: h.kode,
      jenis: h.jenis as JenisHewanKurban,
      kapasitasPeserta: h.kapasitasPeserta,
      terisi,
      hargaEstimasiRp: h.hargaEstimasiRp,
      status: h.status as StatusHewanKurban,
      catatan: h.catatan,
    }
  })

  return {
    hariIni,
    zakat: {
      daftarPeriode: daftarZakatPeriode.map((p) => ({
        id: p.id,
        nama: p.nama,
        tahunHijriah: p.tahunHijriah,
        standarBerasGram: p.standarBerasGram,
        standarUangRp: p.standarUangRp,
        aktif: p.aktif,
        tampilDiTv: p.tampilDiTv,
      })),
      periodeAktifId: zakatAktif?.id ?? null,
      ringkasan: ringkasanZakat,
      terima: terimaRows.map((t) => ({
        id: t.id,
        jenis: t.jenis as JenisZakat,
        bentuk: t.bentuk as BentukZakat,
        namaMuzakki: t.namaMuzakki,
        jumlahJiwa: t.jumlahJiwa,
        beratBerasGram: t.beratBerasGram,
        nominalRp: t.nominalRp,
        tanggal: t.tanggal,
        catatan: t.catatan,
        dicatatOlehNama: t.dicatatOlehNama,
        dibatalkan: Boolean(t.dibatalkanPada),
        alasanBatal: t.alasanBatal,
      })),
      salur: salurRows.map((s) => ({
        id: s.id,
        namaMustahik: s.namaMustahik,
        asnaf: s.asnaf as AsnafZakat,
        beratBerasGram: s.beratBerasGram,
        nominalRp: s.nominalRp,
        tanggal: s.tanggal,
        status: s.status as 'terjadwal' | 'tersalurkan' | 'batal',
        catatan: s.catatan,
        dicatatOlehNama: s.dicatatOlehNama,
        alasanBatal: s.alasanBatal,
      })),
    },
    kurban: {
      daftarPeriode: daftarKurbanPeriode.map((p) => ({
        id: p.id,
        nama: p.nama,
        tahunHijriah: p.tahunHijriah,
        hargaPatunganSapiRp: p.hargaPatunganSapiRp,
        hargaKambingRp: p.hargaKambingRp,
        aktif: p.aktif,
        tampilDiTv: p.tampilDiTv,
      })),
      periodeAktifId: kurbanAktif?.id ?? null,
      ringkasan: {
        jumlahSapiKerbau,
        jumlahKambingDomba,
        pesertaAktif,
        pesertaLunas,
        totalDanaMasukRp,
        slotTersedia,
        totalPaketDistribusi: distRows.reduce(
          (sum, d) => sum + d.jumlahPaket,
          0,
        ),
      },
      hewan,
      peserta: pesertaRows.map((p) => {
        const h = hewanById.get(p.hewanId)
        return {
          id: p.id,
          hewanId: p.hewanId,
          hewanKode: h?.kode ?? `#${p.hewanId}`,
          hewanJenis: (h?.jenis ?? 'sapi') as JenisHewanKurban,
          namaPeserta: p.namaPeserta,
          atasNama: p.atasNama,
          kontak: p.kontak,
          nominalRp: p.nominalRp,
          statusBayar: p.statusBayar as StatusBayarKurban,
          tanggalDaftar: p.tanggalDaftar,
          catatan: p.catatan,
          alasanBatal: p.alasanBatal,
        }
      }),
      distribusi: distRows.map((d) => ({
        id: d.id,
        kelompokPenerima: d.kelompokPenerima,
        jumlahPaket: d.jumlahPaket,
        estimasiGramPerPaket: d.estimasiGramPerPaket,
        status: d.status as 'terjadwal' | 'terkirim',
        catatan: d.catatan,
      })),
    },
  }
}
