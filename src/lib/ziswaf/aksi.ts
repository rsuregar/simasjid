import { and, eq, isNull, ne, sql } from 'drizzle-orm'
import { pastikanPeran } from '#/lib/admin/aksi'
import type { DepsAksi, PenggunaSesi } from '#/lib/admin/aksi'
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
import {
  SkemaBatalCatatan,
  SkemaBuatKurbanPeriode,
  SkemaBuatZakatPeriode,
  SkemaCatatDistribusiKurban,
  SkemaCatatZakatSalur,
  SkemaCatatZakatTerima,
  SkemaDaftarPesertaKurban,
  SkemaTambahHewanKurban,
} from './skema'

export class ZiswafError extends Error {
  constructor(pesan: string) {
    super(pesan)
    this.name = 'ZiswafError'
  }
}

async function segarkanDefault(deps: DepsAksi | undefined, masjidId: number) {
  if (deps?.segarkanTv) {
    await deps.segarkanTv()
    return
  }
  const { segarkanTv } = await import('#/lib/tv/segarkan')
  await segarkanTv(masjidId)
}

function kunciKurban(masjidId: number): number {
  return 890_000 + masjidId
}

export async function jalankanBuatZakatPeriode(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBuatZakatPeriode.parse(input)

  const [baru] = await db
    .insert(zakatPeriode)
    .values({
      masjidId,
      nama: data.nama,
      tahunHijriah: data.tahunHijriah,
      standarBerasGram: data.standarBerasGram,
      standarUangRp: data.standarUangRp,
      aktif: true,
      tampilDiTv: data.tampilDiTv,
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, periode: baru }
}

export async function jalankanAturTampilTvZakat(
  db: Db,
  pengguna: PenggunaSesi | null,
  periodeId: number,
  tampilDiTv: boolean,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [diperbarui] = await db
    .update(zakatPeriode)
    .set({ tampilDiTv })
    .where(
      and(eq(zakatPeriode.id, periodeId), eq(zakatPeriode.masjidId, masjidId)),
    )
    .returning()
  if (!diperbarui) throw new ZiswafError('Periode zakat tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, periode: diperbarui }
}

export async function jalankanCatatZakatTerima(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaCatatZakatTerima.parse(input)

  const [periode] = await db
    .select({ id: zakatPeriode.id })
    .from(zakatPeriode)
    .where(
      and(
        eq(zakatPeriode.id, data.periodeId),
        eq(zakatPeriode.masjidId, masjidId),
      ),
    )
    .limit(1)
  if (!periode) throw new ZiswafError('Periode zakat tidak ditemukan')

  const [baris] = await db
    .insert(zakatTerima)
    .values({
      masjidId,
      periodeId: periode.id,
      jenis: data.jenis,
      bentuk: data.bentuk,
      namaMuzakki: data.namaMuzakki,
      jumlahJiwa: data.jumlahJiwa,
      beratBerasGram: data.bentuk === 'beras' ? data.beratBerasGram : 0,
      nominalRp: data.bentuk === 'uang' ? data.nominalRp : 0,
      tanggal: data.tanggal,
      catatan: data.catatan,
      dicatatOleh: pengguna?.id ?? '',
      dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function jalankanBatalZakatTerima(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBatalCatatan.parse(input)

  const [baris] = await db
    .update(zakatTerima)
    .set({
      dibatalkanPada: new Date(),
      dibatalkanOleh: pengguna?.id ?? '',
      alasanBatal: data.alasanBatal,
    })
    .where(
      and(
        eq(zakatTerima.id, data.id),
        eq(zakatTerima.masjidId, masjidId),
        isNull(zakatTerima.dibatalkanPada),
      ),
    )
    .returning()

  if (!baris) {
    throw new ZiswafError('Catatan zakat tidak ditemukan atau sudah dibatalkan')
  }
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanCatatZakatSalur(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaCatatZakatSalur.parse(input)

  const [periode] = await db
    .select({ id: zakatPeriode.id })
    .from(zakatPeriode)
    .where(
      and(
        eq(zakatPeriode.id, data.periodeId),
        eq(zakatPeriode.masjidId, masjidId),
      ),
    )
    .limit(1)
  if (!periode) throw new ZiswafError('Periode zakat tidak ditemukan')

  const [baris] = await db
    .insert(zakatSalur)
    .values({
      masjidId,
      periodeId: periode.id,
      namaMustahik: data.namaMustahik,
      asnaf: data.asnaf,
      beratBerasGram: data.beratBerasGram,
      nominalRp: data.nominalRp,
      tanggal: data.tanggal,
      status: data.status,
      catatan: data.catatan,
      dicatatOleh: pengguna?.id ?? '',
      dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function jalankanBatalZakatSalur(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBatalCatatan.parse(input)

  const [baris] = await db
    .update(zakatSalur)
    .set({
      status: 'batal',
      dibatalkanPada: new Date(),
      alasanBatal: data.alasanBatal,
    })
    .where(
      and(
        eq(zakatSalur.id, data.id),
        eq(zakatSalur.masjidId, masjidId),
        isNull(zakatSalur.dibatalkanPada),
      ),
    )
    .returning()

  if (!baris) {
    throw new ZiswafError(
      'Catatan penyaluran tidak ditemukan atau sudah dibatalkan',
    )
  }
  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanBuatKurbanPeriode(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBuatKurbanPeriode.parse(input)

  const [baru] = await db
    .insert(kurbanPeriode)
    .values({
      masjidId,
      nama: data.nama,
      tahunHijriah: data.tahunHijriah,
      hargaPatunganSapiRp: data.hargaPatunganSapiRp,
      hargaKambingRp: data.hargaKambingRp,
      aktif: true,
      tampilDiTv: data.tampilDiTv,
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, periode: baru }
}

export async function jalankanAturTampilTvKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  periodeId: number,
  tampilDiTv: boolean,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [diperbarui] = await db
    .update(kurbanPeriode)
    .set({ tampilDiTv })
    .where(
      and(
        eq(kurbanPeriode.id, periodeId),
        eq(kurbanPeriode.masjidId, masjidId),
      ),
    )
    .returning()
  if (!diperbarui) throw new ZiswafError('Periode kurban tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, periode: diperbarui }
}

export async function jalankanTambahHewanKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaTambahHewanKurban.parse(input)

  const hewan = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${kunciKurban(masjidId)})`)

    const [periode] = await tx
      .select({ id: kurbanPeriode.id })
      .from(kurbanPeriode)
      .where(
        and(
          eq(kurbanPeriode.id, data.periodeId),
          eq(kurbanPeriode.masjidId, masjidId),
        ),
      )
      .limit(1)
    if (!periode) throw new ZiswafError('Periode kurban tidak ditemukan')

    const awalan =
      data.jenis === 'sapi'
        ? 'SAPI'
        : data.jenis === 'kerbau'
          ? 'KRB'
          : data.jenis === 'domba'
            ? 'DMB'
            : 'KMB'
    const kapasitas =
      data.jenis === 'sapi' || data.jenis === 'kerbau' ? 7 : 1

    let kode = data.kode?.toUpperCase() ?? null
    if (!kode) {
      const existing = await tx
        .select({ kode: kurbanHewan.kode })
        .from(kurbanHewan)
        .where(eq(kurbanHewan.periodeId, periode.id))
      let maks = 0
      const re = new RegExp(`^${awalan}-(\\d+)$`)
      for (const e of existing) {
        const m = re.exec(e.kode)
        if (m) maks = Math.max(maks, Number(m[1]))
      }
      kode = `${awalan}-${String(maks + 1).padStart(2, '0')}`
    }

    const [baru] = await tx
      .insert(kurbanHewan)
      .values({
        masjidId,
        periodeId: periode.id,
        kode,
        jenis: data.jenis,
        kapasitasPeserta: kapasitas,
        hargaEstimasiRp: data.hargaEstimasiRp ?? null,
        status: 'terbuka',
        catatan: data.catatan,
      })
      .returning()

    return baru
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, hewan }
}

export async function jalankanDaftarPesertaKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaDaftarPesertaKurban.parse(input)

  const peserta = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${kunciKurban(masjidId)})`)

    const [hewan] = await tx
      .select()
      .from(kurbanHewan)
      .where(
        and(
          eq(kurbanHewan.id, data.hewanId),
          eq(kurbanHewan.masjidId, masjidId),
        ),
      )
      .limit(1)
    if (!hewan) throw new ZiswafError('Hewan kurban tidak ditemukan')
    if (hewan.status === 'disembelih' || hewan.status === 'selesai') {
      throw new ZiswafError('Hewan kurban sudah disembelih/selesai')
    }

    const [hitung] = await tx
      .select({ total: sql<number>`count(*)::int` })
      .from(kurbanPeserta)
      .where(
        and(
          eq(kurbanPeserta.masjidId, masjidId),
          eq(kurbanPeserta.hewanId, hewan.id),
          isNull(kurbanPeserta.dibatalkanPada),
          ne(kurbanPeserta.statusBayar, 'batal'),
        ),
      )
    const terisi = hitung?.total ?? 0
    if (terisi >= hewan.kapasitasPeserta) {
      throw new ZiswafError(
        `Slot ${hewan.kode} sudah penuh (${hewan.kapasitasPeserta} peserta)`,
      )
    }

    const [baru] = await tx
      .insert(kurbanPeserta)
      .values({
        masjidId,
        periodeId: hewan.periodeId,
        hewanId: hewan.id,
        namaPeserta: data.namaPeserta,
        atasNama: data.atasNama,
        kontak: data.kontak,
        nominalRp: data.nominalRp,
        statusBayar: data.statusBayar,
        tanggalDaftar: data.tanggalDaftar,
        lunasPada: data.statusBayar === 'lunas' ? new Date() : null,
        catatan: data.catatan,
        dicatatOleh: pengguna?.id ?? '',
        dicatatOlehNama: pengguna?.nama ?? 'Pengurus',
      })
      .returning()

    if (terisi + 1 >= hewan.kapasitasPeserta && hewan.status === 'terbuka') {
      await tx
        .update(kurbanHewan)
        .set({ status: 'penuh' })
        .where(eq(kurbanHewan.id, hewan.id))
    }

    return baru
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, peserta }
}

export async function jalankanLunasiPesertaKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  pesertaId: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [baris] = await db
    .update(kurbanPeserta)
    .set({ statusBayar: 'lunas', lunasPada: new Date() })
    .where(
      and(
        eq(kurbanPeserta.id, pesertaId),
        eq(kurbanPeserta.masjidId, masjidId),
        eq(kurbanPeserta.statusBayar, 'belum_lunas'),
      ),
    )
    .returning()
  if (!baris) {
    throw new ZiswafError('Peserta tidak ditemukan atau sudah lunas/batal')
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanBatalPesertaKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaBatalCatatan.parse(input)

  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${kunciKurban(masjidId)})`)

    const [baris] = await tx
      .update(kurbanPeserta)
      .set({
        statusBayar: 'batal',
        dibatalkanPada: new Date(),
        alasanBatal: data.alasanBatal,
      })
      .where(
        and(
          eq(kurbanPeserta.id, data.id),
          eq(kurbanPeserta.masjidId, masjidId),
          isNull(kurbanPeserta.dibatalkanPada),
        ),
      )
      .returning()

    if (!baris) {
      throw new ZiswafError(
        'Peserta kurban tidak ditemukan atau sudah dibatalkan',
      )
    }

    // Jika hewan sebelumnya penuh, buka kembali slotnya
    await tx
      .update(kurbanHewan)
      .set({ status: 'terbuka' })
      .where(
        and(
          eq(kurbanHewan.id, baris.hewanId),
          eq(kurbanHewan.masjidId, masjidId),
          eq(kurbanHewan.status, 'penuh'),
        ),
      )
  })

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanCatatDistribusiKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  input: unknown,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1
  const data = SkemaCatatDistribusiKurban.parse(input)

  const [periode] = await db
    .select({ id: kurbanPeriode.id })
    .from(kurbanPeriode)
    .where(
      and(
        eq(kurbanPeriode.id, data.periodeId),
        eq(kurbanPeriode.masjidId, masjidId),
      ),
    )
    .limit(1)
  if (!periode) throw new ZiswafError('Periode kurban tidak ditemukan')

  const [baris] = await db
    .insert(kurbanDistribusi)
    .values({
      masjidId,
      periodeId: periode.id,
      kelompokPenerima: data.kelompokPenerima,
      jumlahPaket: data.jumlahPaket,
      estimasiGramPerPaket: data.estimasiGramPerPaket,
      status: data.status,
      catatan: data.catatan,
    })
    .returning()

  await segarkanDefault(deps, masjidId)
  return { ok: true as const, baris }
}

export async function jalankanTandaiTersalurkanZakat(
  db: Db,
  pengguna: PenggunaSesi | null,
  salurId: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [baris] = await db
    .update(zakatSalur)
    .set({ status: 'tersalurkan' })
    .where(
      and(
        eq(zakatSalur.id, salurId),
        eq(zakatSalur.masjidId, masjidId),
        eq(zakatSalur.status, 'terjadwal'),
        isNull(zakatSalur.dibatalkanPada),
      ),
    )
    .returning()
  if (!baris) {
    throw new ZiswafError('Catatan penyaluran tidak ditemukan atau sudah diproses')
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanUbahStatusHewanKurban(
  db: Db,
  pengguna: PenggunaSesi | null,
  hewanId: number,
  status: 'terbuka' | 'penuh' | 'disembelih' | 'selesai',
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [baris] = await db
    .update(kurbanHewan)
    .set({ status })
    .where(
      and(eq(kurbanHewan.id, hewanId), eq(kurbanHewan.masjidId, masjidId)),
    )
    .returning()
  if (!baris) throw new ZiswafError('Hewan kurban tidak ditemukan')

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}

export async function jalankanTandaiTerkirimDistribusi(
  db: Db,
  pengguna: PenggunaSesi | null,
  distribusiId: number,
  deps?: DepsAksi,
) {
  pastikanPeran(pengguna, 'admin', 'bendahara')
  const masjidId = deps?.masjidId ?? pengguna?.masjidId ?? 1

  const [baris] = await db
    .update(kurbanDistribusi)
    .set({ status: 'terkirim' })
    .where(
      and(
        eq(kurbanDistribusi.id, distribusiId),
        eq(kurbanDistribusi.masjidId, masjidId),
        eq(kurbanDistribusi.status, 'terjadwal'),
      ),
    )
    .returning()
  if (!baris) {
    throw new ZiswafError('Catatan distribusi tidak ditemukan atau sudah terkirim')
  }

  await segarkanDefault(deps, masjidId)
  return { ok: true as const }
}
