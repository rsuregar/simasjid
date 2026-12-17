import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootRepo = path.resolve(__dirname, '../..')
const desktopDir = path.resolve(__dirname, '..')
const targetServerDir = path.resolve(desktopDir, 'resources/app-server')
const targetDaemonDir = path.resolve(desktopDir, 'resources/daemon')

console.log('[desktop] Membangun Next.js standalone dari', rootRepo)
execSync('pnpm build', {
  cwd: rootRepo,
  stdio: 'inherit',
  env: {
    ...process.env,
    NEXT_OUTPUT: 'standalone',
    NEXT_TELEMETRY_DISABLED: '1',
  },
})

const standaloneDir = path.join(rootRepo, '.next/standalone')
if (!fs.existsSync(path.join(standaloneDir, 'server.js'))) {
  throw new Error(
    'Output .next/standalone/server.js tidak ditemukan setelah build.',
  )
}

console.log('[desktop] Menyalin bundel Next.js standalone ke', targetServerDir)
fs.rmSync(targetServerDir, { recursive: true, force: true })
fs.mkdirSync(targetServerDir, { recursive: true })

fs.cpSync(standaloneDir, targetServerDir, {
  recursive: true,
  dereference: true,
})
// Jangan pernah ikut sertakan berkas rahasia lokal (.env) atau unggahan dev ke installer
fs.rmSync(path.join(targetServerDir, '.env'), { force: true })
fs.rmSync(path.join(targetServerDir, '.env.local'), { force: true })
fs.rmSync(path.join(targetServerDir, '.uploads'), {
  recursive: true,
  force: true,
})
fs.rmSync(path.join(targetServerDir, '.pglite'), {
  recursive: true,
  force: true,
})

fs.cpSync(
  path.join(rootRepo, '.next/static'),
  path.join(targetServerDir, '.next/static'),
  { recursive: true },
)
if (fs.existsSync(path.join(rootRepo, 'public'))) {
  fs.cpSync(
    path.join(rootRepo, 'public'),
    path.join(targetServerDir, 'public'),
    { recursive: true },
  )
}
fs.cpSync(
  path.join(rootRepo, 'drizzle'),
  path.join(targetServerDir, 'drizzle'),
  { recursive: true },
)

console.log('[desktop] Menyalin runtime daemon (PGlite + Drizzle + QR) ke', targetDaemonDir)
fs.rmSync(targetDaemonDir, { recursive: true, force: true })
fs.mkdirSync(path.join(targetDaemonDir, 'node_modules'), { recursive: true })
fs.cpSync(path.join(desktopDir, 'dist'), path.join(targetDaemonDir, 'dist'), {
  recursive: true,
})

for (const paket of ['@electric-sql', 'drizzle-orm', 'qrcode', 'dijkstrajs', 'pngjs']) {
  const srcPkg = path.join(desktopDir, 'node_modules', paket)
  if (fs.existsSync(srcPkg)) {
    fs.cpSync(srcPkg, path.join(targetDaemonDir, 'node_modules', paket), {
      recursive: true,
      dereference: true,
    })
  }
}

console.log('[desktop] Bundel SiMasjid Desktop Tauri siap di desktop/resources/')
