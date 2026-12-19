import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import QRCode from 'qrcode'
import { buatBackupLokal } from './backup-lokal'
import {
  bacaAtauBuatKonfig,
  simpanKonfig,
  temukanAlamatLan,
  type KonfigDesktop,
} from './config'
import { mulaiPgliteLokal, type ServerPgliteAktif } from './pglite-server'
import {
  mulaiServerNext,
  panggilCronHarian,
  type ServerNextAktif,
} from './server-next'

/**
 * Daemon sidecar Node untuk SiMasjid Desktop (Tauri v2):
 * 1. Menyalakan PGlite lokal + migrasi Drizzle otomatis
 * 2. Menyalakan server Next.js Standalone di 0.0.0.0:<port>
 * 3. Membuka API kendali loopback 127.0.0.1:<ctlPort> dengan token bearer acak
 *    agar shell Rust Tauri dapat membaca status, backup, pengaturan, & mematikan DB secara aman.
 */

const dirData = path.resolve(
  process.env.SIMASJID_DATA_DIR || path.join(process.cwd(), '.simasjid-data'),
)
const dirServer = path.resolve(
  process.env.SIMASJID_SERVER_DIR ||
    path.resolve(__dirname, '../resources/app-server'),
)
const ctlPort = Number(process.env.SIMASJID_CTL_PORT || '48921')
const ctlToken = process.env.SIMASJID_CTL_TOKEN || ''

let konfig: KonfigDesktop = bacaAtauBuatKonfig(dirData)
let pgliteAktif: ServerPgliteAktif | null = null
let nextAktif: ServerNextAktif | null = null
let galatBoot: string | null = null
let backupTerakhir: string | null = null
let sedangTutup = false
let timerCron: NodeJS.Timeout | null = null
let timerBackup: NodeJS.Timeout | null = null
let serverKendali: http.Server | null = null

function urlLokal(): string {
  return `http://127.0.0.1:${konfig.port}`
}

function urlLan(): string | null {
  const ip = temukanAlamatLan()[0]
  return ip ? `http://${ip}:${konfig.port}` : null
}

async function bangunStatus() {
  const lan = urlLan()
  const targetQr = `${lan ?? urlLokal()}/remote`
  let qrRemoteSvg: string | null = null
  try {
    qrRemoteSvg = await QRCode.toString(targetQr, {
      type: 'svg',
      margin: 1,
      width: 160,
      color: { dark: '#15201B', light: '#FFFFFF' },
    })
  } catch {
    qrRemoteSvg = null
  }

  return {
    siap: Boolean(nextAktif && !galatBoot),
    galat: galatBoot,
    port: konfig.port,
    urlLokal: urlLokal(),
    urlLan: lan,
    qrRemoteSvg,
    autoStart: konfig.autoStart,
    autoBukaTvLayar2: konfig.autoBukaTvLayar2,
    modeBox: konfig.modeBox,
    jalanSaatLogin: konfig.jalanSaatLogin,
    dirData,
    backupTerakhir,
  }
}

async function bacaJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const teks = Buffer.concat(chunks).toString('utf8').trim()
  if (!teks) return {}
  return JSON.parse(teks) as Record<string, unknown>
}

function kirimJson(
  res: http.ServerResponse,
  status: number,
  payload: unknown,
) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}

async function tutupSemua(kodeKeluar = 0) {
  if (sedangTutup) return
  sedangTutup = true
  if (timerCron) clearInterval(timerCron)
  if (timerBackup) clearInterval(timerBackup)
  if (nextAktif) {
    await nextAktif.hentikan()
    nextAktif = null
  }
  if (pgliteAktif) {
    await pgliteAktif.tutup()
    pgliteAktif = null
  }
  if (serverKendali) {
    await new Promise<void>((resolve) => serverKendali?.close(() => resolve()))
    serverKendali = null
  }
  process.exit(kodeKeluar)
}

