import { spawn, type ChildProcess } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

export type ServerNextAktif = {
  port: number
  urlLokal: string
  hentikan: () => Promise<void>
}

async function tungguSehat(
  urlHealth: string,
  batasMs = 30_000,
): Promise<void> {
  const mulai = Date.now()
  while (Date.now() - mulai < batasMs) {
    try {
      const res = await fetch(urlHealth)
      if (res.ok) return
    } catch {
      // Server belum siap menerima koneksi
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error(
    `Server SiMasjid tidak merespons di ${urlHealth} dalam ${batasMs / 1000} detik`,
  )
}

export async function mulaiServerNext(opsi: {
  dirServer: string
  port: number
  databaseUrl: string
  betterAuthSecret: string
  cronSecret: string
  uploadDir: string
  onLog?: (baris: string) => void
}): Promise<ServerNextAktif> {
  const berkasServer = path.join(opsi.dirServer, 'server.js')
  if (!fs.existsSync(berkasServer)) {
    throw new Error(
      `Bundel server Next.js standalone tidak ditemukan di ${berkasServer}. Jalankan "npm run prepare:bundle" terlebih dahulu.`,
    )
  }

  fs.mkdirSync(opsi.uploadDir, { recursive: true })

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    NODE_ENV: 'production',
    NEXT_TELEMETRY_DISABLED: '1',
    HOSTNAME: '0.0.0.0',
    PORT: String(opsi.port),
    DATABASE_URL: opsi.databaseUrl,
    BETTER_AUTH_SECRET: opsi.betterAuthSecret,
    BETTER_AUTH_URL: `http://127.0.0.1:${opsi.port}`,
    CRON_SECRET: opsi.cronSecret,
    UPLOAD_DIR: opsi.uploadDir,
  }

  const child: ChildProcess = spawn(process.execPath, [berkasServer], {
    cwd: opsi.dirServer,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  child.stdout?.on('data', (chunk: Buffer) => {
    opsi.onLog?.(chunk.toString('utf8').trim())
  })
  child.stderr?.on('data', (chunk: Buffer) => {
    opsi.onLog?.(`[stderr] ${chunk.toString('utf8').trim()}`)
  })

  const urlLokal = `http://127.0.0.1:${opsi.port}`
  await tungguSehat(`${urlLokal}/api/health`)

  return {
    port: opsi.port,
    urlLokal,
    hentikan: async () => {
      if (child.killed || child.exitCode !== null) return
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(() => {
          child.kill('SIGKILL')
          resolve()
        }, 4_000)
        child.once('exit', () => {
          clearTimeout(timeout)
          resolve()
        })
        child.kill('SIGTERM')
      })
    },
  }
}

export async function panggilCronHarian(
  urlLokal: string,
  cronSecret: string,
): Promise<boolean> {
  try {
    const res = await fetch(`${urlLokal}/api/cron/harian`, {
      headers: { Authorization: `Bearer ${cronSecret}` },
    })
    return res.ok
  } catch {
    return false
  }
}
