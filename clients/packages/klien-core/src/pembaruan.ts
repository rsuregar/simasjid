import type { PenyimpananApp } from './penyimpanan'

export type JenisAplikasiKlien = 'tv' | 'remote'
export type LingkunganKlien = 'production' | 'staging'

export type InfoPembaruanApk = {
  tersedia: boolean
  versiSekarang: string
  versiTerbaru: string | null
  tag: string | null
  urlApk: string | null
  urlSha256: string | null
  catatan: string | null
  diperiksaPada: number
}

type GithubAsset = {
  name?: string
  browser_download_url?: string
}

type GithubRelease = {
  tag_name?: string
  draft?: boolean
  prerelease?: boolean
  body?: string
  assets?: GithubAsset[]
}

const TTL_CACHE_MS = 60 * 60_000 // 1 jam
export const REPO_GITHUB_BAWAAN = 'rsuregar/simasjid'

/**
 * Membandingkan dua string versi SemVer (dan akhiran `-staging.N` / `+N`).
 * Mengembalikan > 0 bila `a` lebih baru dari `b`, < 0 bila lebih lama, 0 bila sama.
 */
export function bandingkanVersi(a: string, b: string): number {
  const parse = (v: string) => {
    const bersih = v.trim().replace(/^v/i, '')
    const [utama, sisa = ''] = bersih.split(/[-+]/, 2)
    const bagian = utama.split('.').map((x) => {
      const n = Number.parseInt(x, 10)
      return Number.isFinite(n) ? n : 0
    })
    const angkaBuild = sisa.match(/(\d+)/g)
    const build = angkaBuild
      ? Number.parseInt(angkaBuild[angkaBuild.length - 1]!, 10)
      : 0
    const isStaging = /staging/i.test(sisa)
    return {
      major: bagian[0] ?? 0,
      minor: bagian[1] ?? 0,
      patch: bagian[2] ?? 0,
      isStaging,
      build: Number.isFinite(build) ? build : 0,
    }
  }

  const pa = parse(a)
  const pb = parse(b)
  if (pa.major !== pb.major) return pa.major - pb.major
  if (pa.minor !== pb.minor) return pa.minor - pb.minor
  if (pa.patch !== pb.patch) return pa.patch - pb.patch
  // Versi stabil (non-staging) > versi staging untuk angka major.minor.patch yang sama
  if (pa.isStaging !== pb.isStaging) return pa.isStaging ? -1 : 1
  return pa.build - pb.build
}

export function cocokTagRilis(
  tag: string,
  aplikasi: JenisAplikasiKlien,
  lingkungan: LingkunganKlien,
): string | null {
  if (lingkungan === 'staging') {
    const pref =
      aplikasi === 'tv' ? /^staging-tv-(.+)$/i : /^staging-remote-(.+)$/i
    const m = tag.match(pref)
    return m ? m[1]!.replace(/^v/i, '') : null
  }
  const pref =
    aplikasi === 'tv'
      ? /^release-(?:(?:android-)?tv|clients|all)-(.+)$/i
      : /^release-(?:(?:android-)?remote|clients|all)-(.+)$/i
  const m = tag.match(pref)
  return m ? m[1]!.replace(/^v/i, '') : null
}

/**
 * Memilih rilis terbaru yang valid dan memiliki aset `.apk` untuk aplikasi & kanal tertentu.
 */
export function pilihRilisTerbaru(
  releases: GithubRelease[],
  aplikasi: JenisAplikasiKlien,
  lingkungan: LingkunganKlien,
  versiSekarang: string,
  nowMs: number = Date.now(),
): InfoPembaruanApk {
  const prefApk = aplikasi === 'tv' ? 'simasjid-tv-' : 'simasjid-remote-'
  let terbaik: {
    versi: string
    tag: string
    urlApk: string
    urlSha256: string | null
    catatan: string | null
  } | null = null

  for (const rel of releases) {
    if (rel.draft) continue
    const tag = rel.tag_name ?? ''
    const versi = cocokTagRilis(tag, aplikasi, lingkungan)
    if (!versi) continue
    if (lingkungan === 'production' && rel.prerelease) continue

    const assets = rel.assets ?? []
    const apk = assets.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.apk') &&
        a.name.toLowerCase().includes(prefApk),
    )
    if (!apk?.browser_download_url) continue

    const sha = assets.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.sha256') &&
        a.name.toLowerCase().includes(prefApk),
    )

    if (!terbaik || bandingkanVersi(versi, terbaik.versi) > 0) {
      terbaik = {
        versi,
        tag,
        urlApk: apk.browser_download_url,
        urlSha256: sha?.browser_download_url ?? null,
        catatan: typeof rel.body === 'string' ? rel.body.slice(0, 400) : null,
      }
    }
  }

  if (!terbaik) {
    return {
      tersedia: false,
      versiSekarang,
      versiTerbaru: null,
      tag: null,
      urlApk: null,
      urlSha256: null,
      catatan: null,
      diperiksaPada: nowMs,
    }
  }

  return {
    tersedia: bandingkanVersi(terbaik.versi, versiSekarang) > 0,
    versiSekarang,
    versiTerbaru: terbaik.versi,
    tag: terbaik.tag,
    urlApk: terbaik.urlApk,
    urlSha256: terbaik.urlSha256,
    catatan: terbaik.catatan,
    diperiksaPada: nowMs,
  }
}

export async function cekPembaruanApk(opsi: {
  aplikasi: JenisAplikasiKlien
  lingkungan: LingkunganKlien
  versiSekarang: string
  repo?: string
  paksa?: boolean
  cache?: PenyimpananApp
  fetchImpl?: typeof fetch
}): Promise<InfoPembaruanApk> {
  const repo = opsi.repo || REPO_GITHUB_BAWAAN
  const kunciCache = `pembaruan:${opsi.aplikasi}:${opsi.lingkungan}:v1`
  const nowMs = Date.now()

  if (!opsi.paksa && opsi.cache) {
    const tersimpan = await opsi.cache.ambil<InfoPembaruanApk>(kunciCache)
    if (
      tersimpan &&
      tersimpan.versiSekarang === opsi.versiSekarang &&
      nowMs - tersimpan.diperiksaPada < TTL_CACHE_MS
    ) {
      return tersimpan
    }
  }

  const doFetch = opsi.fetchImpl ?? fetch
  const res = await doFetch(
    `https://api.github.com/repos/${repo}/releases?per_page=20`,
    {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    },
  )
  if (!res.ok) {
    throw new Error(`Gagal memeriksa rilis GitHub (HTTP ${res.status})`)
  }
  const daftar = (await res.json()) as GithubRelease[]
  const hasil = pilihRilisTerbaru(
    Array.isArray(daftar) ? daftar : [],
    opsi.aplikasi,
    opsi.lingkungan,
    opsi.versiSekarang,
    nowMs,
  )

  if (opsi.cache) {
    await opsi.cache.simpan(kunciCache, hasil).catch(() => undefined)
  }
  return hasil
}
