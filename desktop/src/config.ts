import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export type KonfigDesktop = {
  port: number
  dbPort: number
  betterAuthSecret: string
  cronSecret: string
  modeBox: boolean
  jalanSaatLogin: boolean
  maksBackupHarian: number
}

const BAWAAN_PORT = 3000
const BAWAAN_DB_PORT = 54329

function buatRahasiaAcak(): string {
  return crypto.randomBytes(32).toString('base64')
}

/** Tulis atomik (tmp + rename) dan lewati bila isi tidak berubah. */
function tulisKonfigAtomik(berkas: string, konfig: KonfigDesktop): void {
  const isi = JSON.stringify(konfig, null, 2)
  try {
    if (fs.readFileSync(berkas, 'utf8') === isi) return
  } catch {
    // belum ada / tak terbaca -> tulis
  }
  const tmp = `${berkas}.tmp`
  fs.writeFileSync(tmp, isi, 'utf8')
  fs.renameSync(tmp, berkas)
}

function tulisKonfigAman(berkas: string, konfig: KonfigDesktop): void {
  try {
    tulisKonfigAtomik(berkas, konfig)
  } catch (err) {
    console.error('[config] gagal menulis config.json, memakai konfigurasi di memori:', err)
  }
}

export function bacaAtauBuatKonfig(dirData: string): KonfigDesktop {
  fs.mkdirSync(dirData, { recursive: true })
  const berkas = path.join(dirData, 'config.json')
  if (fs.existsSync(berkas)) {
    let lengkap: KonfigDesktop | null = null
    try {
      const mentah = JSON.parse(fs.readFileSync(berkas, 'utf8')) as Partial<KonfigDesktop>
      lengkap = {
        port:
          typeof mentah.port === 'number' && mentah.port >= 1024 && mentah.port <= 65535
            ? mentah.port
            : BAWAAN_PORT,
        dbPort:
          typeof mentah.dbPort === 'number' &&
          mentah.dbPort >= 1024 &&
          mentah.dbPort <= 65535
            ? mentah.dbPort
            : BAWAAN_DB_PORT,
        betterAuthSecret:
          typeof mentah.betterAuthSecret === 'string' &&
          mentah.betterAuthSecret.length >= 32
            ? mentah.betterAuthSecret
            : buatRahasiaAcak(),
        cronSecret:
          typeof mentah.cronSecret === 'string' &&
          mentah.cronSecret.length >= 32
            ? mentah.cronSecret
            : buatRahasiaAcak(),
        modeBox: Boolean(mentah.modeBox),
        jalanSaatLogin: Boolean(mentah.jalanSaatLogin),
        maksBackupHarian:
          typeof mentah.maksBackupHarian === 'number' &&
          mentah.maksBackupHarian >= 1 &&
          mentah.maksBackupHarian <= 30
            ? mentah.maksBackupHarian
            : 7,
      }
    } catch (err) {
      // Hanya galat baca/parse yang berarti berkas rusak. Simpan salinannya (sekali saja,
      // jangan timpa cadangan lama) agar rahasia lama tidak hilang diam-diam.
      const cadangan = `${berkas}.bak`
      try {
        if (!fs.existsSync(cadangan)) fs.copyFileSync(berkas, cadangan)
      } catch {
        // abaikan; tetap lanjut buat konfigurasi baru
      }
      console.error('[config] config.json rusak, disalin ke config.json.bak:', err)
    }
    if (lengkap) {
      // Galat tulis (AV mengunci, disk penuh, folder read-only) BUKAN kerusakan:
      // pakai konfigurasi di memori, jangan buat ulang rahasia.
      tulisKonfigAman(berkas, lengkap)
      return lengkap
    }
  }

  const baru: KonfigDesktop = {
    port: BAWAAN_PORT,
    dbPort: BAWAAN_DB_PORT,
    betterAuthSecret: buatRahasiaAcak(),
    cronSecret: buatRahasiaAcak(),
    modeBox: false,
    jalanSaatLogin: false,
    maksBackupHarian: 7,
  }
  tulisKonfigAman(berkas, baru)
  return baru
}

export function simpanKonfig(
  dirData: string,
  perubahan: Partial<
    Pick<
      KonfigDesktop,
      'modeBox' | 'jalanSaatLogin' | 'port'
    >
  >,
): KonfigDesktop {
  const sekarang = bacaAtauBuatKonfig(dirData)
  const baru: KonfigDesktop = {
    ...sekarang,
    ...perubahan,
  }
  tulisKonfigAtomik(path.join(dirData, 'config.json'), baru)
  return baru
}

export function temukanAlamatLan(): string[] {
  const ifaces = os.networkInterfaces()
  const hasil: string[] = []
  for (const daftar of Object.values(ifaces)) {
    if (!daftar) continue
    for (const info of daftar) {
      if (info.family === 'IPv4' && !info.internal) {
        hasil.push(info.address)
      }
    }
  }
  return hasil
}
