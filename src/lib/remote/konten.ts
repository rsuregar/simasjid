import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'
import {
  daftarAgenda,
  daftarPetugasJumat,
  daftarTayangan,
  hapusAgenda,
  hapusPetugasJumat,
  hapusTayangan,
  simpanAgenda,
  simpanPetugasJumat,
  simpanTayangan,
  ubahAktifTayangan,
} from '#/lib/admin/aksi-m2'
import {
  daftarSiaran,
  hapusSiaran,
  simpanSiaran,
  ubahAktifSiaran,
} from '#/lib/admin/aksi-m3'
import { apakahTanggalJumat, SkemaRunningText } from '#/lib/admin/skema-m2'
import { tayangan } from '#/lib/db/schema'
import type { Db } from '#/lib/db/types'
import { bacaMasjid, simpanMasjid } from '#/lib/masjid/repo'
import { segarkanTv } from '#/lib/tv/segarkan'
import { NAMA_TEMA, type NamaTema } from '#/lib/tv/snapshot'
import { tambahHari, tanggalDiZona, type ZonaWaktu } from '#/lib/waktu/zona'
import {
  GalatRemoteError,
  pastikanPenggunaRemote,
  type DepsRemote,
  type PenggunaRemote,
} from './aksi'

export type RingkasanKontenRemote = {
  hariIni: string
  zonaWaktu: string
  jumatBerikutnya: string
  tema: NamaTema
  fotoLatarUrl: string | null
  tampilkanKasSorotan: boolean
  tampilkanTerjemahanMurottal: boolean
  murottalPutarKarousel: boolean
  bunyiPengingat: 'mati' | 'bip' | 'nada'
  suaraPengumuman: boolean
  runningText: string
  kecepatanTicker: 'lambat' | 'sedang' | 'cepat'
  petugasJumat: Array<{
    id: number
    tanggal: string
    khatib: string
    imam: string
    muadzin: string | null
    tema: string | null
  }>
  agenda: Array<{
    id: number
    judul: string
    mulai: string
    selesai: string | null
    pemateri: string | null
    tempat: string | null
    tayangDiTv: boolean
    berulang: 'tidak' | 'mingguan'
  }>
  tayangan: Array<{
    id: number
    jenis: 'teks' | 'poster' | 'ayat' | 'doa'
    judul: string
    isi: string | null
    gambarUrl: string | null
    sorot: boolean
    aktif: boolean
    mulaiTanggal: string
    selesaiTanggal: string | null
  }>
  siaran: Array<{
    id: number
    jenis: 'youtube' | 'murottal'
    judul: string
    pemateri: string | null
    url: string | null
    qari: string | null
    qariNama: string | null
    suratNomor: number | null
    suratNama: string | null
    mulai: string
    selesai: string
    berulang: 'tidak' | 'harian' | 'mingguan'
    aktif: boolean
  }>
}

function cariJumatBerikutnya(hariIni: string): string {
  for (let i = 0; i < 7; i++) {
    const t = tambahHari(hariIni, i)
    if (apakahTanggalJumat(t)) return t
  }
  return hariIni
}

