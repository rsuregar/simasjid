import { db } from '#/lib/db/client'
import {
  apakahTerkunciSalatSekarang,
  pastikanPenggunaRemote,
} from '#/lib/remote/aksi'
import { responsOptionsRemote } from '#/lib/remote/cors'
import {
  bacaPenggunaApiRemote,
  jsonRemote,
  tanganiGalatRemote,
} from '#/lib/remote/sesi-api'
import { ambilItemMurottal } from '#/lib/tv/playlist'
import { hitungKeadaan } from '#/lib/tv/keadaan'
import { hitungTampilanNormal, siaranMurottalAktif } from '#/lib/tv/siklus'
import { buatSnapshot } from '#/lib/tv/snapshot'
import { apakahRamadan } from '#/lib/jadwal/ramadan'
import { tambahHari, tanggalDiZona } from '#/lib/waktu/zona'

export const dynamic = 'force-dynamic'

export function OPTIONS(request: Request) {
  return responsOptionsRemote(request)
}

export async function GET(request: Request) {
  try {
    const pengguna = await bacaPenggunaApiRemote(request)
    const aktor = pastikanPenggunaRemote(pengguna, 'admin', 'editor')
    const masjidId = aktor.masjidId ?? 1
    const nowMs = Date.now()
    const snapshot = await buatSnapshot(db, nowMs, masjidId)
    if (!snapshot) {
      return jsonRemote(
        request,
        { error: 'Masjid belum dikonfigurasi', kode: 'belum_setup' },
        503,
      )
    }

    const zona = snapshot.masjid.zonaWaktu
    const hariIniTgl = tanggalDiZona(nowMs, zona)
    const kemarinTgl = tambahHari(hariIniTgl, -1)
    const besokTgl = tambahHari(hariIniTgl, 1)
    const hariIni = snapshot.jadwal.find((j) => j.tanggal === hariIniTgl)
    const kemarin = snapshot.jadwal.find((j) => j.tanggal === kemarinTgl)
    const besok = snapshot.jadwal.find((j) => j.tanggal === besokTgl)
    // snapshot.ramadan sudah memuat selisih awal Ramadan masjid
    const ramadanAktif = apakahRamadan(hariIniTgl, snapshot.ramadan)

    const keadaan =
      hariIni && besok
        ? hitungKeadaan({
            nowMs,
            kemarin,
            hariIni,
            besok,
            zona,
            iqamahMenit: snapshot.pengaturan.iqamahMenit,
            durasiSalatMenit: snapshot.pengaturan.durasiSalatMenit,
            durasiJumatMenit: snapshot.pengaturan.durasiJumatMenit,
            ramadan: ramadanAktif,
          })
        : null

    const tampilan =
      keadaan && (keadaan.jenis === 'normal' || keadaan.jenis === 'menjelang')
        ? hitungTampilanNormal(snapshot, keadaan, nowMs)
        : null
    const siaranMurottal = siaranMurottalAktif(tampilan)
    const playlistMurottal = ambilItemMurottal(siaranMurottal)
    const kunci = await apakahTerkunciSalatSekarang(db, nowMs, masjidId)

    return jsonRemote(request, {
      masjid: {
        nama: snapshot.masjid.nama,
        alamat: snapshot.masjid.alamat,
        zonaWaktu: snapshot.masjid.zonaWaktu,
        tema: snapshot.masjid.tema,
      },
      waktuServerMs: nowMs,
      keadaanLayar: keadaan?.jenis ?? 'normal',
      terkunciSalat: kunci.terkunci,
      daruratAktif: snapshot.pengumuman?.darurat ?? null,
      siaranMurottal: siaranMurottal
        ? {
            id: siaranMurottal.id,
            judul: siaranMurottal.judul,
            qariNama: siaranMurottal.qariNama ?? siaranMurottal.qari,
            selesai: siaranMurottal.selesai,
            daftar: playlistMurottal.map((item, indeks) => ({
              indeks,
              suratNomor: item.suratNomor,
              suratNama: item.suratNama,
            })),
          }
        : null,
    })
  } catch (err) {
    return tanganiGalatRemote(request, err)
  }
}
