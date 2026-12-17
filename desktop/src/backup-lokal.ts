import fs from 'node:fs/promises'
import path from 'node:path'

export type HasilBackupLokal = {
  folder: string
  dibuatPada: string
  dihapusLama: string[]
}

function capWaktu(tanggal = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return [
    tanggal.getFullYear(),
    pad(tanggal.getMonth() + 1),
    pad(tanggal.getDate()),
    '-',
    pad(tanggal.getHours()),
    pad(tanggal.getMinutes()),
    pad(tanggal.getSeconds()),
  ].join('')
}

/**
 * Menyalin folder database PGlite dan unggahan lokal ke folder cadangan bertanggal,
 * lalu merotasi arsip lama agar menyisakan maksimal `maksArsip` salinan terbaru.
 */
export async function buatBackupLokal(opsi: {
  dirDb: string
  dirUploads: string
  dirTujuanBackup: string
  maksArsip?: number
  tanggal?: Date
}): Promise<HasilBackupLokal> {
  const {
    dirDb,
    dirUploads,
    dirTujuanBackup,
    maksArsip = 7,
    tanggal = new Date(),
  } = opsi

  await fs.mkdir(dirTujuanBackup, { recursive: true })
  const nama = `backup-${capWaktu(tanggal)}`
  const target = path.join(dirTujuanBackup, nama)
  await fs.mkdir(target, { recursive: true })

  // Salin DB PGlite bila sudah ada
  try {
    await fs.access(dirDb)
    await fs.cp(dirDb, path.join(target, 'db'), { recursive: true })
  } catch {
    // Belum ada folder DB
  }

  // Salin unggahan lokal bila sudah ada
  try {
    await fs.access(dirUploads)
    await fs.cp(dirUploads, path.join(target, 'uploads'), { recursive: true })
  } catch {
    // Belum ada folder unggahan
  }

  const meta = {
    aplikasi: 'SiMasjid Desktop',
    versiFormat: 1,
    dibuatPada: tanggal.toISOString(),
  }
  await fs.writeFile(
    path.join(target, 'meta.json'),
    JSON.stringify(meta, null, 2),
    'utf8',
  )

  const dihapusLama = await rotasiBackupLokal(dirTujuanBackup, maksArsip)
  return {
    folder: target,
    dibuatPada: meta.dibuatPada,
    dihapusLama,
  }
}

export async function rotasiBackupLokal(
  dirTujuanBackup: string,
  maksArsip: number,
): Promise<string[]> {
  if (maksArsip < 1) return []
  const entri = await fs.readdir(dirTujuanBackup, { withFileTypes: true })
  const daftarBackup = entri
    .filter((e) => e.isDirectory() && e.name.startsWith('backup-'))
    .map((e) => e.name)
    .sort() // Urut kronologis naik (terlama dulu)

  const kelebihan = daftarBackup.length - maksArsip
  if (kelebihan <= 0) return []

  const akanHapus = daftarBackup.slice(0, kelebihan)
  for (const nama of akanHapus) {
    await fs.rm(path.join(dirTujuanBackup, nama), {
      recursive: true,
      force: true,
    })
  }
  return akanHapus
}
