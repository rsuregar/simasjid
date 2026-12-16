#!/usr/bin/env node
// Terapkan nomor versi SemVer ke package.json aplikasi klien (pola erapor-cbt/scripts/set-version.mjs).
// Pemakaian: node scripts/set-version.mjs <tv|remote|all> <X.Y.Z>
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const [target, versiMentah] = process.argv.slice(2)

if (!target || !versiMentah || !['tv', 'remote', 'all'].includes(target)) {
  console.error('Pemakaian: node scripts/set-version.mjs <tv|remote|all> <X.Y.Z>')
  process.exit(1)
}

const versi = versiMentah.replace(/^v/, '').trim()
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(versi)) {
  console.error(`Format versi tidak valid: "${versiMentah}" (harus SemVer X.Y.Z)`)
  process.exit(1)
}

const daftar = target === 'all' ? ['tv', 'remote'] : [target]
for (const app of daftar) {
  const pkgPath = resolve(root, 'apps', app, 'package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  pkg.version = versi
  writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  console.log(`[set-version] apps/${app}/package.json -> ${versi}`)
}
