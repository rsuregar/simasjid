import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const target = process.argv[2]

if (target !== 'tv' && target !== 'remote') {
  console.error('Pemakaian: node scripts/terapkan-native.mjs <tv|remote>')
  process.exit(1)
}

const appDir = resolve(root, 'apps', target)
const sumber = resolve(appDir, 'native-android')
const tujuan = resolve(appDir, 'android', 'app', 'src', 'main')

if (!existsSync(tujuan)) {
  console.error(`Folder ${tujuan} belum ada. Jalankan "npx cap add android" di apps/${target} dulu.`)
  process.exit(1)
}

cpSync(resolve(sumber, 'AndroidManifest.xml'), resolve(tujuan, 'AndroidManifest.xml'))
if (existsSync(resolve(sumber, 'xml'))) {
  mkdirSync(resolve(tujuan, 'res', 'xml'), { recursive: true })
  cpSync(resolve(sumber, 'xml'), resolve(tujuan, 'res', 'xml'), { recursive: true })
}
cpSync(resolve(sumber, 'java'), resolve(tujuan, 'java'), { recursive: true })
console.log(`Berkas native Android untuk apps/${target} berhasil diterapkan ke ${tujuan}.`)
