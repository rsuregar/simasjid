import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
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
const androidAppDir = resolve(appDir, 'android', 'app')
const tujuan = resolve(androidAppDir, 'src', 'main')

if (!existsSync(tujuan)) {
  console.error(
    `Folder ${tujuan} belum ada. Jalankan "npx cap add android" di apps/${target} dulu.`,
  )
  process.exit(1)
}

// 1. Terapkan build.gradle (mendukung -PversionCode, -PversionName, -Plingkungan=staging)
const gradleSumber = resolve(sumber, 'build.gradle')
if (existsSync(gradleSumber)) {
  cpSync(gradleSumber, resolve(androidAppDir, 'build.gradle'))
}

// 2. Terapkan AndroidManifest.xml, xml/file_paths.xml, dan kelas Java plugin native
cpSync(
  resolve(sumber, 'AndroidManifest.xml'),
  resolve(tujuan, 'AndroidManifest.xml'),
)
if (existsSync(resolve(sumber, 'xml'))) {
  mkdirSync(resolve(tujuan, 'res', 'xml'), { recursive: true })
  cpSync(resolve(sumber, 'xml'), resolve(tujuan, 'res', 'xml'), {
    recursive: true,
  })
}
cpSync(resolve(sumber, 'java'), resolve(tujuan, 'java'), { recursive: true })

// 2b. Terapkan ikon, adaptive icon, banner Android TV, splash screen, dan theme styles
const resSumber = resolve(sumber, 'res')
if (existsSync(resSumber)) {
  const resTujuan = resolve(tujuan, 'res')
  mkdirSync(resTujuan, { recursive: true })
  // Hapus drawable XML bawaan Capacitor yang bentrok dengan @color/ic_launcher_background & @mipmap/ic_launcher_foreground
  for (const konflik of [
    resolve(resTujuan, 'drawable', 'ic_launcher_background.xml'),
    resolve(resTujuan, 'drawable-v24', 'ic_launcher_foreground.xml'),
  ]) {
    if (existsSync(konflik)) rmSync(konflik, { force: true })
  }
  cpSync(resSumber, resTujuan, { recursive: true })
}

// 3. Sinkronkan label staging di strings.xml bila VITE_LINGKUNGAN=staging
const stringsPath = resolve(tujuan, 'res', 'values', 'strings.xml')
if (process.env.VITE_LINGKUNGAN === 'staging' && existsSync(stringsPath)) {
  const label =
    target === 'tv' ? 'SiMasjid TV (Staging)' : 'SiMasjid Remote (Staging)'
  const isi = readFileSync(stringsPath, 'utf8')
    .replace(
      /<string name="app_name">.*?<\/string>/,
      `<string name="app_name">${label}</string>`,
    )
    .replace(
      /<string name="title_activity_main">.*?<\/string>/,
      `<string name="title_activity_main">${label}</string>`,
    )
  writeFileSync(stringsPath, isi, 'utf8')
}

console.log(
  `Berkas native Android untuk apps/${target} berhasil diterapkan ke ${tujuan}.`,
)