function mulaiApiKendali() {
  serverKendali = http.createServer(async (req, res) => {
    if (ctlToken) {
      const auth = req.headers.authorization || ''
      if (auth !== `Bearer ${ctlToken}`) {
        kirimJson(res, 401, { error: 'Tidak berwenang' })
        return
      }
    }

    const url = req.url || '/'
    const method = req.method || 'GET'

    try {
      if (method === 'GET' && url === '/status') {
        kirimJson(res, 200, await bangunStatus())
        return
      }

      if (method === 'POST' && url === '/opsi') {
        const body = await bacaJsonBody(req)
        konfig = simpanKonfig(dirData, {
          ...(typeof body.autoStart === 'boolean'
            ? { autoStart: body.autoStart }
            : {}),
          ...(typeof body.autoBukaTvLayar2 === 'boolean'
            ? { autoBukaTvLayar2: body.autoBukaTvLayar2 }
            : {}),
          ...(typeof body.modeBox === 'boolean'
            ? { modeBox: body.modeBox }
            : {}),
          ...(typeof body.jalanSaatLogin === 'boolean'
            ? { jalanSaatLogin: body.jalanSaatLogin }
            : {}),
        })
        kirimJson(res, 200, await bangunStatus())
        return
      }

      if (method === 'POST' && url === '/backup') {
        const body = await bacaJsonBody(req)
        const tujuan =
          typeof body.tujuan === 'string' && body.tujuan.trim()
            ? path.resolve(body.tujuan.trim())
            : path.join(dirData, 'backups')
        const maksArsip =
          typeof body.tujuan === 'string' && body.tujuan.trim()
            ? 30
            : konfig.maksBackupHarian
        const hasil = await buatBackupLokal({
          dirDb: path.join(dirData, 'db'),
          dirUploads: path.join(dirData, 'uploads'),
          dirTujuanBackup: tujuan,
          maksArsip,
        })
        backupTerakhir = hasil.dibuatPada
        kirimJson(res, 200, {
          ok: true,
          pesan: `Backup tersimpan di ${hasil.folder}`,
          folder: hasil.folder,
          dibuatPada: hasil.dibuatPada,
        })
        return
      }

      if (method === 'POST' && url === '/shutdown') {
        kirimJson(res, 200, { ok: true })
        setTimeout(() => void tutupSemua(0), 50)
        return
      }

      kirimJson(res, 404, { error: 'Tidak ditemukan' })
    } catch (err) {
      kirimJson(res, 500, {
        ok: false,
        error: err instanceof Error ? err.message : 'Galat internal daemon',
      })
    }
  })

  serverKendali.listen(ctlPort, '127.0.0.1', () => {
    console.log(`[daemon] API kendali lokal aktif di 127.0.0.1:${ctlPort}`)
  })
}

async function jalankan() {
  fs.mkdirSync(dirData, { recursive: true })
  mulaiApiKendali()

  const dirDb = path.join(dirData, 'db')
  const dirUploads = path.join(dirData, 'uploads')
  const dirMigrasi = path.join(dirServer, 'drizzle')

  try {
    pgliteAktif = await mulaiPgliteLokal({
      dirDb,
      dirMigrasi,
      port: konfig.dbPort,
    })

    nextAktif = await mulaiServerNext({
      dirServer,
      port: konfig.port,
      databaseUrl: pgliteAktif.databaseUrl,
      betterAuthSecret: konfig.betterAuthSecret,
      cronSecret: konfig.cronSecret,
      uploadDir: dirUploads,
      onLog: (baris) => {
        if (baris) console.log(`[next] ${baris}`)
      },
    })

    // Scheduler harian internal (sinkron jadwal Kemenag & auto-backup rotasi 7 hari)
    const secretCron = konfig.cronSecret
    const base = nextAktif.urlLokal
    setTimeout(() => void panggilCronHarian(base, secretCron), 30_000)
    timerCron = setInterval(
      () => void panggilCronHarian(base, secretCron),
      6 * 60 * 60 * 1000,
    )
    timerBackup = setInterval(() => {
      void buatBackupLokal({
        dirDb,
        dirUploads,
        dirTujuanBackup: path.join(dirData, 'backups'),
        maksArsip: konfig.maksBackupHarian,
      })
        .then((h) => {
          backupTerakhir = h.dibuatPada
        })
        .catch(() => {})
    }, 24 * 60 * 60 * 1000)
  } catch (err) {
    galatBoot =
      err instanceof Error ? err.message : 'Gagal menyalakan server SiMasjid'
    console.error('[daemon] Galat boot:', err)
  }
}

process.on('SIGINT', () => void tutupSemua(0))
process.on('SIGTERM', () => void tutupSemua(0))

void jalankan()