export async function muatRingkasanKontenRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  nowMs: number = Date.now(),
): Promise<RingkasanKontenRemote> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const m = await bacaMasjid(db, masjidId)
  const zona = (m?.zonaWaktu ?? 'Asia/Makassar') as ZonaWaktu
  const hariIni = tanggalDiZona(nowMs, zona)
  const jumatBerikutnya = cariJumatBerikutnya(hariIni)

  const [petugasRows, agendaRows, tayanganRows, siaranRows] = await Promise.all(
    [
      daftarPetugasJumat(db, masjidId),
      daftarAgenda(db, masjidId),
      daftarTayangan(db, masjidId),
      daftarSiaran(db, masjidId),
    ],
  )

  const kecepatanRaw = m?.kecepatanTicker
  const kecepatanTicker: 'lambat' | 'sedang' | 'cepat' =
    kecepatanRaw === 'lambat' || kecepatanRaw === 'cepat'
      ? kecepatanRaw
      : 'sedang'

  const temaRaw = m?.tema ?? 'zaitun'
  const tema: NamaTema = (NAMA_TEMA as readonly string[]).includes(temaRaw)
    ? (temaRaw as NamaTema)
    : 'zaitun'

  const bunyiRaw = m?.bunyiPengingat
  const bunyiPengingat: 'mati' | 'bip' | 'nada' =
    bunyiRaw === 'bip' || bunyiRaw === 'nada' ? bunyiRaw : 'mati'

  return {
    hariIni,
    zonaWaktu: zona,
    jumatBerikutnya,
    tema,
    fotoLatarUrl: m?.fotoLatarUrl ?? null,
    tampilkanKasSorotan: Boolean(m?.tampilkanKasSorotan),
    tampilkanTerjemahanMurottal: Boolean(m?.tampilkanTerjemahanMurottal),
    murottalPutarKarousel: m?.murottalPutarKarousel ?? true,
    bunyiPengingat,
    suaraPengumuman: Boolean(m?.suaraPengumuman),
    runningText: m?.runningText ?? '',
    kecepatanTicker,
    petugasJumat: petugasRows
      .filter((p) => p.tanggal >= hariIni)
      .slice(0, 6)
      .map((p) => ({
        id: p.id,
        tanggal: p.tanggal,
        khatib: p.khatib,
        imam: p.imam,
        muadzin: p.muadzin,
        tema: p.tema,
      })),
    agenda: agendaRows
      .filter((a) => {
        const batas = a.selesai ?? a.mulai
        return a.berulang === 'mingguan' || batas.getTime() >= nowMs - 86_400_000
      })
      .slice(0, 20)
      .map((a) => ({
        id: a.id,
        judul: a.judul,
        mulai: a.mulai.toISOString(),
        selesai: a.selesai ? a.selesai.toISOString() : null,
        pemateri: a.pemateri,
        tempat: a.tempat,
        tayangDiTv: a.tayangDiTv,
        berulang: a.berulang === 'mingguan' ? 'mingguan' : 'tidak',
      })),
    tayangan: tayanganRows.slice(0, 30).map((t) => ({
      id: t.id,
      jenis: t.jenis as 'teks' | 'poster' | 'ayat' | 'doa',
      judul: t.judul,
      isi: t.isi,
      gambarUrl: t.gambarUrl,
      sorot: t.sorot,
      aktif: t.aktif,
      mulaiTanggal: t.mulaiTanggal,
      selesaiTanggal: t.selesaiTanggal,
    })),
    siaran: siaranRows.slice(0, 25).map((s) => ({
      id: s.id,
      jenis: s.jenis as 'youtube' | 'murottal',
      judul: s.judul,
      pemateri: s.pemateri,
      url: s.url,
      qari: s.qari,
      qariNama: s.qariNama,
      suratNomor: s.suratNomor,
      suratNama: s.suratNama,
      mulai: s.mulai.toISOString(),
      selesai: s.selesai.toISOString(),
      berulang: (s.berulang as 'tidak' | 'harian' | 'mingguan') ?? 'tidak',
      aktif: s.aktif,
    })),
  }
}

