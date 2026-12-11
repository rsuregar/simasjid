import { z } from 'zod'

const REGEX_ID_YOUTUBE = /^[a-zA-Z0-9_-]{11}$/

const HOST_YOUTUBE = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

const HOST_YOUTU_BE = new Set(['youtu.be', 'www.youtu.be'])

const SkemaOembed = z.object({
  title: z.string(),
  author_name: z.string().optional(),
})

export type HasilCekOembedYoutube =
  | {
      ok: true
      videoId: string
      title: string
      authorName: string | null
    }
  | {
      ok: false
      videoId: string
      error: string
    }

/**
 * Ekstrak ID video YouTube (11 karakter) dari URL YouTube standar, youtu.be,
 * /live/, /embed/, /shorts/, atau ID mentah 11 karakter.
 */
export function ekstrakIdYoutube(masukan: string): string | null {
  const teks = masukan.trim()
  if (!teks) return null

  if (REGEX_ID_YOUTUBE.test(teks)) {
    return teks
  }

  let url: URL
  try {
    url = new URL(teks)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return null
  }

  const host = url.hostname.toLowerCase()
  const segmen = url.pathname.split('/').filter(Boolean)

  if (HOST_YOUTU_BE.has(host)) {
    const id = segmen[0] ?? ''
    return REGEX_ID_YOUTUBE.test(id) ? id : null
  }

  if (!HOST_YOUTUBE.has(host)) {
    return null
  }

  if (segmen[0] === 'watch') {
    const v = url.searchParams.get('v') ?? ''
    return REGEX_ID_YOUTUBE.test(v) ? v : null
  }

  if (
    segmen[0] === 'live' ||
    segmen[0] === 'embed' ||
    segmen[0] === 'shorts'
  ) {
    const id = segmen[1] ?? ''
    return REGEX_ID_YOUTUBE.test(id) ? id : null
  }

  return null
}

/**
 * Periksa ketersediaan dan izin embed video YouTube melalui endpoint oEmbed resmi.
 */
export async function cekOembedYoutube(
  masukan: string,
  fetchFn: typeof fetch = fetch,
): Promise<HasilCekOembedYoutube> {
  const videoId = ekstrakIdYoutube(masukan)
  if (!videoId) {
    throw new Error('Tautan atau ID video YouTube tidak valid')
  }

  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`,
  )}&format=json`

  let res: Response
  try {
    res = await fetchFn(endpoint, {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return {
      ok: false,
      videoId,
      error: 'Gagal memeriksa video YouTube',
    }
  }

  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      videoId,
      error: 'Video ini tidak mengizinkan pemutaran tertanam (embed)',
    }
  }

  if (res.status === 404) {
    return {
      ok: false,
      videoId,
      error: 'Video YouTube tidak ditemukan atau bersifat privat',
    }
  }

  if (!res.ok) {
    return {
      ok: false,
      videoId,
      error: 'Gagal memeriksa video YouTube',
    }
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    return {
      ok: false,
      videoId,
      error: 'Gagal memeriksa video YouTube',
    }
  }

  const parsed = SkemaOembed.safeParse(json)
  if (!parsed.success) {
    return {
      ok: false,
      videoId,
      error: 'Gagal memeriksa video YouTube',
    }
  }

  return {
    ok: true,
    videoId,
    title: parsed.data.title,
    authorName: parsed.data.author_name ?? null,
  }
}
