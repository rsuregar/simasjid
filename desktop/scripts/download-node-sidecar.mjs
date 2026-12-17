import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const binariesDir = path.resolve(__dirname, '../src-tauri/binaries')

function deteksiTargetTriple() {
  try {
    const out = execSync('rustc -vV', { encoding: 'utf8' })
    const match = out.match(/^host:\s*(\S+)/m)
    if (match?.[1]) return match[1]
  } catch {
    // fallback manual
  }
  const arch = process.arch === 'arm64' ? 'aarch64' : 'x86_64'
  if (process.platform === 'win32') return `${arch}-pc-windows-msvc`
  if (process.platform === 'darwin') return `${arch}-apple-darwin`
  return `${arch}-unknown-linux-gnu`
}

const triple = process.env.TAURI_ENV_TARGET_TRIPLE || deteksiTargetTriple()
const ext = triple.includes('windows') ? '.exe' : ''
const tujuan = path.join(binariesDir, `simasjid-node-${triple}${ext}`)

fs.mkdirSync(binariesDir, { recursive: true })
// Salin binary Node.js aktif (Node >= 22 di lingkungan build/CI) sebagai sidecar portable Tauri
fs.copyFileSync(process.execPath, tujuan)
if (!ext) {
  fs.chmodSync(tujuan, 0o755)
}
console.log(`[desktop] Sidecar Node siap: ${tujuan}`)
