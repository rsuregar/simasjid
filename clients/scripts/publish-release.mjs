#!/usr/bin/env node
// Terbitkan berkas APK ke GitHub Release (pola erapor-cbt/scripts/publish-release.mjs).
// Pemakaian: node scripts/publish-release.mjs <tv|remote|all> <tag> <berkas...>
// Env: GH_TOKEN (RELEASE_TOKEN atau GITHUB_TOKEN), RELEASE_REPO (owner/repo)
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const [target, tag, ...berkas] = process.argv.slice(2)
const repo = process.env.RELEASE_REPO || process.env.GITHUB_REPOSITORY

if (!target || !tag || berkas.length === 0) {
  console.error('Pemakaian: node scripts/publish-release.mjs <tv|remote|all> <tag> <berkas...>')
  process.exit(1)
}
if (!repo) {
  console.error('RELEASE_REPO / GITHUB_REPOSITORY belum diisi.')
  process.exit(1)
}
if (!process.env.GH_TOKEN) {
  console.error('GH_TOKEN kosong.')
  process.exit(1)
}

for (const f of berkas) {
  if (!existsSync(f)) {
    console.error(`Berkas tidak ditemukan: ${f}`)
    process.exit(1)
  }
}

const labelTarget =
  target === 'tv'
    ? 'Android TV'
    : target === 'remote'
      ? 'Android Remote'
      : '(Android TV & Remote)'

const versi = tag
  .replace(/^release-(?:android-)?(?:tv|remote|all|clients)-/, '')
  .replace(/^v/, '')
const praRilis = /-(?:alpha|beta|rc)/i.test(versi)
const judul = `v${versi} · SiMasjid ${labelTarget}`

const commit = (process.env.GITHUB_SHA ?? '').slice(0, 7)
const catatan = [
  `Rilis resmi **SiMasjid ${labelTarget}** \`v${versi}\`.`,
  '',
  '### Pemasangan',
  '- Unduh berkas `.apk` dan verifikasi checksum `.sha256` bila diperlukan.',
  '- Pada Android TV / Google TV / STB Android, pasang APK langsung atau via `adb install -r <berkas.apk>`.',
  '- Saat pertama dibuka, masukkan alamat server SiMasjid masjid Anda dan hubungkan lewat menu **Remote TV** (`/remote`).',
  '',
  commit ? `Commit: \`${commit}\`` : '',
]
  .filter(Boolean)
  .join('\n')

const gh = (...args) =>
  execFileSync('gh', [...args, '--repo', repo], { stdio: 'inherit' })
const ghDiam = (...args) =>
  execFileSync('gh', [...args, '--repo', repo], { stdio: 'ignore' })

let sudahAda = true
try {
  ghDiam('release', 'view', tag)
} catch {
  sudahAda = false
}

if (!sudahAda) {
  try {
    gh(
      'release',
      'create',
      tag,
      '--title',
      judul,
      '--notes',
      catatan,
      ...(praRilis ? ['--prerelease'] : []),
    )
  } catch {
    ghDiam('release', 'view', tag)
  }
}

gh('release', 'upload', tag, ...berkas, '--clobber')
console.log(`[publish-release] ${berkas.length} berkas -> ${repo}@${tag}`)
