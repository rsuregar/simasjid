import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export type KonfigDesktop = {
  port: number
  dbPort: number
  betterAuthSecret: string
  cronSecret: string
  autoStart: boolean
  autoBukaTvLayar2: boolean
  modeBox: boolean
  jalanSaatLogin: boolean
  maksBackupHarian: number
}

const BAWAAN_PORT = 3000
const BAWAAN_DB_PORT = 54329

function buatRahasiaAcak(): string {
  return crypto.randomBytes(32).toString('base64')
}

export function bacaAtauBuatKonfig(dirData: string): KonfigDesktop {
  fs.mkdirSync(dirData, { recursive: true })
  const berkas = path.join(dirData, 'config.json')
  if (fs.existsSync(berkas)) {
    try {
      const mentah = JSON.parse(fs.readFileSync(berkas, 'utf8')) as Partial<KonfigDesktop>
      const lengkap: KonfigDesktop = {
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
        autoStart: Boolean(mentah.autoStart),
        autoBukaTvLayar2: Boolean(mentah.autoBukaTvLayar2),
        modeBox: Boolean(mentah.modeBox),
        jalanSaatLogin: Boolean(mentah.jalanSaatLogin),
        maksBackupHarian:
          typeof mentah.maksBackupHarian === 'number' &&
          mentah.maksBackupHarian >= 1 &&
          mentah.maksBackupHarian <= 30
            ? mentah.maksBackupHarian
            : 7,
      }
      fs.writeFileSync(berkas, JSON.stringify(lengkap, null, 2), 'utf8')
      return lengkap
    } catch {
      // Lanjut buat konfigurasi baru bila berkas rusak
    }
  }

  const baru: KonfigDesktop = {
    port: BAWAAN_PORT,
    dbPort: BAWAAN_DB_PORT,
    betterAuthSecret: buatRahasiaAcak(),
    cronSecret: buatRahasiaAcak(),
    autoStart: false,
    autoBukaTvLayar2: false,
    modeBox: false,
    jalanSaatLogin: false,
    maksBackupHarian: 7,
  }
  fs.writeFileSync(berkas, JSON.stringify(baru, null, 2), 'utf8')
  return baru
}

export function simpanKonfig(
  dirData: string,
  perubahan: Partial<
    Pick<
      KonfigDesktop,
      'autoStart' | 'autoBukaTvLayar2' | 'modeBox' | 'jalanSaatLogin' | 'port'
    >
  >,
): KonfigDesktop {
  const sekarang = bacaAtauBuatKonfig(dirData)
  const baru: KonfigDesktop = {
    ...sekarang,
    ...perubahan,
  }
  fs.writeFileSync(
    path.join(dirData, 'config.json'),
    JSON.stringify(baru, null, 2),
    'utf8',
  )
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