const SkemaAksiKonten = z.discriminatedUnion('aksi', [
  z.object({
    aksi: z.literal('simpan_tema_tampilan'),
    tema: z.enum(NAMA_TEMA),
    fotoLatarUrl: z.string().trim().max(500).nullable().optional(),
    tampilkanKasSorotan: z.boolean().optional(),
    tampilkanTerjemahanMurottal: z.boolean().optional(),
    murottalPutarKarousel: z.boolean().optional(),
    bunyiPengingat: z.enum(['mati', 'bip', 'nada']).optional(),
    suaraPengumuman: z.boolean().optional(),
  }),
  z.object({
    aksi: z.literal('simpan_running_text'),
    runningText: z.string(),
    kecepatanTicker: z.enum(['lambat', 'sedang', 'cepat']).optional(),
  }),
  z.object({
    aksi: z.literal('simpan_petugas_jumat'),
    data: z.record(z.string(), z.unknown()),
  }),
  z.object({
    aksi: z.literal('hapus_petugas_jumat'),
    id: z.number().int().positive(),
  }),
  z.object({
    aksi: z.literal('simpan_agenda'),
    data: z.record(z.string(), z.unknown()),
  }),
  z.object({
    aksi: z.literal('hapus_agenda'),
    id: z.number().int().positive(),
  }),
  z.object({
    aksi: z.literal('simpan_tayangan'),
    data: z.record(z.string(), z.unknown()),
  }),
  z.object({
    aksi: z.literal('ubah_aktif_tayangan'),
    id: z.number().int().positive(),
    aktif: z.boolean(),
  }),
  z.object({
    aksi: z.literal('ubah_sorot_tayangan'),
    id: z.number().int().positive(),
    sorot: z.boolean(),
  }),
  z.object({
    aksi: z.literal('hapus_tayangan'),
    id: z.number().int().positive(),
  }),
  z.object({
    aksi: z.literal('simpan_siaran'),
    data: z.record(z.string(), z.unknown()),
  }),
  z.object({
    aksi: z.literal('ubah_aktif_siaran'),
    id: z.number().int().positive(),
    aktif: z.boolean(),
  }),
  z.object({
    aksi: z.literal('hapus_siaran'),
    id: z.number().int().positive(),
  }),
])

