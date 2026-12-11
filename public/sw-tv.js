const CACHE_NAME = 'simasjid-tv-v3'
const POLA_ASET = /\/(?:_next\/static|assets)\/[^"'`\s<>()]+/g
const ASET_SUARA = [
  '/suara/nada-pengingat.mp3',
  '/suara/menjelang.mp3',
  '/suara/jumat.mp3',
  '/suara/iqamah-1-menit.mp3',
  '/suara/salat-dimulai.mp3',
]

async function preCacheTv() {
  const cache = await caches.open(CACHE_NAME)
  const resTv = await fetch('/tv')
  if (!resTv.ok) return
  await cache.put('/tv', resTv.clone())

  const html = await resTv.text()
  const daftarAset = new Set(html.match(POLA_ASET) || [])
  const cssTeks = []

  await Promise.allSettled(
    Array.from(daftarAset).map(async (url) => {
      const res = await fetch(url)
      if (!res.ok) return
      await cache.put(url, res.clone())
      if (url.endsWith('.css')) cssTeks.push(await res.text())
    }),
  )

  const asetFont = new Set()
  for (const teks of cssTeks) {
    for (const cocok of teks.match(POLA_ASET) || []) {
      if (!daftarAset.has(cocok)) asetFont.add(cocok)
    }
  }

  await Promise.allSettled(
    Array.from(asetFont).map(async (url) => {
      const res = await fetch(url)
      if (res.ok) await cache.put(url, res)
    }),
  )

  await Promise.allSettled(
    ASET_SUARA.map(async (url) => {
      const res = await fetch(url)
      if (res.ok) await cache.put(url, res)
    }),
  )
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(preCacheTv().catch(() => {}))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  const isSameOrigin = url.origin === self.location.origin
  const isVercelBlob = url.hostname.endsWith('.public.blob.vercel-storage.com')
  const isEquranAudio = url.hostname === 'cdn.equran.id'

  if (!isSameOrigin && !isVercelBlob && !isEquranAudio) return

  const isSuara = isSameOrigin && url.pathname.startsWith('/suara/')
  const isMedia =
    (isSameOrigin && url.pathname.startsWith('/api/media/')) ||
    isVercelBlob ||
    isSuara ||
    isEquranAudio

  if (isSameOrigin && url.pathname.startsWith('/api/') && !isMedia) return

  if (isSameOrigin && (request.mode === 'navigate' || url.pathname === '/tv')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        try {
          const response = await fetch(request)
          if (response.ok) {
            await cache.put('/tv', response.clone())
          }
          return response
        } catch {
          const cached =
            (await cache.match('/tv')) || (await cache.match(request))
          if (cached) return cached
          return Response.error()
        }
      })(),
    )
    return
  }

  if (
    isMedia ||
    (isSameOrigin &&
      (url.pathname.startsWith('/_next/static/') ||
        url.pathname.startsWith('/assets/')))
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        const cached = await cache.match(request)
        const networkPromise = fetch(request)
          .then((response) => {
            if (
              (response.ok && response.status !== 206) ||
              response.type === 'opaque'
            ) {
              cache.put(request, response.clone())
            }
            return response
          })
          .catch(() => undefined)

        if (cached) {
          event.waitUntil(networkPromise)
          return cached
        }
        const networkResponse = await networkPromise
        return networkResponse || Response.error()
      })(),
    )
  }
})
