import { daftarTayangan } from '#/lib/admin/aksi-m2'
import { db } from '#/lib/db/client'
import { bacaMasjid } from '#/lib/masjid/repo'
import { tanggalDiZona } from '#/lib/waktu/zona'
import { wajibPeranAtauRedirect } from '../akses'
import { zonaAtauBawaan } from '../format'
import { TayanganClient } from './TayanganClient'

export const dynamic = 'force-dynamic'

async function muatDataTayangan(masjidId: number) {
  const nowMs = Date.now()
  const [m, daftar] = await Promise.all([
    bacaMasjid(db, masjidId),
    daftarTayangan(db, masjidId),
  ])
  const zona = zonaAtauBawaan(m?.zonaWaktu)
  const hariIni = tanggalDiZona(nowMs, zona)
  return { m, daftar, hariIni }
}

export default async function TayanganAdminPage() {
  const sesi = await wajibPeranAtauRedirect('admin', 'editor')

  const { m, daftar, hariIni } = await muatDataTayangan(sesi.masjidId)

  return (
    <TayanganClient
      runningTextAwal={m?.runningText ?? ''}
      daftarAwal={daftar.map((item) => ({
        id: item.id,
        jenis: item.jenis as 'teks' | 'poster' | 'ayat' | 'doa',
        judul: item.judul,
        isi: item.isi,
        gambarUrl: item.gambarUrl,
        lebar: item.lebar,
        tinggi: item.tinggi,
        sorot: item.sorot,
        teksArab: item.teksArab,
        terjemahan: item.terjemahan,
        rujukan: item.rujukan,
        mulaiTanggal: item.mulaiTanggal,
        selesaiTanggal: item.selesaiTanggal,
        urutan: item.urutan,
        aktif: item.aktif,
      }))}
      hariIni={hariIni}
    />
  )
}