export async function jalankanAksiKontenRemote(
  db: Db,
  pengguna: PenggunaRemote | null,
  input: unknown,
  deps?: DepsRemote,
): Promise<{ ok: true; pesan: string }> {
  const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
  const masjidId = aktor.masjidId ?? 1
  const parsed = SkemaAksiKonten.parse(input)
  const depsAksi = {
    masjidId,
    nowMs: deps?.nowMs,
    segarkan: deps?.segarkanTv ?? segarkanTv,
  }
  const penggunaSesi = {
    peran: aktor.peran,
    nonaktifPada: aktor.nonaktifPada,
    masjidId,
  }

  try {
    switch (parsed.aksi) {
      case 'simpan_tema_tampilan': {
        if (
          parsed.tema === 'foto' &&
          (!parsed.fotoLatarUrl || parsed.fotoLatarUrl.trim().length === 0)
        ) {
          throw new GalatRemoteError(
            400,
            'foto_tema_wajib',
            'Unggah foto latar masjid terlebih dahulu untuk memakai tema Foto Sendiri.',
          )
        }
        await simpanMasjid(
          db,
          {
            tema: parsed.tema,
            ...(parsed.fotoLatarUrl !== undefined
              ? { fotoLatarUrl: parsed.fotoLatarUrl || null }
              : {}),
            ...(parsed.tampilkanKasSorotan !== undefined
              ? { tampilkanKasSorotan: parsed.tampilkanKasSorotan }
              : {}),
            ...(parsed.tampilkanTerjemahanMurottal !== undefined
              ? {
                  tampilkanTerjemahanMurottal:
                    parsed.tampilkanTerjemahanMurottal,
                }
              : {}),
            ...(parsed.murottalPutarKarousel !== undefined
              ? { murottalPutarKarousel: parsed.murottalPutarKarousel }
              : {}),
            ...(parsed.bunyiPengingat !== undefined
              ? { bunyiPengingat: parsed.bunyiPengingat }
              : {}),
            ...(parsed.suaraPengumuman !== undefined
              ? { suaraPengumuman: parsed.suaraPengumuman }
              : {}),
          },
          masjidId,
        )
        await (deps?.segarkanTv ?? segarkanTv)(masjidId)
        return { ok: true, pesan: 'Pengaturan tema & tampilan TV disimpan.' }
      }
      case 'simpan_running_text': {
        const valid = SkemaRunningText.parse({
          runningText: parsed.runningText,
        })
        await simpanMasjid(
          db,
          {
            runningText: valid.runningText,
            ...(parsed.kecepatanTicker
              ? { kecepatanTicker: parsed.kecepatanTicker }
              : {}),
          },
          masjidId,
        )
        await (deps?.segarkanTv ?? segarkanTv)(masjidId)
        return { ok: true, pesan: 'Running text TV diperbarui.' }
      }
      case 'simpan_petugas_jumat': {
        await simpanPetugasJumat(db, penggunaSesi, parsed.data, depsAksi)
        return { ok: true, pesan: 'Petugas khutbah Jumat disimpan.' }
      }
      case 'hapus_petugas_jumat': {
        await hapusPetugasJumat(db, penggunaSesi, parsed.id, depsAksi)
        return { ok: true, pesan: 'Jadwal petugas Jumat dihapus.' }
      }
      case 'simpan_agenda': {
        await simpanAgenda(db, penggunaSesi, parsed.data, depsAksi)
        return { ok: true, pesan: 'Agenda masjid disimpan.' }
      }
      case 'hapus_agenda': {
        await hapusAgenda(db, penggunaSesi, parsed.id, depsAksi)
        return { ok: true, pesan: 'Agenda masjid dihapus.' }
      }
      case 'simpan_tayangan': {
        await simpanTayangan(db, penggunaSesi, parsed.data, depsAksi)
        return { ok: true, pesan: 'Tayangan TV disimpan.' }
      }
      case 'ubah_aktif_tayangan': {
        await ubahAktifTayangan(
          db,
          penggunaSesi,
          { id: parsed.id, aktif: parsed.aktif },
          depsAksi,
        )
        return {
          ok: true,
          pesan: parsed.aktif
            ? 'Tayangan diaktifkan di TV.'
            : 'Tayangan disembunyikan dari TV.',
        }
      }
      case 'ubah_sorot_tayangan': {
        const [updated] = await db
          .update(tayangan)
          .set({ sorot: parsed.sorot })
          .where(
            and(
              eq(tayangan.id, parsed.id),
              eq(tayangan.masjidId, masjidId),
              isNull(tayangan.dihapusPada),
            ),
          )
          .returning({ id: tayangan.id })
        if (!updated) {
          throw new GalatRemoteError(
            404,
            'tayangan_tidak_ditemukan',
            'Tayangan tidak ditemukan',
          )
        }
        await (deps?.segarkanTv ?? segarkanTv)(masjidId)
        return {
          ok: true,
          pesan: parsed.sorot
            ? 'Poster disorot layar penuh di TV.'
            : 'Sorotan layar penuh poster dimatikan.',
        }
      }
      case 'hapus_tayangan': {
        await hapusTayangan(db, penggunaSesi, parsed.id, depsAksi)
        return { ok: true, pesan: 'Tayangan TV dihapus.' }
      }
      case 'simpan_siaran': {
        await simpanSiaran(db, penggunaSesi, parsed.data, depsAksi)
        return { ok: true, pesan: 'Jadwal siaran TV disimpan.' }
      }
      case 'ubah_aktif_siaran': {
        await ubahAktifSiaran(
          db,
          penggunaSesi,
          { id: parsed.id, aktif: parsed.aktif },
          depsAksi,
        )
        return {
          ok: true,
          pesan: parsed.aktif
            ? 'Jadwal siaran diaktifkan.'
            : 'Jadwal siaran dinonaktifkan.',
        }
      }
      case 'hapus_siaran': {
        await hapusSiaran(db, penggunaSesi, parsed.id, depsAksi)
        return { ok: true, pesan: 'Jadwal siaran dihapus.' }
      }
    }
  } catch (err) {
    if (err instanceof GalatRemoteError || err instanceof z.ZodError) {
      throw err
    }
    const pesan = err instanceof Error ? err.message : 'Gagal memperbarui konten'
    throw new GalatRemoteError(400, 'aksi_konten_gagal', pesan)
  }
}
