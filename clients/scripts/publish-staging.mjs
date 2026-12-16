#!/usr/bin/env node
// Terbitkan build STAGING sebagai pra-rilis GitHub (pola erapor-cbt/scripts/publish-staging.mjs).
// Pemakaian: node scripts/publish-staging.mjs <tv|remote> <staging-tag> <berkas...>
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const [target, tag, ...berkas] = process.argv.slice(2)
const repo = process.env.RELEASE_REPO || process.env.GITHUB_REPOSITORY

if (!target || !tag || berkas.length === 0) {
  console.error(
    'Pemakaian: node scripts/publish-staging.mjs <tv|remote> <staging-tag> <berkas...>',
  )
  process.exit(1)
}
if (!repo || !process.env.GH_TOKEN) {
  console.error('RELEASE_REPO atau GH_TOKEN belum diatur.')
  process.exit(1)
}
for (const f of berkas) {
  if (!existsSync(f)) {
    console.error(`Berkas tidak ditemukan: ${f}`)
    process.exit(1)
  }
}

const label = target === 'tv' ? 'SiMasjid TV Staging' : 'SiMasjid Remote Staging'
const commit = (process.env.GITHUB_SHA ?? '').slice(0, 7)
const catatan = [
  `**Build STAGING (${label})** — memakai applicationId \`.staging\` sehingga bisa dipasang berdampingan dengan versi produksi.`,
  '',
  `- Branch: \`${process.env.GITHUB_REF_NAME ?? '-'}\``,
  commit ? `- Commit: \`${commit}\`` : '',
]
  .filter(Boolean)
  .join('\n')

const gh = (...a) => execFileSync('gh', [...a, '--repo', repo], { stdio: 'inherit' })
const ada = () => {
  try {
    execFileSync('gh', ['release', 'view', tag, '--repo', repo], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

if (!ada()) {
  try {
    gh(
      'release',
      'create',
      tag,
      '--prerelease',
      '--title',
      `${tag} · ${label}`,
      '--notes',
      catatan,
    )
  } catch {
    if (!ada()) process.exit(1)
  }
}

gh('release', 'upload', tag, ...berkas, '--clobber')
console.log(`[publish-staging] ${berkas.length} berkas -> ${repo}@${tag}`)
